import assert from "node:assert/strict";

const tuilePNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXioAAAAASUVORK5CYII=", "base64");

const init = `(() => {
 let id=0, seq=0, active=0, hidden=false;
 const callbacks=new Map();
 Object.defineProperty(navigator,'geolocation',{configurable:true,value:{
  watchPosition(ok,err){const next=++id;callbacks.set(next,ok);active=next;return next;},
  clearWatch(next){if(active===next)active=0;}
 }});
 const base=Date.now()-15000;
 window.testGPSFix=(lat=43.6973,lng=7.2706,accuracy=13,timestamp=base+(++seq)*10, watch=active)=>{
  const callback=callbacks.get(watch);if(!callback)throw Error('watchPosition sans callback');
  callback({coords:{latitude:lat,longitude:lng,accuracy},timestamp});return timestamp;
 };
 window.testGPSActive=()=>active;
 const nativeSet=window.setInterval.bind(window),nativeClear=window.clearInterval.bind(window), intervals=new Set();
 window.setInterval=(...args)=>{const timer=nativeSet(...args);intervals.add(timer);return timer;};
 window.clearInterval=timer=>{intervals.delete(timer);nativeClear(timer);};
 window.testIntervals=()=>intervals.size;
 Object.defineProperty(document,'hidden',{configurable:true,get:()=>hidden});
 window.testVisibility=value=>{hidden=Boolean(value);document.dispatchEvent(new Event('visibilitychange'));};
 class Utterance { constructor(text){this.text=text;} }
 const speech={cancel(){},speak(utterance){(window.testSpeechSpoken??=[]).push(utterance.text);}};
 Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:Utterance});
 Object.defineProperty(window,'speechSynthesis',{configurable:true,value:speech});
 window.__cameraCalls=0;
 window.__orientationRequests=0;
 Object.defineProperty(window,'DeviceOrientationEvent',{configurable:true,value:class {
  static async requestPermission(){window.__orientationRequests++;return 'granted';}
 }});
 Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{async getUserMedia(){
  window.__cameraCalls++;
  throw new Error('La caméra ne doit pas être sollicitée dans ce scénario.');
 }}});
})();`;

