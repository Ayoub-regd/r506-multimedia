import assert from "node:assert/strict";

const tuile = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#eef1eb"/></svg>';
const init = `(() => {
 const key='td5-transition-stats';
 const defaults={gpsStarts:0,gpsStops:0,gpsActive:0,cameraStarts:0,orientationPermissionRequests:0,tracksStopped:0,enginesCreated:0,enginesDisposed:0,loopsActive:0};
 const stats=()=>({...defaults,...JSON.parse(sessionStorage.getItem(key)||'{}')});
 const save=s=>sessionStorage.setItem(key,JSON.stringify({...stats(),...s}));
 let next=0,active=0;const watchers=new Map();
 Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(ok){const id=++next;watchers.set(id,ok);active=id;save({gpsStarts:stats().gpsStarts+1,gpsActive:id});return id;},clearWatch(id){watchers.delete(id);if(active===id)active=0;save({gpsStops:stats().gpsStops+1,gpsActive:active});}}});
 window.__td5Fix=()=>{const fn=watchers.get(active);if(!fn)throw Error('GPS simulé inactif');fn({coords:{latitude:43.6973,longitude:7.2706,accuracy:8},timestamp:Date.now()});};
 Object.defineProperty(window,'DeviceOrientationEvent',{configurable:true,value:class{static async requestPermission(){save({orientationPermissionRequests:stats().orientationPermissionRequests+1});return 'granted';}}});
 Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{async getUserMedia(){save({cameraStarts:stats().cameraStarts+1});const track={stop(){save({tracksStopped:stats().tracksStopped+1});},addEventListener(){},getSettings(){return {facingMode:'environment'};}};return {getTracks:()=>[track],getVideoTracks:()=>[track]};}}});
 const si=window.setInterval.bind(window),ci=window.clearInterval.bind(window),timers=new Set();window.setInterval=(...a)=>{const id=si(...a);timers.add(id);return id;};window.clearInterval=id=>{timers.delete(id);ci(id);};window.__timerCount=()=>timers.size;window.__td5Stats=stats;
})();`;

export default async function verifierTransitions(browser, base) {
    const contexte = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const erreurs = [];
    let requetesBabylon = 0;
    try {
        await contexte.addInitScript(init);
        await contexte.route("https://tile.openstreetmap.org/**", route => route.fulfill({
            status: 200, contentType: "image/svg+xml", body: tuile,
        }));
        const page = await contexte.newPage();
        page.on("pageerror", erreur => erreurs.push(erreur.message));
        page.on("request", requete => { if (requete.url().includes("babylonjs")) requetesBabylon++; });

        await page.goto(new URL("monuments.html", base).href, { waitUntil: "domcontentloaded" });
        await page.locator('header a[href="./index.html"]').click();
        await page.locator("#annonces-vocales").waitFor({ state: "attached" });
        await page.locator("#options-avancees > summary").click();
        assert.equal(await page.locator("#ouvrir-ar").isVisible(), true);
        assert.equal(await page.locator("#ouvrir-ar").isDisabled(), false);
        assert.equal(await page.locator("#orientation").isVisible(), true);
        assert.equal(await page.locator("#orientation").isDisabled(), false);
        assert.match(await page.locator("#statut-ar-ui").innerText(), /Expérimental.*caméra arrière.*flèche 3D/);

        await page.locator("#demarrer").click();
        await page.evaluate(() => window.__td5Fix());
        await page.waitForFunction(() => document.querySelector("#statut-gps").textContent.includes("GPS actif"));
        let s = await page.evaluate(() => window.__td5Stats());
        assert.ok(s.gpsActive > 0);
        assert.equal(s.cameraStarts, 0);
        assert.equal(s.orientationPermissionRequests, 0);
        assert.equal(requetesBabylon, 0);

        await page.locator("#orientation").click();
        await page.waitForFunction(() => document.querySelector("#statut-orientation").textContent.includes("En attente"));
        s = await page.evaluate(() => window.__td5Stats());
        assert.equal(s.orientationPermissionRequests, 1, "La permission capteur est demandée après le clic explicite.");
        assert.equal(s.cameraStarts, 0, "Activer la boussole ne doit pas ouvrir la caméra.");
        await page.locator("#orientation").click();
        assert.match(await page.locator("#statut-orientation").innerText(), /Boussole inactive/);
        assert.equal(await page.evaluate(() => window.__timerCount()), 1,
            "L’arrêt de la boussole conserve uniquement l’actualisation de navigation.");

        await page.goBack({ waitUntil: "domcontentloaded" });
        await page.locator("#recherche-monument").waitFor();
        s = await page.evaluate(() => window.__td5Stats());
        assert.equal(s.gpsActive, 0, "Le suivi GPS est libéré en quittant la navigation.");
        assert.equal(s.cameraStarts, 0);
        assert.equal(s.loopsActive, 0);

        await page.goForward({ waitUntil: "domcontentloaded" });
        await page.locator("#demarrer").waitFor();
        assert.equal((await page.evaluate(() => window.__td5Stats())).gpsActive, 0,
            "Le GPS ne redémarre pas seul après le retour.");
        await page.locator("#demarrer").click();
        await page.evaluate(() => window.__td5Fix());
        await page.waitForFunction(() => document.querySelector("#statut-gps").textContent.includes("GPS actif"));
        await page.locator("#arreter").click();
        s = await page.evaluate(() => window.__td5Stats());
        assert.equal(s.gpsActive, 0);
        assert.equal(s.gpsStarts, 2);
        assert.equal(s.gpsStops, 2);

        if (!(await page.locator(".lien-monument").isVisible())) await page.locator("#options-avancees > summary").click();
        await page.locator(".lien-monument").click();
        await page.locator("#recherche-monument").waitFor();
        assert.equal((await page.evaluate(() => window.__td5Stats())).gpsActive, 0);
        await page.goBack({ waitUntil: "domcontentloaded" });
        assert.deepEqual(erreurs, [], "Erreurs JavaScript non gérées: " + erreurs.join("; "));
        return ["Suivi GPS arrêté et redémarré; boussole activée puis arrêtée sur commande, sans ouvrir la caméra ni charger Babylon.js."];
    } finally {
        await contexte.close();
    }
}
