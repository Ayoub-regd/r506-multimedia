import assert from "node:assert/strict";

export default async function verifierMonument(browser, base) {
    const context=await browser.newContext({viewport:{width:390,height:844}});
    const page=await context.newPage();
    const erreurs=[];
    const consoles=[];
    const ressources=[];
    await context.addInitScript(() => {
        window.__drawCalls=0;
        const getContext=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...args) {
            const gl=getContext.call(this,type,...args);
            if(gl && /webgl/.test(type) && !gl.__td5Counted) {
                gl.__td5Counted=true;
                for(const method of ["drawElements","drawArrays"]) {
                    const original=gl[method]?.bind(gl);
                    if(original) gl[method]=(...values)=>{window.__drawCalls++;return original(...values);};
                }
            }
            return gl;
        };
    });
    page.on("pageerror",error=>erreurs.push(error.message));
    page.on("console",message=>{if(message.type()==="error")consoles.push(message.text());});
    page.on("response",response=>{if(/babylon|eiffel-tower/.test(response.url()))ressources.push({url:response.url(),status:response.status(),taille:response.headers()["content-length"]??null});});
    page.on("requestfailed",request=>ressources.push({url:request.url(),echec:request.failure()?.errorText}));
    try {
        await page.goto(new URL("monuments.html",base).href,{waitUntil:"domcontentloaded"});
        const debut=Date.now();
        await page.locator("#requete").fill("Tour Eiffel");
        await page.locator("#recherche-monument button").click();
        await page.getByRole("button",{name:/Tour Eiffel · Paris/}).click();
        try {
            await page.waitForFunction(()=>/Modèle chargé|indisponible|Impossible/.test(document.querySelector("#etat-scene").textContent),null,{timeout:15000});
        } catch { /* diagnostic en dessous */ }
        const diagnostic=await page.evaluate(()=>({status:document.querySelector("#etat-scene").textContent,
            sceneLoader:typeof window.BABYLON?.SceneLoader?.LoadAssetContainerAsync,
            moduleLoader:typeof window.BABYLON?.LoadAssetContainerAsync,
            plugin:!!window.BABYLON?.GLTF2,
            webgl:(()=>{try{return !!document.createElement("canvas").getContext("webgl");}catch{return false;}})()}));
        if(!diagnostic.status.includes("Modèle chargé")) {
            throw new Error("Échec du prototype GLB : "+JSON.stringify({diagnostic,ressources,consoles,erreurs}));
        }
        const premierChargementMs=Date.now()-debut;
        await page.locator("#zoom-plus").click();
        await page.locator("#tourner-gauche").click();
        assert.equal(await page.locator("#zoom-plus").isEnabled(),true);
        const mobile=await page.evaluate(()=>({largeurFenetre:innerWidth,largeurDocument:document.documentElement.scrollWidth,
            hauteurBouton:Math.round(document.querySelector("#zoom-plus").getBoundingClientRect().height)}));
        assert.ok(mobile.largeurDocument<=mobile.largeurFenetre,"La page 3D ne doit pas déborder en largeur sur mobile.");
        assert.ok(mobile.hauteurBouton>=44,"Les commandes 3D doivent avoir une zone tactile d’au moins 44 px.");
        await page.setViewportSize({width:1365,height:900});
        const bureau=await page.evaluate(()=>({largeurFenetre:innerWidth,largeurDocument:document.documentElement.scrollWidth}));
        assert.ok(bureau.largeurDocument<=bureau.largeurFenetre,"La page 3D ne doit pas déborder sur ordinateur.");
        await page.setViewportSize({width:390,height:844});

        const cdp=await context.newCDPSession(page);
        await cdp.send("HeapProfiler.enable");
        await cdp.send("HeapProfiler.collectGarbage");
        const memoireAvant=(await cdp.send("Runtime.getHeapUsage")).usedSize;
        const dureesRechargement=[];
        const memoireCycles=[];
        for(let index=0;index<50;index++) {
            await page.locator("#requete").fill("Château de Versailles");
            await page.locator("#recherche-monument button").click();
            await page.waitForFunction(()=>document.querySelector("#etat-scene").textContent.includes("Aucun modèle correspondant"),null,{timeout:5000});
            await cdp.send("HeapProfiler.collectGarbage");
            const heapApresLiberation=(await cdp.send("Runtime.getHeapUsage")).usedSize;
            const debutReload=Date.now();
            await page.locator("#requete").fill("Tour Eiffel");
            await page.locator("#recherche-monument button").click();
            await page.getByRole("button",{name:/Tour Eiffel · Paris/}).click();
            await page.waitForFunction(()=>document.querySelector("#etat-scene").textContent.includes("Modèle chargé"),null,{timeout:15000});
            dureesRechargement.push(Date.now()-debutReload);
            await cdp.send("HeapProfiler.collectGarbage");
            memoireCycles.push({apresLiberation:heapApresLiberation,apresRechargement:(await cdp.send("Runtime.getHeapUsage")).usedSize});
        }
        await cdp.send("HeapProfiler.collectGarbage");
        const memoireApres=(await cdp.send("Runtime.getHeapUsage")).usedSize;
        const cadence=await page.evaluate(()=>new Promise(resolve=>{
            let debutFrame=null,nombre=0;
            const frame=horodatage=>{debutFrame??=horodatage;nombre++;if(horodatage-debutFrame>=1000)resolve(Math.round(nombre*1000/(horodatage-debutFrame)));else requestAnimationFrame(frame);};
            requestAnimationFrame(frame);
        }));
        const drawCallsParSeconde=await page.evaluate(async()=>{
            const avant=window.__drawCalls;
            await new Promise(resolve=>setTimeout(resolve,1000));
            return window.__drawCalls-avant;
        });
        const mesuresReseau=await page.evaluate(()=>{
            const ressources=performance.getEntriesByType("resource");
            const modele=ressources.filter(item=>item.name.endsWith("eiffel-tower-light.glb"));
            return {nbRessources:ressources.length,octetsTransferesVisibles:ressources.reduce((s,item)=>s+(item.transferSize||0),0),
                octetsGLB:modele.map(item=>({encodedBodySize:item.encodedBodySize,transferSize:item.transferSize,durationMs:Math.round(item.duration)})),
                domContentLoadedMs:Math.round(performance.getEntriesByType("navigation")[0]?.domContentLoadedEventEnd||0)};
        });
        assert.deepEqual(erreurs,[],"Exceptions JavaScript non gérées : "+erreurs.join("; "));
        const memoireLiberee=memoireCycles.map(cycle=>cycle.apresLiberation);
        const evolutionMemoire={debut:memoireLiberee[0],fin:memoireLiberee.at(-1),variation:memoireLiberee.at(-1)-memoireLiberee[0],minimum:Math.min(...memoireLiberee),maximum:Math.max(...memoireLiberee)};
        const dureesTriees=[...dureesRechargement].sort((a,b)=>a-b);
        const syntheseDurees={nombre:dureesTriees.length,min:dureesTriees[0],mediane:dureesTriees[Math.floor(dureesTriees.length/2)],max:dureesTriees.at(-1)};
        return [`GLB chargé et manipulable; API=${JSON.stringify(diagnostic)}; premier chargement=${premierChargementMs} ms; réseau=${JSON.stringify(mesuresReseau)}; cadence requestAnimationFrame=${cadence} Hz et draw calls GL=${drawCallsParSeconde}/s (rendu headless, pas un FPS mobile); heap JS après GC=${memoireAvant}→${memoireApres} octets (GPU exclu), après libération sur 50 cycles=${JSON.stringify(evolutionMemoire)}; rechargements=${JSON.stringify(syntheseDurees)} ms; responsive mobile=${JSON.stringify(mobile)}, bureau=${JSON.stringify(bureau)}; réponses réseau=${JSON.stringify(ressources)}.`];
    } finally { await context.close(); }
}
