import assert from "node:assert/strict";
const tuile = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#eef1eb"/><path d="M0 70H256M0 180H256M70 0V256M180 0V256" stroke="#fff" stroke-width="12"/></svg>';
const init = `(() => {
 const key='td5-transition-stats';
 const stats=()=>JSON.parse(sessionStorage.getItem(key)||'{"gpsStarts":0,"gpsStops":0,"gpsActive":0,"cameraStarts":0,"tracksStopped":0,"enginesCreated":0,"enginesDisposed":0,"loopsActive":0}');
 const save=s=>sessionStorage.setItem(key,JSON.stringify(s));
 let next=0,active=0,s=stats();const watchers=new Map();
 Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(ok){const id=++next;watchers.set(id,ok);active=id;s=stats();s.gpsStarts++;s.gpsActive=id;save(s);return id;},clearWatch(id){watchers.delete(id);if(active===id)active=0;s=stats();s.gpsStops++;s.gpsActive=active;save(s);}}});
 window.__td5Fix=()=>{const fn=watchers.get(active);if(!fn)throw Error('GPS simulé inactif');fn({coords:{latitude:43.6973,longitude:7.2706,accuracy:8},timestamp:Date.now()});};
 Object.defineProperty(window,'DeviceOrientationEvent',{configurable:true,value:class{static async requestPermission(){return 'granted';}}});
 Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{async getUserMedia(){s=stats();s.cameraStarts++;save(s);const track={stopped:false,stop(){if(!this.stopped){this.stopped=true;s=stats();s.tracksStopped++;save(s);}},addEventListener(){},getSettings(){return {facingMode:'environment'};}};return {getTracks:()=>[track],getVideoTracks:()=>[track]};}}});
 HTMLMediaElement.prototype.play=()=>Promise.resolve();HTMLMediaElement.prototype.pause=()=>{};Object.defineProperty(HTMLMediaElement.prototype,'srcObject',{configurable:true,get(){return this.__stream??null;},set(v){this.__stream=v;}});
 const si=window.setInterval.bind(window),ci=window.clearInterval.bind(window),timers=new Set();window.setInterval=(...a)=>{const id=si(...a);timers.add(id);return id;};window.clearInterval=id=>{timers.delete(id);ci(id);};window.__timerCount=()=>timers.size;window.__td5Stats=stats;
})();`;
const babylon=`(()=>{const key='td5-transition-stats',stats=()=>JSON.parse(sessionStorage.getItem(key)||'{}'),save=v=>sessionStorage.setItem(key,JSON.stringify({...stats(),...v}));class O{add(fn){this.fn=fn;}}class E{static Instances=[];static isSupported(){return true;}constructor(){this.active=new Set();this.onContextLostObservable=new O();this.onContextRestoredObservable=new O();E.Instances.push(this);save({enginesCreated:(stats().enginesCreated||0)+1});}runRenderLoop(fn){if(!this.active.has(fn)){this.active.add(fn);save({loopsActive:(stats().loopsActive||0)+1});}}stopRenderLoop(fn){const removed=fn?this.active.delete(fn):this.active.size?(this.active.clear(),true):false;if(removed)save({loopsActive:Math.max(0,(stats().loopsActive||0)-1)});}resize(){}getRenderWidth(){return 600;}getRenderHeight(){return 480;}dispose(){if(this.disposed)return;this.disposed=true;this.stopRenderLoop();save({enginesDisposed:(stats().enginesDisposed||0)+1});E.Instances=E.Instances.filter(x=>x!==this);}}class V{constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z});}static Zero(){return new V();}}class N{constructor(){this.rotation={};this.position={};}setEnabled(){}}const mesh=()=>({parent:null,position:{},rotation:{},material:null});window.BABYLON={Engine:E,Scene:class{render(){}dispose(){}},Vector3:V,Color4:class{},Color3:{FromHexString:()=>({})},Camera:{ORTHOGRAPHIC_CAMERA:1},FreeCamera:class{setTarget(){}},HemisphericLight:class{},StandardMaterial:class{},TransformNode:N,MeshBuilder:{CreateBox:mesh,CreateCylinder:mesh}};})();`;
export default async function verifierTransitions(browser,base){
 const context=await browser.newContext({viewport:{width:390,height:844}}),errors=[];
 try{
  await context.addInitScript(init);
  await context.route('https://tile.openstreetmap.org/**',r=>r.fulfill({status:200,contentType:'image/svg+xml',body:tuile}));
  await context.route('https://cdn.jsdelivr.net/npm/babylonjs@8.32.0/babylon.js',r=>r.fulfill({status:200,contentType:'application/javascript',body:babylon}));
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto(new URL('monuments.html',base).href,{waitUntil:'domcontentloaded'});
  await page.locator('header a[href="./index.html"]').click();await page.locator('#annonces-vocales').waitFor();
  await page.locator('#demarrer').click();await page.evaluate(()=>window.__td5Fix());await page.waitForFunction(()=>document.querySelector('#statut-gps').textContent.includes('GPS actif'));
  await page.locator('#ouvrir-ar').click();await page.waitForFunction(()=>document.querySelector('#etat-ar').textContent.includes('Caméra active'));await page.waitForFunction(()=>document.querySelector('#etat-ar').textContent.includes('Flèche 3D active'));
  const active=await page.evaluate(()=>({s:window.__td5Stats(),loops:window.BABYLON.Engine.Instances.reduce((n,e)=>n+e.active.size,0)}));assert.equal(active.s.gpsActive,1);assert.equal(active.s.cameraStarts,1);assert.equal(active.loops,1);
  await page.goBack({waitUntil:'domcontentloaded'});await page.locator('#recherche-monument').waitFor();
  let s=await page.evaluate(()=>window.__td5Stats());assert.equal(s.gpsActive,0);assert.equal(s.tracksStopped,1);assert.equal(s.loopsActive,0);assert.equal(s.enginesDisposed,1);
  await page.goForward({waitUntil:'domcontentloaded'});await page.locator('#annonces-vocales').waitFor();
  const restored=await page.evaluate(()=>({s:window.__td5Stats(),timers:window.__timerCount()}));assert.equal(restored.s.gpsActive,0);assert.ok(restored.timers<=1);
  await page.locator('#demarrer').click();await page.evaluate(()=>window.__td5Fix());await page.waitForFunction(()=>document.querySelector('#statut-gps').textContent.includes('GPS actif'));
  await page.locator('#ouvrir-ar').click();await page.waitForFunction(()=>document.querySelector('#etat-ar').textContent.includes('Caméra active'));await page.locator('#fermer-ar').click();await page.waitForFunction(()=>window.__td5Stats().tracksStopped===2);
  s=await page.evaluate(()=>window.__td5Stats());assert.equal(s.gpsStarts,2);assert.ok(s.gpsActive>0);assert.equal(s.loopsActive,0);assert.equal(s.enginesCreated,2);assert.equal(s.enginesDisposed,2);
  await page.locator('.lien-monument').click();await page.locator('#recherche-monument').waitFor();s=await page.evaluate(()=>window.__td5Stats());assert.equal(s.gpsActive,0);assert.equal(s.tracksStopped,2);assert.equal(s.loopsActive,0);
  await page.goBack({waitUntil:'domcontentloaded'});await page.locator('#demarrer').waitFor();assert.equal(await page.evaluate(()=>window.__td5Stats().gpsActive),0);
  assert.deepEqual(errors,[],'Erreurs JavaScript non gérées: '+errors.join('; '));
  return ['Bouton précédent entre navigation et monuments; GPS et caméra simulés, moteurs Babylon, boucles et minuteur libérés.'];
 }finally{await context.close();}
}
