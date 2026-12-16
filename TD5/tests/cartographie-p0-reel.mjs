import assert from "node:assert/strict";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { chromium } from "playwright";

const version = "6.22.0";
const ville = process.argv.includes("--paris")
    ? { nom: "paris", centre: [2.29424, 48.858264], route: [[2.29424, 48.858264], [2.2928, 48.8594], [2.2961, 48.8602]] }
    : process.argv.includes("--pisa")
        ? { nom: "pisa", centre: [10.39639, 43.72306], route: [[10.39639, 43.72306], [10.3957, 43.7226], [10.3972, 43.7221]] }
        : { nom: "nice", centre: [7.2686, 43.6974], route: [[7.2686, 43.6974], [7.2700, 43.7000], [7.2619, 43.7044]] };
const ignBounds = [-5.2, 41.3, 9.6, 51.1];
const insideIgn = ville.centre[0] >= ignBounds[0] && ville.centre[0] <= ignBounds[2]
    && ville.centre[1] >= ignBounds[1] && ville.centre[1] <= ignBounds[3];
const mobile = process.argv.includes("--mobile");
const capturePrefix = `p0-${ville.nom}-${mobile ? "mobile" : "desktop"}`;
const port = await new Promise((ok, fail) => {
    const server = createServer((_, response) => response.writeHead(204).end());
    server.once("error", fail);
    server.listen(0, "127.0.0.1", () => {
        const address = server.address();
        server.close(() => ok(address.port));
    });
});

