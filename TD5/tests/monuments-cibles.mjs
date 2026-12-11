import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const modele = await readFile(resolve(import.meta.dirname, "../assets/eiffel-tower-light.glb"));

async function ouvrirPage(browser, base, erreurs) {
    const contexte = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await contexte.addInitScript(() => {
        let ongletMasque = false;
        Object.defineProperty(document, "hidden", { configurable: true, get: () => ongletMasque });
        window.__simulerVisibilite = masque => {
            ongletMasque = masque;
            document.dispatchEvent(new Event("visibilitychange"));
        };
    });
    const page = await contexte.newPage();
    page.on("pageerror", erreur => erreurs.push(erreur.message));
    await page.goto(new URL("monuments.html", base).href, { waitUntil: "domcontentloaded" });
    return { contexte, page };
}

async function choisirEiffel(page) {
    await page.locator("#requete").fill("Tour Eiffel");
    await page.locator("#recherche-monument button").click();
    await page.getByRole("button", { name: /Tour Eiffel · Paris/ }).click();
    await page.waitForFunction(() => document.querySelector("#etat-scene").textContent.includes("Modèle chargé"), null, { timeout: 30000 });
}

async function attendreRequetes(pending, nombre) {
    const limite = Date.now() + 20000;
    while (pending.length < nombre && Date.now() < limite) await new Promise(resolve => setTimeout(resolve, 25));
    assert.equal(pending.length, nombre, `Nombre de requêtes GLB en attente : ${pending.length}, attendu ${nombre}.`);
}

export default async function verifierMonumentsCibles(browser, base) {
    const erreurs = [];
    const echecs = [];
    const resultats = [];

    {
        const { contexte, page } = await ouvrirPage(browser, base, erreurs);
        try {
            await contexte.route("**/assets/eiffel-tower-light.glb*", route => route.fulfill({ status: 200, contentType: "model/gltf-binary", body: modele }));
        } catch (erreur) {
            echecs.push(`Installation de la réponse GLB simulée : ${erreur.message}`);
        }
        try {
            await choisirEiffel(page);
            await page.evaluate(() => window.__simulerVisibilite(true));
            await page.waitForFunction(() => document.querySelector("#etat-scene").textContent.includes("Rendu suspendu"));
            await page.evaluate(() => window.__simulerVisibilite(false));
            await page.waitForFunction(() => document.querySelector("#etat-scene").textContent.includes("Modèle chargé"));
            const repriseValide = await page.evaluate(() => window.BABYLON.Engine.Instances.reduce(
                (total, engine) => total + (engine._activeRenderLoops?.length ?? 0), 0));
            if (repriseValide !== 1) echecs.push(`Retour d’onglet avec le modèle actif : ${repriseValide} boucle(s), attendu 1.`);
            await page.locator("#requete").fill("Colisée");
            await page.locator("#recherche-monument button").click();
            await page.waitForFunction(() => document.querySelector("#etat-scene").textContent.includes("Aucun modèle correspondant"));
            const avant = await page.evaluate(() => ({
                etat: document.querySelector("#etat-scene").textContent,
                boucles: window.BABYLON.Engine.Instances.reduce((total, engine) => total + (engine._activeRenderLoops?.length ?? 0), 0),
            }));
            await page.evaluate(() => window.__simulerVisibilite(true));
            await page.evaluate(() => window.__simulerVisibilite(false));
            await page.waitForTimeout(150);
            const apres = await page.evaluate(() => ({
                etat: document.querySelector("#etat-scene").textContent,
                boucles: window.BABYLON.Engine.Instances.reduce((total, engine) => total + (engine._activeRenderLoops?.length ?? 0), 0),
            }));
            const valide = avant.boucles === 0 && apres.boucles === 0
                && apres.etat.includes("Aucun modèle correspondant")
                && !apres.etat.includes("Modèle chargé");
            resultats.push(`CACHE_COLISEE_HIDDEN_RETURN=${valide ? "PASS" : "FAIL"} avant=${JSON.stringify(avant)} après=${JSON.stringify(apres)}`);
            if (!valide) echecs.push("Le modèle Eiffel en cache a réactivé le rendu ou le faux état chargé après une recherche Colisée sans résultat et un retour d’onglet.");
        } catch (erreur) {
            echecs.push(`Scénario cache/visibilité : ${erreur.message}`);
        } finally {
            await contexte.close();
        }
    }

    {
        const { contexte, page } = await ouvrirPage(browser, base, erreurs);
        const pending = [];
        await contexte.route("**/assets/eiffel-tower-light.glb*", route => { pending.push(route); });
        try {
            await page.locator("#requete").fill("Tour Eiffel");
            await page.locator("#recherche-monument button").click();
            await page.getByRole("button", { name: /Tour Eiffel · Paris/ }).click();
            await attendreRequetes(pending, 1);
            await page.locator("#requete").fill("Tour Eiffel");
            await page.locator("#recherche-monument button").click();
            await page.getByRole("button", { name: /Tour Eiffel · Paris/ }).click();
            await attendreRequetes(pending, 2);
            await pending[0].fulfill({ status: 200, contentType: "model/gltf-binary", body: modele });
            await pending[1].fulfill({ status: 200, contentType: "model/gltf-binary", body: modele });
            await page.waitForFunction(() => document.querySelector("#etat-scene").textContent.includes("Modèle chargé"), null, { timeout: 30000 });
            const final = await page.evaluate(() => ({
                etat: document.querySelector("#etat-scene").textContent,
                boucles: window.BABYLON.Engine.Instances.reduce((total, engine) => total + (engine._activeRenderLoops?.length ?? 0), 0),
            }));
            const valide = pending.length === 2 && final.etat.includes("Modèle chargé") && final.boucles === 1;
            resultats.push(`SELECTIONS_RAPIDES_GLB_RETARDE=${valide ? "PASS" : "FAIL"} requetes=${pending.length} final=${JSON.stringify(final)}`);
            if (!valide) echecs.push("Les sélections rapides pendant deux chargements GLB retardés n’aboutissent pas à un seul modèle rendu.");
        } catch (erreur) {
            for (const route of pending) {
                try { await route.abort(); } catch { /* la requête est peut-être déjà terminée */ }
            }
            echecs.push(`Scénario de sélections rapides : ${erreur.message}`);
        } finally {
            await contexte.close();
        }
    }

    try { assert.deepEqual(erreurs, [], "Erreurs JavaScript non gérées : " + erreurs.join("; ")); }
    catch (erreur) { echecs.push(erreur.message); }
    resultats.push(`PAGE_ERRORS=${JSON.stringify(erreurs)}`);
    for (const resultat of resultats) console.log("[TEST]", resultat);
    if (echecs.length) throw new Error(echecs.join("\n"));
    return ["Cache du monument, reprise après changement de visibilité, courses GLB retardées et unique boucle de rendu vérifiés."];
}
