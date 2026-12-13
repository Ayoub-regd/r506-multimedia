import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const modele = await readFile(resolve(import.meta.dirname, "../assets/eiffel-tower-light.glb"));

async function ouvrirPage(browser, base, erreurs, viewport = { width: 390, height: 844 }) {
    const contexte = await browser.newContext({ viewport });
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
    const url = new URL("monuments.html", base);
    url.searchParams.set("test", "1");
    await page.goto(url.href, { waitUntil: "domcontentloaded" });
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
            await page.waitForFunction(() => window.testMonumentMapState
                && document.querySelector("#carte-monument canvas, #carte-monument .leaflet-container"), null,
            { timeout: 30000 });
            const etatCarte = await page.evaluate(() => window.testMonumentMapState());
            assert.equal(etatCarte.points, 1, "La carte de monument porte le point de destination.");
            assert.ok(etatCarte.labels.includes("Tour Eiffel"), "Le marqueur garde le nom du monument sur la carte.");
            assert.equal(etatCarte.route, false, "Aucun itinéraire fictif n’est dessiné sur la carte du monument.");
            await page.locator("#carte-monument").screenshot({
                path: resolve(import.meta.dirname, "../logs/raw/monument-carte-mobile.png"),
            });
            const destinationURL = new URL(await page.locator("#itineraire-monument").getAttribute("href"), page.url());
            assert.equal(destinationURL.searchParams.get("destination"), "Tour Eiffel");
            assert.equal(destinationURL.searchParams.get("lat"), "48.858264");
            assert.equal(destinationURL.searchParams.get("lng"), "2.29424");
            const urlTestable = new URL(destinationURL);
            urlTestable.searchParams.set("test", "1");
            const pageNavigation = await contexte.newPage();
            pageNavigation.on("pageerror", erreur => erreurs.push(erreur.stack ?? erreur.message));
            await pageNavigation.goto(urlTestable.href, { waitUntil: "domcontentloaded" });
            await pageNavigation.waitForFunction(() => document.querySelector("#statut-planification")
                ?.textContent.includes("Destination importée"));
            await pageNavigation.waitForFunction(() => document.querySelectorAll("#points-itineraire li").length === 1);
            assert.match(await pageNavigation.locator("#destination").textContent(), /Tour Eiffel/);
            assert.equal(await pageNavigation.locator("#points-itineraire li").count(), 1,
                "Le monument est importé comme destination; aucun départ ni GPS n’est inventé.");
            await pageNavigation.waitForFunction(async () => {
                const state = await window.testCarteState?.();
                return state && Math.abs(state.centre.lat - 48.858264) < 0.001
                    && Math.abs(state.centre.lng - 2.29424) < 0.001;
            });
            assert.equal(await pageNavigation.locator("#calculer").isDisabled(), true,
                "Le départ reste requis avant un calcul piéton.");
            const lienHostile = new URL("index.html", base);
            lienHostile.searchParams.set("destination", "<img src=x onerror=alert(1)>");
            lienHostile.searchParams.set("lat", "91");
            lienHostile.searchParams.set("lng", "181");
            await pageNavigation.goto(lienHostile.href, { waitUntil: "domcontentloaded" });
            await pageNavigation.waitForFunction(() => document.querySelector("#statut-planification")
                ?.textContent.includes("Lien de destination invalide"));
            assert.equal(await pageNavigation.locator("#destination").textContent(), "Aucune destination choisie.");
            assert.equal(await pageNavigation.locator("img[onerror]").count(), 0,
                "Le nom externe est rejeté sans créer de HTML actif.");
            const lienIncomplet = new URL("index.html", base);
            lienIncomplet.searchParams.set("destination", "Tour Eiffel");
            lienIncomplet.searchParams.set("lat", "48.858264");
            await pageNavigation.goto(lienIncomplet.href, { waitUntil: "domcontentloaded" });
            await pageNavigation.waitForFunction(() => document.querySelector("#statut-planification")
                ?.textContent.includes("Lien de destination invalide"));
            assert.equal(await pageNavigation.locator("#destination").textContent(), "Aucune destination choisie.",
                "Une coordonnée manquante ne devient jamais zéro par conversion implicite.");
            await pageNavigation.close();
            resultats.push("CARTE_MONUMENT_DESTINATION=PASS point public affiché, lien et destination validés; coordonnées invalides et HTML hostile rejetés.");
            await contexte.route("**/assets/eiffel-tower-light.glb*", route => route.fulfill({ status: 200, contentType: "model/gltf-binary", body: modele }));
        } catch (erreur) {
            echecs.push(`Carte et transfert de destination : ${erreur.message}`);
        }
        try {
            await choisirEiffel(page);
            await page.waitForTimeout(500);
            await page.screenshot({ path: resolve(import.meta.dirname, "../logs/raw/monument-page-mobile.png"), fullPage: true });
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

    {
        const { contexte, page } = await ouvrirPage(browser, base, erreurs, { width: 1440, height: 950 });
        try {
            await page.waitForFunction(() => window.testMonumentMapState
                && document.querySelector("#carte-monument canvas, #carte-monument .leaflet-container"), null,
            { timeout: 30000 });
            await contexte.route("**/assets/eiffel-tower-light.glb*", route => route.fulfill({
                status: 200, contentType: "model/gltf-binary", body: modele,
            }));
            await choisirEiffel(page);
            const disposition = await page.evaluate(() => {
                const carte = document.querySelector(".carte-monument").getBoundingClientRect();
                const modele = document.querySelector(".modele").getBoundingClientRect();
                return { largeurFenetre: innerWidth, largeurDocument: document.documentElement.scrollWidth,
                    carte: { x: carte.x, y: carte.y, largeur: carte.width },
                    modele: { x: modele.x, y: modele.y, largeur: modele.width } };
            });
            assert.ok(disposition.largeurDocument <= disposition.largeurFenetre, "La page monument ne déborde pas en largeur.");
            assert.ok(disposition.modele.x > disposition.carte.x + disposition.carte.largeur / 2,
                "Sur ordinateur, carte et modèle sont côte à côte.");
            await page.waitForTimeout(500);
            await page.screenshot({ path: resolve(import.meta.dirname, "../logs/raw/monument-page-desktop.png"), fullPage: true });
            resultats.push(`MONUMENT_BUREAU=PASS disposition=${JSON.stringify(disposition)}`);
        } catch (erreur) {
            echecs.push(`Disposition monument sur ordinateur : ${erreur.message}`);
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
