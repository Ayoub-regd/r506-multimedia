import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const modele = await readFile(resolve(import.meta.dirname, "../assets/eiffel-tower-light.glb"));

async function ouvrirPage(browser, base, erreurs, viewport = { width: 390, height: 844 }, moteur = null) {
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
    if (moteur) url.searchParams.set("carte", moteur);
    await page.goto(url.href, { waitUntil: "domcontentloaded" });
    return { contexte, page };
}

async function choisirEiffel(page) {
    await page.locator("#requete").fill("Tour Eiffel");
    await page.locator("#recherche-monument button").click();
    await page.getByRole("button", { name: /Tour Eiffel · Paris/ }).click();
    await page.waitForFunction(() => document.querySelector("#etat-scene").textContent.includes("Modèle chargé"), null, { timeout: 30000 });
}

async function choisirCatalogue(page, recherche, nom, latitude, longitude) {
    const nomModele = nom.split(" · ")[0];
    await page.locator("#requete").fill(recherche);
    await page.locator("#recherche-monument button").click();
    await page.getByRole("button", { name: new RegExp(nom) }).click();
    await page.waitForFunction(() => document.querySelector("#etat-scene").textContent.includes("Modèle chargé"), null,
        { timeout: 30000 });
    await page.waitForFunction(async ({ lat, lng }) => {
        const centre = (await window.testMonumentMapState?.())?.centre;
        return centre && Math.abs(centre.lat - lat) < 0.001 && Math.abs(centre.lng - lng) < 0.001;
    }, { lat: latitude, lng: longitude }, { timeout: 5000 });
    const selection = await page.evaluate(async () => ({
        titre: document.querySelector("#titre-modele").textContent,
        destination: new URL(document.querySelector("#itineraire-monument").href).searchParams.get("destination"),
        centre: (await window.testMonumentMapState()).centre,
    }));
    assert.match(selection.titre, new RegExp(nomModele), "Le titre de scène correspond au modèle sélectionné.");
    assert.equal(selection.destination, nomModele, "Le lien d’itinéraire suit le monument sélectionné.");
    assert.ok(Math.abs(selection.centre.lat - latitude) < 0.001 && Math.abs(selection.centre.lng - longitude) < 0.001,
        "La carte est recentrée sur le repère du monument sélectionné.");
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
        let etapeCarteDestination = "initialisation de la carte monument";
        try {
            await page.waitForFunction(() => window.testMonumentMapState
                && document.querySelector("#carte-monument canvas, #carte-monument.leaflet-container, #carte-monument .leaflet-container"), null,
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
            etapeCarteDestination = "ouverture du lien avec destination";
            await pageNavigation.goto(urlTestable.href, { waitUntil: "domcontentloaded" });
            etapeCarteDestination = "statut de destination importée";
            await pageNavigation.waitForFunction(() => document.querySelector("#statut-planification")
                ?.textContent.includes("Destination importée"), null, { timeout: 5000 });
            etapeCarteDestination = "point affiché dans la liste";
            await pageNavigation.waitForFunction(() => document.querySelectorAll("#points-itineraire li").length === 1);
            assert.match(await pageNavigation.locator("#destination").textContent(), /Tour Eiffel/);
            assert.equal(await pageNavigation.locator("#points-itineraire li").count(), 1,
                "Le monument est importé comme destination; aucun départ ni GPS n’est inventé.");
            etapeCarteDestination = "carte recentrée sur le lien";
            await pageNavigation.waitForFunction(async () => {
                const state = await window.testCarteState?.();
                return state && Math.abs(state.centre.lat - 48.858264) < 0.001
                    && Math.abs(state.centre.lng - 2.29424) < 0.001;
            }, null, { timeout: 5000 });
            assert.equal(await pageNavigation.locator("#calculer").isDisabled(), true,
                "Le départ reste requis avant un calcul piéton.");
            const lienHostile = new URL("index.html", base);
            lienHostile.searchParams.set("destination", "<img src=x onerror=alert(1)>");
            lienHostile.searchParams.set("lat", "91");
            lienHostile.searchParams.set("lng", "181");
            etapeCarteDestination = "rejet du lien hostile";
            await pageNavigation.goto(lienHostile.href, { waitUntil: "domcontentloaded" });
            await pageNavigation.waitForFunction(() => document.querySelector("#statut-planification")
                ?.textContent.includes("Lien de destination invalide"));
            assert.equal(await pageNavigation.locator("#destination").textContent(), "Aucune destination choisie.");
            assert.equal(await pageNavigation.locator("img[onerror]").count(), 0,
                "Le nom externe est rejeté sans créer de HTML actif.");
            const lienIncomplet = new URL("index.html", base);
            lienIncomplet.searchParams.set("destination", "Tour Eiffel");
            lienIncomplet.searchParams.set("lat", "48.858264");
            etapeCarteDestination = "rejet du lien incomplet";
            await pageNavigation.goto(lienIncomplet.href, { waitUntil: "domcontentloaded" });
            await pageNavigation.waitForFunction(() => document.querySelector("#statut-planification")
                ?.textContent.includes("Lien de destination invalide"));
            assert.equal(await pageNavigation.locator("#destination").textContent(), "Aucune destination choisie.",
                "Une coordonnée manquante ne devient jamais zéro par conversion implicite.");
            await pageNavigation.close();
            resultats.push("CARTE_MONUMENT_DESTINATION=PASS point public affiché, lien et destination validés; coordonnées invalides et HTML hostile rejetés.");
            await contexte.route("**/assets/eiffel-tower-light.glb*", route => route.fulfill({ status: 200, contentType: "model/gltf-binary", body: modele }));
        } catch (erreur) {
            const etat = await page.evaluate(() => ({ url: location.href,
                statut: document.querySelector("#statut-planification")?.textContent,
                destination: document.querySelector("#destination")?.textContent,
                carte: window.testCarteState?.() }));
            echecs.push(`Carte et transfert de destination [${etapeCarteDestination}] : ${erreur.message}; état=${JSON.stringify(etat)}`);
        }
        let etapeVisibilite = "sélection de la Tour Eiffel";
        try {
            await choisirEiffel(page);
            await page.waitForTimeout(500);
            await page.screenshot({ path: resolve(import.meta.dirname, "../logs/raw/monument-page-mobile.png"), fullPage: true });
            etapeVisibilite = "mise en arrière-plan avec modèle actif";
            await page.evaluate(() => window.__simulerVisibilite(true));
            await page.waitForFunction(() => document.querySelector("#etat-scene").textContent.includes("Rendu suspendu"));
            etapeVisibilite = "retour au premier plan avec modèle actif";
            await page.evaluate(() => window.__simulerVisibilite(false));
            await page.waitForFunction(() => document.querySelector("#etat-scene").textContent.includes("Modèle chargé"));
            const repriseValide = await page.evaluate(() => window.BABYLON.Engine.Instances.reduce(
                (total, engine) => total + (engine._activeRenderLoops?.length ?? 0), 0));
            if (repriseValide !== 1) echecs.push(`Retour d’onglet avec le modèle actif : ${repriseValide} boucle(s), attendu 1.`);
            etapeVisibilite = "recherche sans modèle correspondant";
            await page.locator("#requete").fill("Château de Versailles");
            await page.locator("#recherche-monument button").click();
            await page.waitForFunction(() => document.querySelector("#etat-scene").textContent.includes("Aucun modèle correspondant"));
            const avant = await page.evaluate(() => ({
                etat: document.querySelector("#etat-scene").textContent,
                boucles: window.BABYLON.Engine.Instances.reduce((total, engine) => total + (engine._activeRenderLoops?.length ?? 0), 0),
            }));
            etapeVisibilite = "mise en arrière-plan sans modèle";
            await page.evaluate(() => window.__simulerVisibilite(true));
            etapeVisibilite = "retour au premier plan sans modèle";
            await page.evaluate(() => window.__simulerVisibilite(false));
            await page.waitForTimeout(150);
            const apres = await page.evaluate(() => ({
                etat: document.querySelector("#etat-scene").textContent,
                boucles: window.BABYLON.Engine.Instances.reduce((total, engine) => total + (engine._activeRenderLoops?.length ?? 0), 0),
            }));
            const valide = avant.boucles === 0 && apres.boucles === 0
                && apres.etat.includes("Aucun modèle correspondant")
                && !apres.etat.includes("Modèle chargé");
            resultats.push(`CACHE_MODELE_ABSENT_HIDDEN_RETURN=${valide ? "PASS" : "FAIL"} avant=${JSON.stringify(avant)} après=${JSON.stringify(apres)}`);
            if (!valide) echecs.push("Le modèle Eiffel en cache a réactivé le rendu ou le faux état chargé après une recherche sans résultat et un retour d’onglet.");
            etapeVisibilite = "sélection des modèles du catalogue";
            await page.locator("#requete").fill("Tour");
            await page.locator("#recherche-monument button").click();
            assert.equal(await page.locator("#resultats button").count(), 2,
                "Une recherche générale présente plusieurs modèles à choisir.");
            await choisirCatalogue(page, "Colisée", "Colisée · Rome", 41.8902, 12.4922);
            await choisirCatalogue(page, "Pyramide de Gizeh", "Pyramide de Gizeh", 29.97915, 31.13422);
            await choisirCatalogue(page, "Tour de Pise", "Tour de Pise · Pise", 43.72306, 10.39639);
            resultats.push("CATALOGUE_GLBS=PASS Colisée, Pyramide de Gizeh et Tour de Pise chargés depuis les fichiers locaux; marqueur, titre et lien mis à jour.");
        } catch (erreur) {
            const etat = await page.evaluate(() => ({
                statut: document.querySelector("#etat-scene")?.textContent,
                titre: document.querySelector("#titre-modele")?.textContent,
                requete: document.querySelector("#requete")?.value,
                centre: window.testMonumentMapState?.()?.centre,
                url: location.href,
            }));
            echecs.push(`Scénario cache/visibilité [${etapeVisibilite}] : ${erreur.message}; état=${JSON.stringify(etat)}`);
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
                && document.querySelector("#carte-monument canvas, #carte-monument.leaflet-container, #carte-monument .leaflet-container"), null,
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

    {
        const { contexte, page } = await ouvrirPage(browser, base, erreurs, { width: 1440, height: 950 }, "maplibre");
        try {
            await page.waitForFunction(() => window.testMonumentMapState
                && document.querySelector("#carte-monument canvas, #carte-monument.leaflet-container, #carte-monument .leaflet-container"), null,
            { timeout: 30000 });
            const initial = await page.evaluate(() => window.testMonumentMapState());
            if (initial.moteur !== "MapLibre") {
                resultats.push("FONDS_IGN_HORS_EMPRISE=NON_APPLICABLE MapLibre/WebGL indisponible; secours Leaflet opérationnel.");
            } else {
                await choisirCatalogue(page, "Tour de Pise", "Tour de Pise · Pise", 43.72306, 10.39639);
                const requetesIGN = [];
                page.on("request", requete => {
                    if (requete.url().startsWith("https://data.geopf.fr/wmts")) requetesIGN.push(requete.url());
                });
                for (const mode of ["satellite", "hybride"]) {
                    await page.locator("#vue-monument").selectOption(mode);
                    await page.waitForFunction(() => document.querySelector("#statut-carte-monument").textContent
                        .includes("Hors couverture"));
                    const etat = await page.evaluate(() => window.testMonumentMapState());
                    assert.equal(etat.vue, mode);
                    assert.equal(etat.orthophoto, "visible");
                    assert.equal(etat.fondVectorielVisible, true,
                        `Le fond mondial doit rester lisible à Pise en vue ${mode}.`);
                    assert.ok(etat.labels.includes("Tour de Pise"),
                        `Le repère du monument doit rester visible à Pise en vue ${mode}.`);
                }
                assert.deepEqual(requetesIGN, [], "Aucune tuile IGN ne doit être demandée à Pise, hors emprise.");
                resultats.push("FONDS_IGN_HORS_EMPRISE=PASS carte MapLibre et repère conservés à Pise en satellite/hybride; 0 requête IGN.");
            }
        } catch (erreur) {
            const etat = await page.evaluate(() => ({
                statut: document.querySelector("#statut-carte-monument")?.textContent,
                moteur: window.testMonumentMapState?.()?.moteur,
                centre: window.testMonumentMapState?.()?.centre,
                vue: window.testMonumentMapState?.()?.vue,
            }));
            echecs.push(`Fond IGN hors emprise à Pise : ${erreur.message}; état=${JSON.stringify(etat)}`);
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