const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="https://unpkg.com/maplibre-gl@${version}/dist/maplibre-gl.css">
<style>html,body,#map{height:100%;margin:0}body{font:16px sans-serif}</style></head>
<body><div id="map"></div><script type="module">
import * as maplibregl from "https://unpkg.com/maplibre-gl@${version}/dist/maplibre-gl.mjs";
const log = [];
const insideIgn = ${JSON.stringify(insideIgn)};
window.probe = {version:"${version}",supported:false,log,ready:false};
let map;
try {
 map = new maplibregl.Map({container:"map",style:"https://tiles.openfreemap.org/styles/liberty",
  center:${JSON.stringify(ville.centre)},zoom:15,maxPitch:60,attributionControl:true});
 window.probe.supported=true;
} catch(error) {
 window.probe.ready=true;
 window.probe.error=String(error?.message||error);
 throw error;
}
map.on("error", event => log.push({kind:"map-error",message:String(event.error?.message||event.error||"Erreur MapLibre").slice(0,180)}));
map.once("load", () => {
 const firstSymbol=map.getStyle().layers.find(layer=>layer.type==="symbol");
 map.addSource("ign-ortho",{type:"raster",tiles:[
  "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM_0_19&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}"
 ],tileSize:256,minzoom:0,maxzoom:19,bounds:[-5.2,41.3,9.6,51.1],attribution:'© <a href="https://www.ign.fr/">IGN</a>'});
 map.addLayer({id:"ign-imagery",type:"raster",source:"ign-ortho",layout:{visibility:"none"},paint:{"raster-opacity":1}},firstSymbol?.id);
 map.addSource("probe-route-source",{type:"geojson",data:{type:"FeatureCollection",features:[
  {type:"Feature",properties:{},geometry:{type:"LineString",coordinates:${JSON.stringify(ville.route)}}},
  {type:"Feature",properties:{},geometry:{type:"Point",coordinates:${JSON.stringify(ville.route.at(-1))}}}
 ]}});
 map.addLayer({id:"probe-route",type:"line",source:"probe-route-source",filter:["==",["geometry-type"],"LineString"],paint:{"line-color":"#006dba","line-width":5}});
 map.addLayer({id:"probe-destination",type:"circle",source:"probe-route-source",filter:["==",["geometry-type"],"Point"],paint:{"circle-radius":7,"circle-color":"#006451","circle-stroke-color":"white","circle-stroke-width":2}});
 window.setMode = async mode => {
  const layers=map.getStyle().layers.filter(layer=>layer.id!=="ign-imagery"&&layer.id!=="probe-route"&&layer.id!=="probe-destination");
  for(const layer of layers){
   const visible=layer.id==="building-3d"?mode==="3d":true;
   const next=visible?"visible":"none";
   if((map.getLayoutProperty(layer.id,"visibility")??"visible")!==next) map.setLayoutProperty(layer.id,"visibility",next);
  }
  const imageryVisibility=["satellite","hybrid"].includes(mode)?"visible":"none";
  if(map.getLayoutProperty("ign-imagery","visibility")!==imageryVisibility) map.setLayoutProperty("ign-imagery","visibility",imageryVisibility);
  const firstSymbol=layers.find(layer=>layer.type==="symbol");
  const before=mode==="satellite"?"probe-route":firstSymbol?.id;
  if(before){
   const order=map.getStyle().layers.map(layer=>layer.id);
   if(order.indexOf("ign-imagery")!==order.indexOf(before)-1) map.moveLayer("ign-imagery",before);
  }
  const extrusion=map.getLayer("building-3d");
  const targetExtrusion=mode==="3d"?"visible":"none";
  if(extrusion&&map.getLayoutProperty("building-3d","visibility")!==targetExtrusion) map.setLayoutProperty("building-3d","visibility",targetExtrusion);
  const pitch=mode==="3d"?55:0,bearing=mode==="3d"?25:0;
  if(map.getPitch()!==pitch||map.getBearing()!==bearing) map.jumpTo({pitch,bearing});
  map.triggerRepaint();
  const imagerieRequise=insideIgn&&["satellite","hybrid"].includes(mode);
  await new Promise(resolve=>requestAnimationFrame(resolve));
  const stable=()=>map.isStyleLoaded()&&map.areTilesLoaded()&&!map.isMoving()
      &&(!imagerieRequise||map.isSourceLoaded("ign-ortho"));
  if(!stable()){
   await new Promise(resolve=>{
    let termine=false;
    let limite;
    const finir=()=>{if(termine)return;termine=true;clearTimeout(limite);map.off("idle",verifier);resolve();};
    const verifier=()=>{if(stable())finir();};
    map.on("idle",verifier);
    limite=setTimeout(finir,1800);
   });
  }
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  window.map=map;
  const baseLayers=map.getStyle().layers.filter(layer=>layer.id!=="ign-imagery"&&layer.id!=="probe-route"&&layer.id!=="probe-destination");
  return {mode,center:map.getCenter().toArray(),zoom:map.getZoom(),pitch:map.getPitch(),bearing:map.getBearing(),
   route:!!map.getLayer("probe-route"),destination:!!map.getLayer("probe-destination"),
   imagery:map.getLayoutProperty("ign-imagery","visibility"),extrusion:extrusion?map.getLayoutProperty("building-3d","visibility"):null,
   buildingFeatures:extrusion?map.queryRenderedFeatures({layers:["building-3d"]}).length:null,
    baseVisible:baseLayers.filter(layer=>layer.type!=="background"&&map.getLayoutProperty(layer.id,"visibility")!=="none").length,
   baseLayerCount:baseLayers.length,styleLoaded:map.isStyleLoaded(),tilesLoaded:map.areTilesLoaded(),imageryLoaded:map.isSourceLoaded("ign-ortho")};
 };
 window.probe.ready=true;
});
</script></body></html>`;

const server = createServer((_, response) => {
    response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    response.end(html);
});
await new Promise((ok, fail) => { server.once("error", fail); server.listen(port, "127.0.0.1", ok); });
let browser;
try {
    browser = await chromium.launch(process.platform === "win32" ? { channel: "chrome" } : {});
} catch (error) {
    if (process.platform !== "win32" || !String(error.message).includes("Executable doesn't exist")) throw error;
    browser = await chromium.launch();
}
const page = await browser.newPage({ viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 } });
const errors = [];
const failedRequests = [];
const imageryResponses = [];
page.on("pageerror", error => errors.push(error.message));
page.on("console", message => { if (message.type() === "error") errors.push(message.text().slice(0, 180)); });
page.on("requestfailed", request => failedRequests.push({ url: new URL(request.url()).origin, error: request.failure()?.errorText }));
page.on("response", response => { if (response.url().includes("data.geopf.fr/wmts")) imageryResponses.push(response.status()); });
try {
    await page.goto(`http://127.0.0.1:${port}`, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.probe?.ready, undefined, { timeout: 60000 });
    await page.waitForFunction(() => document.querySelector(".maplibregl-canvas"), undefined, { timeout: 15000 });
    const initial = await page.evaluate(() => ({ supported: window.probe.supported, version: window.probe.version }));
    assert.equal(initial.supported, true, "WebGL indisponible dans Chromium.");
    const results = [];
    for (const mode of ["plan", "satellite", "hybrid", "3d"]) {
        const state = await page.evaluate(mode => window.setMode(mode), mode);
        console.log("P0_VIEW", JSON.stringify(state));
        await page.screenshot({ path: resolve(import.meta.dirname, `../logs/raw/${capturePrefix}-${mode}.png`) });
        if (mode === "satellite" && !imageryResponses.some(status => status >= 200 && status < 300)) {
            try { await page.waitForResponse(response => response.url().includes("data.geopf.fr/wmts") && response.ok(), { timeout: 10000 }); }
            catch { /* Le résultat d'échec est rapporté plus bas avec les statuts réseau observés. */ }
        }
        await page.waitForTimeout(500);
        const settled = await page.evaluate(() => ({
            styleLoaded: map.isStyleLoaded(),
            tilesLoaded: map.areTilesLoaded(),
            imageryLoaded: map.isSourceLoaded("ign-ortho"),
            imageryVisible: map.getLayoutProperty("ign-imagery", "visibility"),
        }));
        console.log("P0_SETTLED", mode, JSON.stringify(settled));
        await page.screenshot({ path: resolve(import.meta.dirname, "../logs/raw/p0-" + ville.nom + "-" + mode + "-late.png") });
        assert.equal(state.route, true, `Itinéraire perdu dans ${mode}.`);
        assert.equal(state.destination, true, `Destination perdue dans ${mode}.`);
        assert.ok(Math.abs(state.center[0] - ville.centre[0]) < 0.0001 && Math.abs(state.center[1] - ville.centre[1]) < 0.0001,
            `Centre de carte modifié dans ${mode}.`);
        if (mode === "satellite" || mode === "hybrid") assert.equal(state.imagery, "visible");
        if (mode === "3d") assert.equal(state.extrusion, "visible", "Bâtiments extrudés absents.");
        results.push(state);
    }
    if (!insideIgn) {
        assert.equal(imageryResponses.length, 0,
            "Une requête IGN est partie alors que le centre est hors emprise.");
        assert.ok(results.filter(state => ["satellite", "hybrid"].includes(state.mode))
            .every(state => state.baseVisible > 0), "Le fond vectoriel doit rester visible hors emprise IGN.");
    }
    if (insideIgn && !imageryResponses.some(status => status >= 200 && status < 300)) {
        await page.waitForTimeout(5000);
    }
    if (insideIgn) assert.ok(imageryResponses.some(status => status >= 200 && status < 300),
        `Aucune tuile IGN chargée. Statuts: ${imageryResponses.join(",") || "aucune réponse"}`);
    assert.equal(errors.length, 0, `Erreurs navigateur: ${errors.join(" | ")}`);
    console.log(JSON.stringify({ city: ville.nom, browser: browser.version(), ...initial, views: results, ignResponses: imageryResponses, browserErrors: errors.length }));
} catch (error) {
    console.error(JSON.stringify({ probeError: error.message, browserErrors: errors, failedRequests, imageryResponses }));
    throw error;
} finally {
    await browser.close();
    await new Promise(resolveClose => server.close(resolveClose));
}
