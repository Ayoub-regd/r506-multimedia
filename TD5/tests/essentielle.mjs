import assert from "node:assert/strict";
import { resolve } from "node:path";

const tuile = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#eaf3f1"/></svg>';

export default async function verifierEssentiel(browser, base) {
    const contexte = await browser.newContext({
        viewport: { width: 390, height: 844 },
        permissions: ["geolocation"],
        geolocation: { latitude: 43.700, longitude: 7.266 },
    });
    const page = await contexte.newPage();
    const erreurs = [];
    const modulesDemo = [];
    let appelsRecherche = 0;
    let appelsRoute = 0;
    let coordonneesOSRM = "";
    const appelsFondsIGN = [];
    page.on("pageerror", erreur => erreurs.push(erreur.message));
    page.on("request", requete => {
        if (requete.url().endsWith("/demo-route.mjs")) modulesDemo.push(requete.url());
    });

    try {
        await contexte.route("https://tile.openstreetmap.org/**", route => route.fulfill({
            status: 200, contentType: "image/svg+xml", body: tuile,
        }));
        await contexte.route("https://data.geopf.fr/wmts**", route => {
            appelsFondsIGN.push(new URL(route.request().url()).searchParams.get("LAYER"));
            return route.fulfill({ status: 200, contentType: "image/svg+xml", body: tuile });
        });
        await contexte.route("https://data.geopf.fr/geocodage/search**", route => {
            appelsRecherche++;
            const requete = new URL(route.request().url()).searchParams.get("q") ?? "";
            const depart = requete.toLowerCase().includes("départ");
            const label = depart ? "Départ de test"
                : '<img src=x onerror=window.__xss=1> Destination de test';
            const coordinates = depart ? [7.266, 43.700] : [7.270, 43.697];
            return route.fulfill({ status: 200, json: { features: [{
                type: "Feature",
                properties: { label },
                geometry: { type: "Point", coordinates },
            }] } });
        });
        await contexte.route("https://routing.openstreetmap.de/routed-foot/**", route => {
            appelsRoute++;
            const url = new URL(route.request().url());
            coordonneesOSRM = url.pathname.split("/route/v1/driving/")[1] ?? "";
            const geometry = [[7.266, 43.700], [7.268, 43.699], [7.270, 43.697]];
            return route.fulfill({ status: 200, json: {
                code: "Ok",
                waypoints: [{ location: geometry[0], distance: 0 }, { location: geometry[2], distance: 0 }],
                routes: [{
                    distance: 900,
                    duration: 720,
                    geometry: { type: "LineString", coordinates: geometry },
                    legs: [{ distance: 900, duration: 720, steps: [{
                        mode: "walking", distance: 900, duration: 720, name: "Rue de test",
                        maneuver: { type: "arrive" },
                    }] }],
                }],
            } });
        });

        const urlStandard = new URL(base);
        urlStandard.searchParams.delete("test");
        await page.goto(urlStandard.href, { waitUntil: "domcontentloaded" });
        await page.locator(".leaflet-container").waitFor({ timeout: 10000 });
        assert.equal(await page.locator("#guide-utilisation").evaluate(element => element.open), false,
            "Le guide reste replié afin de préserver l’espace de la carte.");
        await page.locator("#guide-utilisation > summary").click();
        assert.equal(await page.locator("#guide-utilisation").evaluate(element => element.open), true,
            "Le guide peut être ouvert à la demande.");
        const guide = await page.locator("#guide-contenu").innerText();
        assert(["Le point bleu montre votre position, pas un trajet", "Utiliser ma position comme départ", "Départ manuel",
            "Calculer l’itinéraire", "GPS refusé ?", "Agrandir", "Microphone et autres options"]
            .every(texte => guide.includes(texte)), "Le guide explique le parcours et les causes de confusion usuelles.");
        await page.locator("#guide-utilisation > summary").click();
        assert.equal(await page.locator("#points-panel").evaluate(element => element.open), false,
            "Les points du trajet sont repliés à l’ouverture.");
        assert.equal(await page.locator("#consignes-trajet").evaluate(element => element.open), false,
            "Les étapes détaillées sont repliées à l’ouverture.");
        await page.locator("#options-avancees > summary").click();
        assert.equal(await page.locator("#demo").isDisabled(), false,
            "La simulation est disponible dans l’interface standard.");
        assert.match(await page.locator("#statut-demo").innerText(), /exemple local/);
        assert.equal(await page.locator("#etapes-itineraire").count(), 1,
            "La liste des consignes est présente avant le calcul et reste masquée.");
        assert.equal(await page.locator("#etapes-itineraire").isHidden(), true);
        assert.deepEqual(modulesDemo, [], "La fixture de démonstration n’est pas téléchargée au démarrage.");
        await page.waitForFunction(() => !document.querySelector("#choix-vue-carte").hidden
            && !document.querySelector("#note-vues-carte").hidden);
        assert.equal(await page.locator("#vue-carte").isVisible(), true,
            "Le choix du fond de carte reste près de la carte en mode mobile.");
        assert.equal(await page.locator('#vue-carte option[value="satellite"]').isDisabled(), false,
            "Le satellite IGN est disponible avec Leaflet sur téléphone.");
        assert.equal(await page.locator('#vue-carte option[value="relief"]').isDisabled(), false,
            "Le relief IGN est disponible avec Leaflet sur téléphone.");
        assert.equal(await page.locator('#vue-carte option[value="hybride"]').count(), 0,
            "Les choix non pris en charge sont retirés du menu Leaflet.");
        assert.match(await page.locator("#note-vues-carte").innerText(), /Satellite et relief IGN/,
            "Le panneau décrit les couches IGN et leur couverture.");
        const geometrieMobile = await page.evaluate(() => {
            const boite = selecteur => {
                const r = document.querySelector(selecteur).getBoundingClientRect();
                return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width };
            };
            return { carte: boite("#carte"), toolbar: boite(".carte-toolbar"), saisie: boite("#adresse"),
                voix: boite("#voix"), rechercher: boite("#chercher") };
        });
        assert.ok(geometrieMobile.toolbar.x >= geometrieMobile.carte.x
            && geometrieMobile.toolbar.right <= geometrieMobile.carte.right + 1
            && geometrieMobile.toolbar.y >= geometrieMobile.carte.y
            && geometrieMobile.toolbar.bottom < geometrieMobile.carte.y + 110,
        "Le sélecteur reste superposé en haut de la carte sans occuper un panneau éloigné sur mobile.");
        assert.ok(Math.abs(geometrieMobile.saisie.y - geometrieMobile.voix.y) < 1
            && geometrieMobile.voix.x > geometrieMobile.saisie.x
            && geometrieMobile.rechercher.x > geometrieMobile.voix.x,
        "Le bouton micro est placé entre le champ de recherche et le bouton Rechercher.");
        await page.locator("#demo").click();
        await page.waitForFunction(() => document.querySelector("#mode").textContent === "Simulation");
        assert.match(await page.locator("#demo-attribution").innerText(), /Fixture hors ligne/,
            "Sans itinéraire, la simulation identifie la fixture locale comme exemple.");
        assert.match(await page.locator("#resume-trajet").innerText(), /1,7 km/,
            "La simulation de repli affiche le parcours local enregistré.");
        assert.match(await page.locator("#statut-demo").innerText(), /Cette simulation ne représente pas votre destination/);
        assert.equal(modulesDemo.length, 1, "La route locale est chargée seulement lorsqu’elle est nécessaire.");
        await page.locator("#demo").click();
        await page.waitForFunction(() => document.querySelector("#mode").textContent === "Mode réel");
        assert.equal(await page.locator("#resume-trajet").isVisible(), false,
            "Quitter la simulation de repli restaure le plan vide.");

        const urlTest = new URL(base);
        urlTest.searchParams.set("test", "1");
        await page.goto(urlTest.href, { waitUntil: "domcontentloaded" });
        await page.locator(".leaflet-container").waitFor({ timeout: 10000 });
        await page.locator("#type-point").selectOption("depart");
        await page.locator("#adresse").fill("Départ de test");
        await page.locator("#chercher").click();
        await page.locator("#resultats button").first().waitFor({ timeout: 5000 });
        await page.locator("#resultats button").first().click();

        await page.waitForTimeout(1100);
        await page.locator("#type-point").selectOption("destination");
        await page.locator("#adresse").fill("destination xss test");
        await page.locator("#chercher").click();
        await page.locator("#resultats button").first().waitFor({ timeout: 5000 });
        assert.equal(await page.locator("#resultats img").count(), 0,
            "Le nom hostile est affiché comme texte, sans créer d’élément HTML.");
        await page.locator("#resultats button").first().click();
        assert.equal(await page.evaluate(() => window.__xss === 1), false);
        assert.equal(await page.locator("#calculer").isDisabled(), false);
        await page.locator("#calculer").click();
        await page.waitForFunction(() => document.querySelector("#resume-trajet").textContent.includes("900 m"));
        assert.match(await page.locator("#resume-trajet").innerText(), /900 m · Durée estimée 12 min/);
        assert.equal(await page.locator("#etapes-itineraire li").count(), 1);
        assert.equal(await page.locator("#points-panel").evaluate(element => element.open), false);
        assert.equal(await page.locator("#consignes-trajet").evaluate(element => element.open), false,
            "Le calcul ne déplie pas les détails et ne masque pas les commandes.");
        await page.locator("#consignes-trajet > summary").click();
        assert.match(await page.locator("#etapes-itineraire").innerText(), /Arrivée à destination.*Rue de test.*900 m.*12 min/s);
        assert.ok(await page.locator(".leaflet-overlay-pane svg path").count() >= 3,
            "La géométrie complète est dessinée sur le plan.");
        assert.equal(appelsRecherche, 4, "Deux requêtes IGN (adresse et POI) sont exécutées pour chacune des deux saisies.");
        assert.equal(appelsRoute, 1);
        assert.match(coordonneesOSRM, /7\.266000,43\.700000;7\.270000,43\.697000/);

        const requeteSatellite = page.waitForRequest(request => new URL(request.url()).searchParams.get("LAYER")
            === "ORTHOIMAGERY.ORTHOPHOTOS", { timeout: 5000 });
        await page.locator("#vue-carte").selectOption("satellite");
        await requeteSatellite;
        const routeSatellite = await page.evaluate(() => window.testCarteState());
        assert.equal(routeSatellite.route, true, "Le tracé reste présent en vue satellite.");
        assert.equal(routeSatellite.routePoints, 3, "La géométrie complète reste chargée en vue satellite.");

        const requeteRelief = page.waitForRequest(request => new URL(request.url()).searchParams.get("LAYER")
            === "ELEVATION.SLOPES", { timeout: 5000 });
        await page.locator("#vue-carte").selectOption("relief");
        await requeteRelief;
        const routeRelief = await page.evaluate(() => window.testCarteState());
        assert.equal(routeRelief.route, true, "Le tracé reste présent en vue relief.");
        assert.equal(routeRelief.routePoints, 3, "La géométrie complète reste chargée en vue relief.");
        assert.equal(appelsRoute, 1, "Le changement de fond ne recalcule pas l’itinéraire.");
        await page.locator("#vue-carte").selectOption("plan");

        await page.locator("#demarrer").click();
        await page.waitForFunction(() => document.querySelector("#statut-gps").textContent.includes("GPS actif"),
            null, { timeout: 5000 });
        assert.equal(await page.locator("#arreter").isDisabled(), false);
        await page.locator("#arreter").click();
        assert.equal(await page.locator("#arreter").isDisabled(), true);
        await contexte.setGeolocation({ latitude: 43.7001, longitude: 7.2661 });
        await page.locator("#demarrer").click();
        await page.waitForFunction(() => document.querySelector("#statut-gps").textContent.includes("GPS actif"),
            null, { timeout: 5000 });
        await page.locator("#demo").click();
        await page.waitForFunction(() => document.querySelector("#mode").textContent === "Simulation");
        const simulation = await page.evaluate(() => window.testAppState());
        assert.equal(simulation.routeFictive, false, "La simulation réutilise la route OSRM calculée.");
        assert.equal(simulation.routeDistance, 900);
        assert.equal(simulation.routePoints, 3);
        assert.equal(simulation.gpsActif, false, "Le suivi GPS est libéré à l’entrée en simulation.");
        assert.equal(appelsRoute, 1, "La simulation ne déclenche aucun nouveau routage.");
        await page.evaluate(() => window.testDemoProgressTo(30));
        assert.ok((await page.evaluate(() => window.testAppState())).progression >= 30,
            "La position simulée progresse sur la géométrie du trajet.");
        await page.screenshot({ path: resolve(import.meta.dirname, "../logs/raw/route-simulation-essential-mobile.png"), fullPage: true });
        await page.locator("#pause-demo").click();
        await page.locator("#demo").click();
        await page.waitForFunction(() => document.querySelector("#mode").textContent === "Mode réel");
        assert.match(await page.locator("#resume-trajet").innerText(), /900 m/,
            "Le plan et la route préexistants sont restaurés après la simulation.");
        assert.equal((await page.evaluate(() => window.testAppState())).gpsActif, false,
            "Le GPS ne redémarre pas automatiquement à la sortie.");
        assert.match(await page.locator("#statut-planification").textContent(), /redémarrez-les manuellement/);
        await contexte.setGeolocation({ latitude: 43.7002, longitude: 7.2662 });
        await page.locator("#demarrer").click();
        await page.waitForFunction(() => document.querySelector("#statut-gps").textContent.includes("GPS actif"),
            null, { timeout: 5000 });
        assert.equal(await page.locator("#recentrer").isDisabled(), false,
            "Une mesure GPS rend le recentrage disponible.");
        assert.equal(await page.locator("#depart-gps").isDisabled(), false,
            "Une mesure GPS rend le départ GPS disponible.");
        await page.locator("#options-gps > summary").click();
        await page.locator("#recentrer").click();
        await page.waitForFunction(async () => Math.abs((await window.testCarteState()).centre.lat - 43.7001) < 0.01);
        await page.locator("#points-panel > summary").click();
        await page.locator("#depart-gps").click();
        assert.match(await page.locator("#points-itineraire").innerText(), /Position GPS actuelle/,
            "Le clic sur le départ GPS met à jour le trajet affiché.");
        await page.waitForTimeout(1200);
        assert.equal(appelsRoute, 2, "Le changement de départ recalcule une fois le trajet, sans requêtes GPS répétées.");
        await page.locator("#arreter").click();

        const pageGPSRefusee = await contexte.newPage();
        pageGPSRefusee.on("pageerror", erreur => erreurs.push(erreur.message));
        await pageGPSRefusee.addInitScript(() => {
            let refuser;
            Object.defineProperty(navigator, "geolocation", { configurable: true, value: {
                watchPosition(success, error) { refuser = error; return 1; },
                clearWatch() { refuser = null; },
            } });
            window.testRefuserGPS = () => refuser?.({ code: 1 });
        });
        await pageGPSRefusee.goto(urlStandard.href, { waitUntil: "domcontentloaded" });
        await pageGPSRefusee.locator(".leaflet-container").waitFor({ timeout: 10000 });
        await pageGPSRefusee.locator("#demarrer").click();
        await pageGPSRefusee.evaluate(() => window.testRefuserGPS());
        await pageGPSRefusee.waitForFunction(() => document.querySelector("#statut-gps").textContent.includes("réglages de ce site"));
        assert.match(await pageGPSRefusee.locator("#statut-gps").textContent(), /localisation du téléphone.*Ma position/);
        await pageGPSRefusee.close();
        assert.deepEqual(erreurs, [], "Aucune exception JavaScript ne survient pendant ce parcours.");

        return [
            "Interface mobile standard : recherche vocale dans la barre, fonds OSM/IGN près de la carte, simulation locale à la demande.",
            "Guide pas à pas : départ GPS explicitement ajouté au trajet, méthode de départ manuel et permissions expliquées.",
            "Recherche IGN simulée et nom hostile affiché sans injection HTML.",
            "Réponse OSRM piéton simulée : géométrie, consigne, distance et durée visibles; une seule requête.",
            "Géolocalisation Chromium : arrêt/redémarrage, recentrage et sélection comme départ vérifiés; un seul recalcul après le changement.",
            "Simulation sur la géométrie OSRM, restauration du plan et absence de redémarrage capteur vérifiées.",
        ];
    } finally {
        await contexte.close();
    }
}
