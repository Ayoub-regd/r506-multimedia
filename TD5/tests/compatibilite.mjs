import assert from "node:assert/strict";

const tuilePNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXioAAAAASUVORK5CYII=", "base64");
const init = `(() => {
 let callback=null,id=0;
 Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(ok){callback=ok;return ++id;},clearWatch(){callback=null;}}});
 window.testGPSFix=()=>callback?.({coords:{latitude:43.6973,longitude:7.2706,accuracy:10},timestamp:Date.now()});
 class U {constructor(text){this.text=text;}}
 Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:U});
 Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{speak(){},cancel(){}}});
})();`;

export default async function verifierCompatibilite(browser, base) {
    const context=await browser.newContext({viewport:{width:390,height:844}});
    const erreurs=[];
    const ressourcesLeaflet=[];
    try {
        await context.addInitScript(init);
        await context.route("https://tile.openstreetmap.org/**", route=>route.fulfill({status:200,contentType:"image/png",body:tuilePNG}));
        let requetesIGN=0;
        let requetesRoutage=0;
        await context.route("https://data.geopf.fr/geocodage/search**", route=>{
            requetesIGN++;
            const url=new URL(route.request().url());
            const features=url.searchParams.get("index")==="poi"?[]:[{type:"Feature",properties:{label:"Lieu simulé"},geometry:{type:"Point",coordinates:[7.28,43.70]}}];
            return route.fulfill({status:200,json:{features}});
        });
        await context.route("https://routing.openstreetmap.de/routed-foot/**", route=>{
            requetesRoutage++;
            const segment=new URL(route.request().url()).pathname.split("/route/v1/driving/")[1];
            const [start,end]=segment.split(";").map(part=>part.split(",").map(Number));
            return route.fulfill({status:200,json:{code:"Ok",routes:[{distance:1200,duration:480,geometry:{type:"LineString",coordinates:[start,end]},
                legs:[{distance:1200,duration:480,steps:[{mode:"walking",distance:1200,duration:480,name:"Voie simulée",maneuver:{type:"depart"}}]}]}]}});
        });
        const page=await context.newPage();
        page.on("pageerror",error=>erreurs.push(error.message));
        page.on("response",response=>{
            const url=new URL(response.url());
            if(url.hostname==="unpkg.com" && url.pathname.includes("/leaflet@1.9.4/"))
                ressourcesLeaflet.push({fichier:url.pathname.split("/").at(-1),status:response.status()});
        });
        page.on("requestfailed",request=>{
            const url=new URL(request.url());
            if(url.hostname==="unpkg.com" && url.pathname.includes("/leaflet@1.9.4/"))
                ressourcesLeaflet.push({fichier:url.pathname.split("/").at(-1),echec:request.failure()?.errorText??"inconnu"});
        });
        await page.goto(base,{waitUntil:"domcontentloaded"});
        await page.locator("#annonces-vocales").waitFor();
        assert.equal(await page.locator("#calculer").isDisabled(),true);
        await page.locator("#demarrer").click();
        await page.evaluate(()=>window.testGPSFix());
        await page.locator("#adresse").fill("Lieu simulé");
        await page.locator("#chercher").click();
        await page.getByRole("button",{name:"Lieu simulé"}).waitFor();
        await page.getByRole("button",{name:"Lieu simulé"}).click();
        await page.locator("#calculer").click();
        await page.waitForFunction(()=>document.querySelector("#resume-trajet").textContent.includes("1,2 km"),null,{timeout:10000});
        const caracteristiques=await page.evaluate(()=>({
            secure:isSecureContext,
            geolocation:!!navigator.geolocation,
            orientation:!!window.DeviceOrientationEvent,
            mediaDevices:!!navigator.mediaDevices,
            camera:!!navigator.mediaDevices?.getUserMedia,
            webgl:(()=>{try{return !!document.createElement("canvas").getContext("webgl");}catch{return false;}})(),
            clipboard:!!navigator.clipboard?.writeText,
            synthesis:!!window.speechSynthesis,
            recognition:!!(window.SpeechRecognition||window.webkitSpeechRecognition),
            permissionsApi:!!navigator.permissions?.query,
            leaflet:!!window.L,
            carteInitialisee:!!document.querySelector("#carte.leaflet-container"),
            statutCarte:document.querySelector("#statut-carte").textContent,
        }));
        const permissions=await page.evaluate(async()=>{
            const etats={};
            if(!navigator.permissions?.query)return etats;
            for(const name of ["geolocation","camera","microphone"]) {
                try {etats[name]=(await navigator.permissions.query({name})).state;}
                catch {etats[name]="requête non prise en charge";}
            }
            return etats;
        });
        const ergonomie=await page.evaluate(()=>{
            const interactifs=[...document.querySelectorAll("button, .leaflet-control-zoom a, .lien-monument")]
                .filter(element=>element.getClientRects().length);
            const zones=interactifs.map(element=>({nom:(element.textContent||element.getAttribute("aria-label")||element.title||"contrôle carte").trim(),
                largeur:Math.round(element.getBoundingClientRect().width),hauteur:Math.round(element.getBoundingClientRect().height)}));
            const fonds=[...document.querySelectorAll("#annonces-vocales, .lien-monument")].map(element=>({
                texte:getComputedStyle(element).color,fond:getComputedStyle(element).backgroundColor}));
            const nomsManquants=[...document.querySelectorAll("button")].filter(element=>element.getClientRects().length
                && !element.textContent.trim() && !element.getAttribute("aria-label")).length;
            return {zones,minimumHauteur:Math.min(...zones.map(zone=>zone.hauteur)),nomsManquants,fonds};
        });
        const performances=await page.evaluate(()=>{
            const nav=performance.getEntriesByType("navigation")[0];
            const resources=performance.getEntriesByType("resource");
            return {domContentLoadedMs:Math.round(nav?.domContentLoadedEventEnd||0),
                requetesRessources:resources.length,octetsTransfertMesurables:resources.reduce((sum,item)=>sum+(item.transferSize||0),0),
                octetsEncodeCorps:resources.reduce((sum,item)=>sum+(item.encodedBodySize||0),0)};
        });
        assert.ok(ergonomie.minimumHauteur>=44,"Les boutons et contrôles de zoom affichés doivent avoir des zones tactiles d’au moins 44 px.");
        assert.equal(ergonomie.nomsManquants,0,"Les boutons affichés doivent avoir un nom accessible.");
        assert.equal(caracteristiques.secure,true,"localhost doit fournir un contexte sécurisé de test.");
        assert.deepEqual(erreurs,[],"Erreurs JavaScript : "+erreurs.join("; "));
        await page.close();
        return [`Parcours simulé réussi : GPS injecté, IGN (${requetesIGN}) et OSRM (${requetesRoutage}) interceptés; Leaflet CDN=${JSON.stringify(ressourcesLeaflet)}; capteurs/API=${JSON.stringify(caracteristiques)}; permissions API=${JSON.stringify(permissions)}; ergonomie=${JSON.stringify(ergonomie)}; performance page=${JSON.stringify(performances)}. WebKit simulé ne représente pas un iPhone.`];
    } finally { await context.close(); }
}
