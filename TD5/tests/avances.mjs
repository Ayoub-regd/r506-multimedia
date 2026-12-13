import assert from "node:assert/strict";

const tuilePNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXioAAAAASUVORK5CYII=", "base64");

const babylonStub = `
(() => {
 const m = window.__babylonMetrics ??= { created: 0, disposed: 0, scenes: 0, scenesDisposed: 0, loops: 0, tracks: 0, tracksStopped: 0, resizes: 0 };
 class Observable { add(fn) { this.fn = fn; } fire() { this.fn?.(); } }
 class Engine {
  static isSupported() { return true; }
  constructor() { m.created++; this.onContextLostObservable = new Observable(); this.onContextRestoredObservable = new Observable(); this.active = new Set(); Engine.last = this; }
  runRenderLoop(fn) { if (!this.active.has(fn)) { this.active.add(fn); m.loops++; } }
  stopRenderLoop(fn) { if (fn ? this.active.delete(fn) : (this.active.clear(), true)) m.loops = Math.max(0, m.loops - 1); }
  resize() { m.resizes++; } getRenderWidth() { return 600; } getRenderHeight() { return 480; }
  dispose() { if (!this.disposed) { this.disposed = true; this.stopRenderLoop(); m.disposed++; } }
 }
 class V3 { constructor(x=0,y=0,z=0) { Object.assign(this,{x,y,z}); } static Zero() { return new V3(); } }
 class Scene { constructor() { m.scenes++; } render() {} dispose() { if (!this.disposed) { this.disposed=true; m.scenesDisposed++; } } }
 class FreeCamera { constructor() {} setTarget() {} }
 class Node { constructor() { this.rotation = {}; this.position = {}; } setEnabled() {} }
 class Mat { constructor() { this.diffuseColor = {}; this.emissiveColor = {}; } }
 const mesh = () => ({ parent:null, position:{}, rotation:{}, material:null });
 window.BABYLON = { Engine, Scene, Vector3:V3, Color4:class {}, Color3:{FromHexString:()=>({})},
  Camera:{ORTHOGRAPHIC_CAMERA:1}, FreeCamera, HemisphericLight:class {}, StandardMaterial:Mat,
  TransformNode:Node, MeshBuilder:{CreateBox:mesh, CreateCylinder:mesh} };
})();`;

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
 window.__babylonMetrics ??= {created:0,disposed:0,scenes:0,scenesDisposed:0,loops:0,tracks:0,tracksStopped:0,resizes:0};
 window.__cameraCalls=0;
 window.__tracks=[];
 window.__delayFirstCamera=false;
 Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{async getUserMedia(){
  const call=++window.__cameraCalls;
  if(call===1 && window.__delayFirstCamera) await new Promise(resolve=>window.__resolveCameraFirst=resolve);
  const track={request:call,stopped:false,stop(){if(!this.stopped){this.stopped=true;window.__babylonMetrics.tracksStopped++;}},addEventListener(type,fn){this.ended=fn;},end(){this.stop();this.ended?.();},getSettings(){return {facingMode:'environment'};}};
  window.__babylonMetrics.tracks++;window.__lastTrack=track;window.__tracks.push(track);
  return {getTracks:()=>[track],getVideoTracks:()=>[track]};
 }}});
 HTMLMediaElement.prototype.play=()=>Promise.resolve();
 HTMLMediaElement.prototype.pause=()=>{};
 Object.defineProperty(HTMLMediaElement.prototype,'srcObject',{configurable:true,get(){return this.__testStream??null;},set(stream){this.__testStream=stream;}});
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
        assert.equal(await page.evaluate(() => window.testIntervals()),2,"L’actualisation et la simulation ont chacune un intervalle actif.");
        await page.evaluate(() => window.testVisibility(true));
        assert.equal(await page.evaluate(() => window.testIntervals()),0,"L’actualisation et la simulation s’arrêtent en arrière-plan.");
        assert.equal(await page.locator("#pause-demo").textContent(),"Reprendre","La démo reste en pause jusqu’à une action humaine.");
        await page.evaluate(() => window.testVisibility(false));
        assert.equal(await page.evaluate(() => window.testIntervals()),1,"Seule l’actualisation reprend automatiquement au premier plan.");
        assert.equal(await page.locator("#pause-demo").textContent(),"Reprendre");
        resultats.push("Cycle pagehide/pageshow/visibilité : une minuterie unique au premier plan; la démo se met en pause en arrière-plan et ne repart pas seule.");
        await page.close();
    } finally { await contexte.close(); }

    const arContext = await browser.newContext({viewport:{width:390,height:844}});
    try {
        await arContext.addInitScript(init);
        await arContext.route("https://tile.openstreetmap.org/**", route => route.fulfill({status:200,contentType:"image/png",body:tuilePNG}));
        await arContext.route("https://cdn.jsdelivr.net/npm/babylonjs@8.32.0/babylon.js", route => route.fulfill({status:200,contentType:"application/javascript",body:babylonStub}));
        const page=await arContext.newPage();
        page.on("pageerror", erreur => erreurs.push(erreur.message));
        await page.goto(base,{waitUntil:"domcontentloaded"});
        for(let index=0;index<4;index++) {
            await page.locator("#ouvrir-ar").click();
            await page.waitForFunction(() => document.querySelector("#etat-ar").textContent.includes("Flèche 3D active"),null,{timeout:5000});
            if(index===0) {
                await page.waitForFunction(() => document.querySelector("#etat-ar").textContent.includes("Caméra active"),null,{timeout:5000});
                const redimensionnements=await page.evaluate(()=>window.__babylonMetrics.resizes);
                await page.setViewportSize({width:844,height:390});
                await page.waitForFunction(nombre=>window.__babylonMetrics.resizes>nombre,redimensionnements);
                const paysage=await page.locator("#canvas-ar").evaluate(canvas=>({largeur:canvas.getBoundingClientRect().width,hauteur:canvas.getBoundingClientRect().height}));
                assert.ok(paysage.largeur>=840 && paysage.hauteur>=385,"La caméra et la flèche doivent suivre le redimensionnement paysage.");
                await page.setViewportSize({width:390,height:844});
                await page.evaluate(() => window.BABYLON.Engine.last.onContextLostObservable.fire());
                await page.waitForFunction(() => document.querySelector("#etat-ar").textContent.includes("Contexte WebGL perdu"));
                await page.evaluate(() => window.BABYLON.Engine.last.onContextRestoredObservable.fire());
                await page.waitForFunction(() => document.querySelector("#etat-ar").textContent.includes("Flèche 3D active"));
                await page.evaluate(() => window.testVisibility(true));
                await page.waitForFunction(() => document.querySelector("#etat-ar").textContent.includes("Rendu suspendu"));
                assert.equal(await page.evaluate(() => window.__babylonMetrics.loops),0,"Le rendu doit s’arrêter quand l’onglet est masqué.");
                assert.equal(await page.evaluate(() => window.__babylonMetrics.tracksStopped),1,"La piste caméra doit être arrêtée en arrière-plan.");
                await page.evaluate(() => window.testVisibility(false));
                try {
                    await page.waitForFunction(() => document.querySelector("#etat-ar").textContent.includes("Caméra active"),null,{timeout:5000});
                } catch {
                    const diagnostic=await page.evaluate(() => ({status:document.querySelector("#etat-ar").textContent,
                        hidden:document.hidden,calls:window.__cameraCalls,metrics:window.__babylonMetrics}));
                    throw new Error("La caméra n’a pas repris après visibilitychange : "+JSON.stringify(diagnostic));
                }
                assert.equal(await page.evaluate(() => window.__babylonMetrics.loops),1,"Un seul rendu doit reprendre au retour.");
                await page.evaluate(() => window.__lastTrack.end());
                await page.waitForFunction(() => document.querySelector("#etat-ar").textContent.includes("Flux caméra interrompu"));
                await page.evaluate(() => window.testVisibility(true));
                await page.evaluate(() => window.testVisibility(false));
                await page.waitForFunction(() => window.__cameraCalls===3
                    && document.querySelector("#etat-ar").textContent.includes("Caméra active"));
                assert.equal(await page.evaluate(() => window.__babylonMetrics.loops),1,
                    "La reconnexion caméra ne doit pas créer une deuxième boucle Babylon.");
            }
            await page.locator("#fermer-ar").click();
            await page.waitForFunction(() => window.__babylonMetrics?.loops===0);
        }
        const metrics=await page.evaluate(() => window.__babylonMetrics);
        assert.equal(metrics.created,metrics.disposed,"Chaque moteur Babylon doit être détruit à la fermeture.");
        assert.equal(metrics.scenes,metrics.scenesDisposed,"Chaque scène Babylon doit être libérée.");
        assert.equal(metrics.loops,0,"Aucune boucle de rendu ne doit rester active après fermeture.");
        assert.equal(metrics.tracks,metrics.tracksStopped,"Toutes les pistes simulées doivent être arrêtées après fermeture.");
        resultats.push("AR avec Babylon.js simulé : 4 ouvertures/fermetures, contexte WebGL perdu/restauré, onglet masqué, piste terminée; scènes, moteurs, boucles et pistes libérés.");
        await page.close();
    } finally { await arContext.close(); }

    const pending=await browser.newContext({viewport:{width:390,height:844}});
    try {
        await pending.addInitScript(init);
        await pending.route("https://tile.openstreetmap.org/**", route => route.fulfill({status:200,contentType:"image/png",body:tuilePNG}));
        await pending.route("https://cdn.jsdelivr.net/npm/babylonjs@8.32.0/babylon.js", route => route.fulfill({status:200,contentType:"application/javascript",body:babylonStub}));
        const page=await pending.newPage();
        page.on("pageerror", erreur => erreurs.push(erreur.message));
        await page.goto(base,{waitUntil:"domcontentloaded"});
        await page.evaluate(()=>window.__delayFirstCamera=true);
        await page.locator("#ouvrir-ar").click();
        await page.waitForFunction(()=>window.__cameraCalls===1);
        await page.evaluate(()=>window.testVisibility(true));
        await page.evaluate(()=>window.testVisibility(false));
        await page.waitForFunction(()=>window.__cameraCalls===2 && document.querySelector("#etat-ar").textContent.includes("Caméra active"),null,{timeout:5000});
        await page.evaluate(()=>window.__resolveCameraFirst());
        await page.waitForFunction(()=>window.__babylonMetrics.tracks===2 && window.__babylonMetrics.tracksStopped===1);
        const pistes=await page.evaluate(()=>({ancienneArretee:window.__tracks.find(piste=>piste.request===1).stopped,
            nouvelleArretee:window.__tracks.find(piste=>piste.request===2).stopped,
            statut:document.querySelector("#etat-ar").textContent,loops:window.__babylonMetrics.loops}));
        assert.deepEqual(pistes,{ancienneArretee:true,nouvelleArretee:false,statut:"Caméra active · Flèche 3D active",loops:1},
            "La réponse caméra tardive doit s’arrêter sans toucher le flux de la nouvelle session.");
        await page.locator("#fermer-ar").click();
        const metrics=await page.evaluate(()=>window.__babylonMetrics);
        assert.equal(metrics.tracks,metrics.tracksStopped);
        resultats.push("Course caméra différée : après masquage/retour, le flux obsolète est arrêté et le nouveau reste actif; paysage redimensionné sans créer de boucle supplémentaire.");
        await page.close();
    } finally { await pending.close(); }

    const race=await browser.newContext({viewport:{width:390,height:844}});
    try {
        await race.addInitScript(init);
        await race.route("https://tile.openstreetmap.org/**", route => route.fulfill({status:200,contentType:"image/png",body:tuilePNG}));
        await race.route("https://cdn.jsdelivr.net/npm/babylonjs@8.32.0/babylon.js", async route => {
            await new Promise(resolve=>setTimeout(resolve,250));
            await route.fulfill({status:200,contentType:"application/javascript",body:babylonStub});
        });
        const page=await race.newPage();
        page.on("pageerror", erreur => erreurs.push(erreur.message));
        await page.goto(base,{waitUntil:"domcontentloaded"});
        await page.locator("#ouvrir-ar").click();
        await page.locator("#fermer-ar").click();
        await page.waitForTimeout(450);
        const metrics=await page.evaluate(() => window.__babylonMetrics ?? {created:0,loops:0,tracks:0,tracksStopped:0});
        assert.equal(metrics.created,0,"Une fermeture pendant le chargement ne doit pas créer un moteur devenu obsolète.");
        assert.equal(metrics.loops,0);
        assert.equal(metrics.tracks,metrics.tracksStopped,"Le flux reçu après fermeture doit immédiatement être arrêté.");
        resultats.push("Course de fermeture pendant l’initialisation AR : aucun moteur obsolète créé, flux tardif arrêté.");
        await page.close();
    } finally { await race.close(); }

    const monument=await browser.newContext({viewport:{width:390,height:844}});
    try {
        const page=await monument.newPage();
        page.on("pageerror", erreur => erreurs.push(erreur.message));
        await page.goto(new URL("monuments.html",base).href,{waitUntil:"domcontentloaded"});
        await page.locator("#requete").fill("Colisée");
        await page.locator("#recherche-monument button").click();
        assert.match(await page.locator("#statut").textContent(),/Aucun monument trouvé/,
            "Le prototype ne doit pas prétendre posséder un catalogue universel.");
        await page.locator("#requete").fill("Tour Eiffel");
        await page.locator("#recherche-monument button").click();
        await page.getByRole("button",{name:/Tour Eiffel · Paris/}).click();
        await page.waitForFunction(() => document.querySelector("#etat-scene").textContent.includes("Modèle chargé"),null,{timeout:30000});
        await page.locator("#zoom-plus").click();
        await page.locator("#tourner-gauche").click();
        assert.equal(await page.locator("#zoom-plus").isEnabled(),true);
        resultats.push("Prototype monument : recherche bornée à la Tour Eiffel; GLB local chargé par Babylon.js 8.32.0, contrôles zoom/rotation disponibles.");
        await page.close();
    } finally { await monument.close(); }

    assert.deepEqual(erreurs,[],"Aucune exception JavaScript de page ne doit rester non gérée : " + erreurs.join("; "));
    resultats.push("Aucune exception JavaScript non gérée dans les scénarios avancés.");
    return resultats;
}