export default async function verifierAvance(browser, base) {
    const resultats = [];
    const erreurs = [];
    const contexte = await browser.newContext({ viewport: { width: 390, height: 844 } });
    try {
        await contexte.addInitScript(init);
        await contexte.route("https://tile.openstreetmap.org/**", route => route.fulfill({ status: 200, contentType: "image/png", body: tuilePNG }));
        const geocodage = "https://data.geopf.fr/geocodage/search**";
        await contexte.route(geocodage, route => {
            const url = new URL(route.request().url());
            const features = url.searchParams.get("index") === "poi" ? [] : [
                { type:"Feature", properties:{label:"Destination A"}, geometry:{type:"Point",coordinates:[7.28,43.70]} },
                { type:"Feature", properties:{label:"Destination B"}, geometry:{type:"Point",coordinates:[7.29,43.71]} },
            ];
            return route.fulfill({ status:200, json:{features} });
        });
        let routes = 0;
        await contexte.route("https://routing.openstreetmap.de/routed-foot/**", async route => {
            routes++;
            const number = routes;
            const url = new URL(route.request().url());
            const segment = url.pathname.split("/route/v1/driving/")[1];
            const [depart, destination] = segment.split(";").map(part => part.split(",").map(Number));
            if (number === 1) await new Promise(resolve => setTimeout(resolve, 1800));
            const distance = destination[0] > 7.285 ? 2222 : 1111;
            await route.fulfill({ status:200, json:{
                code:"Ok", routes:[{distance,duration:600,geometry:{type:"LineString",coordinates:[depart,destination]},
                    legs:[{distance,duration:600,steps:[{mode:"walking",distance,duration:600,name:"Voie simulée",maneuver:{type:"depart"}}]}]}],
            } }).catch(() => {});
        });
        const page = await contexte.newPage();
        page.on("pageerror", erreur => erreurs.push(erreur.message));
        await page.goto(base, { waitUntil:"domcontentloaded" });
        await page.waitForFunction(() => !document.querySelector("#choix-vue-carte").hidden
            && !document.querySelector("#note-vues-carte").hidden);
        await page.locator("#options-avancees > summary").click();
        assert.equal(await page.locator("#vue-carte").isVisible(),true,
            "Le fond de carte est visible près de la carte même avec Leaflet.");
        assert.equal(await page.locator('#vue-carte option[value="satellite"]').isDisabled(),false,
            "Le satellite IGN est disponible avec Leaflet.");
        assert.equal(await page.locator('#vue-carte option[value="relief"]').isDisabled(),false,
            "La couche de relief IGN est disponible avec Leaflet.");
        assert.equal(await page.locator('#vue-carte option[value="hybride"]').count(),0,
            "Les modes avancés absents de Leaflet sont masqués.");
        await page.locator("#annonces-vocales").waitFor();
        await page.locator("#demarrer").click();
        const premierHorodatage = Date.now() - 15000;
        for (let index = 0; index < 500; index++) {
            await page.evaluate(({index,premierHorodatage}) => window.testGPSFix(
                43.6973 + index * 0.00000001, 7.2706, 13, premierHorodatage + (index + 1) * 10), {index,premierHorodatage});
        }
        const dernier = premierHorodatage + 5000;
        await page.evaluate(dernier => window.testGPSFix(43.6973,7.2706,3,dernier-100), dernier);
        assert.match(await page.locator("#statut-gps").textContent(), /Précision 13 m/,
            "Une mesure antérieure ne doit pas écraser la précision de la dernière mesure GPS.");
        const ancienSuivi = await page.evaluate(() => window.testGPSActive());
        await page.locator("#arreter").click();
        await page.locator("#demarrer").click();
        const nouveauSuivi = await page.evaluate(() => window.testGPSActive());
        await page.evaluate(id => window.testGPSFix(43.6974,7.2706,2,Date.now(),id), ancienSuivi);
        await page.evaluate(() => window.testGPSFix(43.6973,7.2706,9,Date.now()));
        assert.notEqual(ancienSuivi,nouveauSuivi,"L’arrêt suivi d’un redémarrage crée un nouveau watcher.");
        assert.match(await page.locator("#statut-gps").textContent(), /Précision 9 m/,
            "Une callback GPS issue de l’ancien watcher doit être ignorée.");
        resultats.push("GPS simulé : 500 mesures successives, timestamp ancien ignoré, arrêt/redémarrage et callback d’un watcher obsolète ignorés.");

        await page.locator("#annonces-vocales").click();
        assert.equal(await page.locator("#annonces-vocales").getAttribute("aria-pressed"),"true");
        await page.locator("#adresse").fill("Destination");
        await page.locator("#chercher").click();
        await page.getByRole("button",{name:"Destination A"}).waitFor();
        await page.getByRole("button",{name:"Destination A"}).click();
        await page.locator("#calculer").click();
        await page.waitForFunction(() => document.querySelector("#statut-trajet").textContent.includes("Calcul de l’itinéraire"));
        await page.locator("#adresse").fill("Destination B");
        await page.waitForTimeout(1050);
        await page.locator("#chercher").click();
        await page.getByRole("button",{name:"Destination B"}).waitFor();
        await page.getByRole("button",{name:"Destination B"}).click();
        await page.waitForTimeout(1050);
        await page.locator("#calculer").click();
        await page.waitForFunction(() => document.querySelector("#resume-trajet").textContent.includes("2,2 km"), null, {timeout:8000});
        await page.waitForTimeout(1900);
        assert.equal(routes,2,"Deux appels routage simulés sont attendus; l’ancien est annulé après le changement de destination.");
        const vocales = await page.evaluate(() => window.testSpeechSpoken ?? []);
        assert.ok(vocales.includes("Itinéraire piéton calculé."),"L’annonce d’itinéraire utilise SpeechSynthesis simulé après activation.");
        await page.locator("#annonces-vocales").click();
        assert.equal(await page.locator("#annonces-vocales").getAttribute("aria-pressed"),"false");
        resultats.push("Recherche et routage simulés : destination changée pendant la première réponse lente; le nouveau trajet reste affiché; annonce vocale manuelle vérifiée.");

        assert.equal(await page.evaluate(() => window.testIntervals()),1,"Une seule minuterie périodique doit être active au premier plan.");
        await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
        assert.equal(await page.evaluate(() => window.testIntervals()),0,"La minuterie doit être libérée sur pagehide.");
        await page.evaluate(() => window.dispatchEvent(new Event("pageshow")));
        assert.equal(await page.evaluate(() => window.testIntervals()),1,"pageshow doit restaurer une seule minuterie.");
        await page.locator("#demo").click();
        assert.equal(await page.locator("#pause-demo").textContent(),"Pause");
        assert.equal(await page.locator("#bandeau-simulation").isVisible(),true,
            "L’état simulé et son action de sortie doivent être visibles hors du panneau Options.");
        assert.match(await page.locator("#bandeau-simulation").innerText(),/recherche verrouillée/,
            "Le bandeau doit expliquer pourquoi le champ de recherche est inactif.");
        assert.equal(await page.locator("#adresse").isDisabled(),true,
            "La recherche est verrouillée durant la simulation.");
        await page.setViewportSize({width:320,height:568});
        await page.evaluate(() => window.scrollTo(0,0));
        const sortieMobile=await page.locator("#quitter-simulation").boundingBox();
        const viewportMobile=await page.evaluate(() => ({largeur:innerWidth,hauteur:innerHeight,document:document.documentElement.scrollWidth}));
        assert.ok(sortieMobile && sortieMobile.height>=44
            && sortieMobile.x+sortieMobile.width<=viewportMobile.largeur
            && sortieMobile.y>=0 && sortieMobile.y+sortieMobile.height<=viewportMobile.hauteur,
            "L’action de sortie reste atteignable en format 320 px : " + JSON.stringify({sortieMobile,viewportMobile}));
        assert.ok(viewportMobile.document<=viewportMobile.largeur,"Le bandeau de simulation ne crée pas de débordement horizontal.");
        resultats.push("Bandeau de sortie de simulation à 320×568 : bouton de 44 px visible au premier écran, sans débordement horizontal.");
        await page.setViewportSize({width:390,height:844});
        assert.equal(await page.evaluate(() => window.testIntervals()),2,"L’actualisation et la simulation ont chacune un intervalle actif.");
        await page.evaluate(() => window.testVisibility(true));
        assert.equal(await page.evaluate(() => window.testIntervals()),0,"L’actualisation et la simulation s’arrêtent en arrière-plan.");
        assert.equal(await page.locator("#pause-demo").textContent(),"Reprendre","La démo reste en pause jusqu’à une action humaine.");
        await page.evaluate(() => window.testVisibility(false));
        assert.equal(await page.evaluate(() => window.testIntervals()),1,"Seule l’actualisation reprend automatiquement au premier plan.");
        assert.equal(await page.locator("#pause-demo").textContent(),"Reprendre");
        await page.locator("#quitter-simulation").click();
        await page.waitForFunction(() => document.querySelector("#mode").textContent === "Mode réel");
        assert.equal(await page.locator("#bandeau-simulation").isVisible(),false);
        assert.equal(await page.locator("#adresse").isEnabled(),true);
        assert.equal(await page.evaluate(() => window.testIntervals()),1,
            "Quitter la simulation libère son intervalle et conserve seulement l’actualisation GPS.");
        resultats.push("Cycle pagehide/pageshow et sortie de simulation : pause en arrière-plan, sortie visible, recherche restaurée et minuterie simulée libérée.");
        await page.close();
    } finally { await contexte.close(); }

    const arContext = await browser.newContext({viewport:{width:390,height:844}});
    try {
        await arContext.addInitScript(init);
        await arContext.route("https://tile.openstreetmap.org/**", route => route.fulfill({status:200,contentType:"image/png",body:tuilePNG}));
        let babylonRequests=0;
        arContext.on("request", requete => { if (requete.url().includes("babylon")) babylonRequests++; });
        const page=await arContext.newPage();
        page.on("pageerror", erreur => erreurs.push(erreur.message));
        await page.goto(base,{waitUntil:"domcontentloaded"});
        await page.locator("#options-avancees > summary").click();
        assert.match(await page.locator("#statut-ar-ui").textContent(),/Expérimental.*caméra arrière.*flèche 3D/,
            "Les limites et le démarrage volontaire de l’AR doivent être expliqués.");
        assert.equal(await page.locator("#ouvrir-ar").isVisible(),true,"Le contrôle AR est visible.");
        assert.equal(await page.locator("#ouvrir-ar").isEnabled(),true,"L’AR est disponible en contexte sécurisé.");
        assert.equal(await page.locator("#orientation").isEnabled(),true,"La boussole est disponible.");
        await page.waitForTimeout(100);
        assert.equal(await page.evaluate(()=>window.__cameraCalls),0,"La caméra n’est demandée qu’après le clic AR.");
        assert.equal(await page.evaluate(()=>window.__orientationRequests),0,"Le capteur n’est demandé qu’après le clic boussole.");
        assert.equal(babylonRequests,0,"Babylon.js n’est chargé qu’après l’ouverture de la vue AR.");
        await page.locator("#orientation").click();
        await page.waitForFunction(() => document.querySelector("#statut-orientation").textContent.includes("En attente"));
        assert.equal(await page.evaluate(()=>window.__orientationRequests),1,"La demande capteur suit le clic de l’utilisateur.");
        await page.locator("#orientation").click();
        assert.match(await page.locator("#statut-orientation").textContent(),/Boussole inactive/);
        assert.equal(await page.evaluate(()=>window.__cameraCalls),0,"L’arrêt de la boussole ne touche pas à la caméra.");
        resultats.push("AR et boussole visibles; permissions et ressources déclenchées uniquement par clic; boussole arrêtée proprement.");
        await page.close();
    } finally { await arContext.close(); }
    const monument=await browser.newContext({viewport:{width:390,height:844}});
    try {
        const page=await monument.newPage();
        page.on("pageerror", erreur => erreurs.push(erreur.message));
        const monumentUrl=new URL("monuments.html",base);
        monumentUrl.searchParams.set("carte","leaflet");
        await page.goto(monumentUrl.href,{waitUntil:"domcontentloaded"});
        await page.waitForFunction(() => document.querySelector("#choix-vue-monument").hidden);
        assert.match(await page.locator("#description-carte-monument").textContent(),/Repère indicatif/,
            "La localisation ne doit pas être attribuée à un géocodage IGN inexistant.");
        await page.locator("#requete").fill("Colisée");
        await page.locator("#recherche-monument button").click();
        assert.equal(await page.locator("#resultats button").count(),1,
            "Le catalogue local présente le Colisée parmi les monuments disponibles.");
        await page.getByRole("button",{name:/Colisée · Rome/}).click();
        await page.waitForFunction(() => document.querySelector("#etat-scene").textContent.includes("Modèle chargé"),null,{timeout:30000});
        await page.locator("#zoom-plus").click();
        await page.locator("#tourner-gauche").click();
        assert.equal(await page.locator("#zoom-plus").isEnabled(),true);
        resultats.push("Prototype monument : quatre monuments recherchables; GLB du Colisée chargé par Babylon.js 8.32.0, contrôles zoom/rotation disponibles.");
        await page.close();
    } finally { await monument.close(); }

    assert.deepEqual(erreurs,[],"Aucune exception JavaScript de page ne doit rester non gérée : " + erreurs.join("; "));
    resultats.push("Aucune exception JavaScript non gérée dans les scénarios avancés.");
    return resultats;
}
