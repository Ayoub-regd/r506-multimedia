import assert from "node:assert/strict";
import { resolve } from "node:path";

export default async function verifierStabilisation(browser, base) {
    const contexte = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
    });
    const page = await contexte.newPage();
    const erreurs = [];
    const reponsesHTTP = [];
    let appelsRoutage = 0;
    let appelsIGN = 0;
    const appelsFondsIGN = [];
    let coordonneesDerniereRoute = 0;
    page.on("pageerror", erreur => erreurs.push(erreur.stack ?? erreur.message));
    page.on("console", message => { if (message.type() === "error") erreurs.push(message.text()); });
    page.on("response", response => {
        if (response.status() >= 400) {
            const url = new URL(response.url());
            reponsesHTTP.push({ status: response.status(), origin: url.origin, path: url.pathname });
        }
    });

    try {
        await contexte.addInitScript(() => {
            let callback = null;
            let id = 0;
            Object.defineProperty(navigator, "geolocation", { configurable: true, value: {
                watchPosition(success) { callback = success; return ++id; },
                clearWatch() { callback = null; },
            } });
            window.testGPSFix = (latitude, longitude, accuracy) => callback?.({
                coords: { latitude, longitude, accuracy }, timestamp: Date.now(),
            });
        });
        await contexte.route("https://data.geopf.fr/geocodage/search**", route => {
            appelsIGN++;
            const query = new URL(route.request().url()).searchParams.get("q") ?? "";
            const point = query.includes("Depart") ? [7.266, 43.700]
                : query.includes("Etape") ? [7.270, 43.697] : [7.274, 43.695];
            const nom = query.includes("Depart") ? "Départ public de test"
                : query.includes("Etape") ? "Étape publique de test" : "Destination publique de test";
            const features = new URL(route.request().url()).searchParams.get("index") === "poi" ? [] : [{
                type: "Feature", properties: { label: nom }, geometry: { type: "Point", coordinates: point },
            }];
            return route.fulfill({ status: 200, json: { features } });
        });
        await contexte.route("https://data.geopf.fr/wmts**", route => {
            appelsFondsIGN.push(new URL(route.request().url()).searchParams.get("LAYER"));
            return route.fulfill({ status: 200, contentType: "image/svg+xml",
                body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>' });
        });
        await contexte.route("https://routing.openstreetmap.de/routed-foot/**", route => {
            appelsRoutage++;
            const url = new URL(route.request().url());
            const texteCoordonnees = url.pathname.split("/route/v1/driving/")[1];
            const demandes = texteCoordonnees.split(";").map(partie => partie.split(",").map(Number));
            coordonneesDerniereRoute = demandes.length;
            const geometrie = [];
            for (let index = 0; index < demandes.length - 1; index++) {
                const [a, b] = [demandes[index], demandes[index + 1]];
                geometrie.push(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
            }
            geometrie.push(demandes.at(-1));
            return route.fulfill({ status: 200, json: {
                code: "Ok",
                waypoints: demandes.map(location => ({ location, distance: 0 })),
                routes: [{ distance: 1200, duration: 840,
                    geometry: { type: "LineString", coordinates: geometrie },
                    legs: demandes.slice(1).map(() => ({ distance: 600, duration: 420, steps: [{
                        mode: "walking", distance: 600, duration: 420, name: "Voie piétonne simulée",
                        maneuver: { type: "depart" },
                    }] })),
                }],
            } });
        });
        const url = new URL(base);
        url.searchParams.set("test", "1");
        url.searchParams.set("carte", "maplibre");
        await page.goto(url.href, { waitUntil: "domcontentloaded" });
        await page.waitForFunction(() => document.querySelector("#carte .maplibregl-canvas"));
        assert.ok(await page.locator("#type-point").count(), "Choix du rôle départ, étape ou destination.");
        assert.ok(await page.locator("#points-itineraire").count(), "Liste visible des points du trajet.");

        await page.locator("#type-point").selectOption("depart");
        await page.locator("#adresse").fill("Depart public test");
        await page.locator("#chercher").click();
        try { await page.locator("#resultats button").first().waitFor({ timeout: 5000 }); }
        catch {
            console.log("[TEST-DEBUG] " + JSON.stringify({ appelsIGN, statut: await page.locator("#statut-recherche").textContent(), erreurs }));
            throw new Error("Le géocodage intercepté n’a pas rendu son résultat de départ.");
        }
        await page.getByRole("button", { name: "Départ public de test" }).click();
        await page.waitForTimeout(1050);
        await page.locator("#type-point").selectOption("destination");
        await page.locator("#adresse").fill("Destination public test");
        await page.locator("#chercher").click();
        await page.getByRole("button", { name: "Destination publique de test" }).click();
        assert.equal(await page.locator("#calculer").isDisabled(), false,
            "Un départ manuel et une destination suffisent sans démarrer le GPS.");
        assert.match(await page.locator("#statut-gps").textContent(), /GPS inactif/);
        await page.locator("#calculer").click();
        await page.waitForFunction(() => document.querySelector("#resume-trajet").textContent.includes("1,2 km"));
        assert.equal(appelsRoutage, 1, "Une seule requête est envoyée pour le premier trajet.");

        await page.waitForTimeout(1050);
        await page.locator("#type-point").selectOption("etape");
        await page.locator("#adresse").fill("Etape publique test");
        await page.locator("#chercher").click();
        await page.getByRole("button", { name: "Étape publique de test" }).click();
        await page.waitForFunction(() => document.querySelectorAll("#etapes-itineraire li").length === 2, null,
            { timeout: 8000 });
        assert.equal(appelsRoutage, 2, "L’insertion de l’étape recalcule une fois le trajet complet.");
        assert.equal(coordonneesDerniereRoute, 3, "Départ, étape et destination sont envoyés dans l’ordre.");
        assert.equal(await page.locator("#points-itineraire li").count(), 3);

        await page.locator("#demarrer").click();
        await page.evaluate(() => window.testGPSFix(43.697, 7.270, 190));
        assert.match(await page.locator("#statut-gps").textContent(), /Précision 190 m/);
        assert.equal(await page.locator("#calculer").isDisabled(), false,
            "Une mesure imprécise suspend le guidage mais ne bloque pas la planification manuelle.");
        assert.match(await page.locator("#indication").textContent(), /position récente et précise/);
        await page.locator("#arreter").click();
        assert.equal((await page.evaluate(() => window.testAppState())).gpsActif, false);

        const avant = await page.evaluate(() => window.testCarteState());
        assert.equal(avant.moteur, "MapLibre");
        assert.equal(avant.route, true);
        assert.equal(avant.routeVisible, true);
        assert.equal(avant.routeDansCadre, true, "Le trajet et ses jalons tiennent dans la carte avant le zoom.");
        assert.equal(avant.routePoints, 5);
        assert.equal(avant.points, 3);
        const hauteurCompacte = await page.locator("#carte").evaluate(element => element.getBoundingClientRect().height);
        const appelsRoutageAvantAgrandissement = appelsRoutage;
        await page.locator("#agrandir-carte").click();
        await page.waitForFunction(() => document.body.classList.contains("carte-agrandie"));
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const etatCarteAgrandie = await page.evaluate(async () => ({
            hauteur: document.querySelector("#carte").getBoundingClientRect().height,
            route: await window.testCarteState(),
            rechercheMasquee: document.querySelector("#recherche").getClientRects().length === 0,
        }));
        assert.ok(etatCarteAgrandie.hauteur >= hauteurCompacte + 40,
            "L’agrandissement MapLibre donne davantage de place à la carte.");
        assert.equal(etatCarteAgrandie.rechercheMasquee, true, "La recherche est masquée en mode carte agrandie.");
        assert.equal(etatCarteAgrandie.route.routeVisible, true, "Le tracé MapLibre reste visible après redimensionnement.");
        assert.equal(appelsRoutage, appelsRoutageAvantAgrandissement,
            "Agrandir la carte ne recalcule pas l’itinéraire.");
        await page.locator("#agrandir-carte").click();
        await page.waitForFunction(() => !document.body.classList.contains("carte-agrandie"));
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const hauteurCompacteRetablie = await page.locator("#carte").evaluate(element => element.getBoundingClientRect().height);
        assert.ok(Math.abs(hauteurCompacteRetablie - hauteurCompacte) <= 4,
            "Le bouton de réduction restaure la taille initiale de la carte MapLibre.");
        await page.locator(".maplibregl-ctrl-zoom-in").click();
        const apresZoom = await page.evaluate(() => window.testCarteState());
        assert.ok(apresZoom.zoom > avant.zoom, "Le zoom change réellement l’échelle.");
        assert.equal(apresZoom.route, true, "La géométrie complète reste présente après zoom.");
        assert.equal(apresZoom.routePoints, 5);

        for (const vue of ["plan", "satellite", "hybride", "relief", "3d"]) {
            await page.locator("#vue-carte").selectOption(vue);
            await page.waitForTimeout(350);
            const etat = await page.evaluate(() => window.testCarteState());
            assert.equal(etat.vue, vue);
            assert.equal(etat.route, true, `Itinéraire perdu dans la vue ${vue}.`);
            assert.equal(etat.routeVisible, true, `Couche du trajet masquée dans la vue ${vue}.`);
            assert.equal(etat.points, 3, `Les points intermédiaires sont perdus dans la vue ${vue}.`);
            if (vue === "satellite" || vue === "hybride") {
                assert.equal(etat.orthophoto, "visible");
                assert.equal(etat.fondVectorielVisible, true,
                    `Le fond vectoriel mondial doit rester visible sous l’IGN dans la vue ${vue}.`);
            }
            if (vue === "relief") assert.equal(etat.relief, "visible", "La couche officielle de relief IGN doit apparaître.");
            if (vue === "3d") assert.ok(etat.pitch >= 50, "La caméra doit être inclinée en vue 3D.");
            assert.equal(appelsRoutage, 2, "Changer le fond ne déclenche pas de requête OSRM.");
        }
        await page.locator("#carte").screenshot({
            path: resolve(import.meta.dirname, "../logs/raw/route-etape-vue3d-mobile.png"),
        });

        await page.locator("#demo").click();
        await page.waitForFunction(() => window.testAppState().simulation);
        const demo = await page.evaluate(() => window.testAppState());
        assert.equal(demo.simulation, true);
        assert.equal(demo.points, 3);
        assert.equal(demo.routeFictive, false, "La simulation réutilise la route OSRM calculée.");
        assert.equal(demo.routeDistance, 1200);
        assert.match(await page.locator("#statut-trajet").textContent(), /Simulation de l’itinéraire piéton calculé/);
        assert.match(await page.locator("#resume-trajet").textContent(), /1,2 km/);
        assert.match(await page.locator("#demo-attribution").textContent(), /Géométrie et consignes de l’itinéraire calculé/);
        const geometrieDemo = await page.evaluate(() => window.testCarteState());
        assert.equal(geometrieDemo.routePoints, 5,
            "La simulation affiche les sommets de la géométrie retournée par la requête OSRM.");
        assert.equal(appelsRoutage, 2, "La simulation ne déclenche aucune requête de routage.");
        assert.equal(await page.locator("#vue-carte").isEnabled(), true,
            "Les fonds restent sélectionnables pendant la simulation.");
        await page.locator("#vue-carte").selectOption("plan");
        await page.waitForTimeout(900);
        const etatDemoPlan = await page.evaluate(() => window.testCarteState());
        assert.equal(etatDemoPlan.routeDansCadre, true,
            "La géométrie complète tient dans la carte mobile hors zoom rapproché.");
        await page.locator("#carte").screenshot({
            path: resolve(import.meta.dirname, "../logs/raw/route-simulation-plan-mobile.png"),
        });
        for (const vue of ["plan", "satellite", "hybride", "relief", "3d"]) {
            await page.locator("#vue-carte").selectOption(vue);
            await page.waitForTimeout(300);
            const etat = await page.evaluate(() => window.testCarteState());
            assert.equal(etat.vue, vue);
            assert.equal(etat.route, true);
            assert.equal(etat.routeVisible, true);
            assert.equal(etat.routePoints, 5);
            assert.equal(etat.points, 3);
            assert.equal(etat.position, true, "Le curseur simulé reste affiché dans chaque fond.");
            assert.equal(etat.precision, true, "Le cercle de précision simulé reste affiché.");
            assert.equal(appelsRoutage, 2, "La simulation ne déclenche aucune requête de routage.");
        }
        assert.ok(appelsFondsIGN.includes("ELEVATION.SLOPES"), "La vue relief demande la couche WMTS IGN prévue.");
        await page.locator("#carte").screenshot({
            path: resolve(import.meta.dirname, "../logs/raw/route-simulation-mobile.png"),
        });
        await page.locator("#vitesse-demo").selectOption("10");
        await page.waitForFunction(() => window.testAppState().progression > 0);
        const progressionDemo = await page.evaluate(() => window.testAppState());
        assert.deepEqual(erreurs, [], "La progression simulée ne produit aucune erreur JavaScript.");
        assert.ok(progressionDemo.progression > 0, "Le curseur de simulation avance sur la géométrie locale.");
        await page.locator("#pause-demo").click();
        assert.equal((await page.evaluate(() => window.testAppState())).renduDemoActif, false);
        await page.locator("#pause-demo").click();
        assert.equal((await page.evaluate(() => window.testAppState())).renduDemoActif, true);
        await page.locator("#rejouer").click();
        assert.equal((await page.evaluate(() => window.testAppState())).progression, 0);
        await page.locator("#demo").click();
        const restaure = await page.evaluate(() => window.testAppState());
        assert.equal(restaure.simulation, false);
        assert.equal(restaure.points, 3);
        assert.equal(restaure.itineraireActif, true, "Le trajet préparé avant la simulation est restauré.");
        assert.equal(appelsRoutage, 2, "La restauration ne lance pas un nouveau calcul réseau.");

        const pageSansTrajet = await contexte.newPage();
        pageSansTrajet.on("pageerror", erreur => erreurs.push(erreur.stack ?? erreur.message));
        const destinationImportee = new URL(base);
        destinationImportee.searchParams.set("test", "1");
        destinationImportee.searchParams.set("destination", "Tour Eiffel");
        destinationImportee.searchParams.set("lat", "48.858264");
        destinationImportee.searchParams.set("lng", "2.29424");
        await pageSansTrajet.goto(destinationImportee.href, { waitUntil: "domcontentloaded" });
        await pageSansTrajet.waitForFunction(() => typeof window.testCarteState === "function");
        await pageSansTrajet.waitForTimeout(300);
        const vueInitiale = await pageSansTrajet.evaluate(() => window.testCarteState());
        assert.ok(Math.abs(vueInitiale.centre.lat - 48.858264) < 0.01,
            "Le lien monument centre la carte sur la destination importée.");
        await pageSansTrajet.locator("#demo").click();
        await pageSansTrajet.waitForFunction(() => document.querySelector("#statut-demo").textContent.includes("ne représente pas votre destination"));
        await pageSansTrajet.locator("#demo").click();
        await pageSansTrajet.waitForTimeout(350);
        const vueRestauree = await pageSansTrajet.evaluate(() => window.testCarteState());
        assert.ok(Math.abs(vueRestauree.centre.lat - vueInitiale.centre.lat) < 0.01
            && Math.abs(vueRestauree.centre.lng - vueInitiale.centre.lng) < 0.01,
        "La sortie de la simulation locale sans itinéraire restaure le cadrage initial du monument.");
        await pageSansTrajet.close();
        assert.deepEqual(erreurs, [], "La simulation avec destination importée ne produit aucune erreur JavaScript.");
        await page.screenshot({ path: resolve(import.meta.dirname, "../logs/raw/route-intermediaire-mobile.png") });
        if (reponsesHTTP.length) console.log("[TEST-HTTP] " + JSON.stringify(reponsesHTTP));
        assert.deepEqual(erreurs, [], "Aucune erreur JavaScript non gérée.");
        return ["MapLibre réel : départ manuel sans GPS, étape intermédiaire, destination et itinéraire recalculé en trois points.",
            "Le tracé reste visible dans les cinq vues Plan, Satellite, Hybride, Relief et 3D; changer de fond ne relance pas OSRM.",
            "La simulation réutilise la géométrie OSRM; le fond vectoriel MapLibre est testé et les tuiles WMTS IGN sont simulées.",
            "La simulation de secours restaure le cadrage d’une destination importée sans itinéraire."];
    } finally {
        await contexte.close();
    }
}
