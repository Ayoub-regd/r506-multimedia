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
    page.on("pageerror", erreur => erreurs.push(erreur.message));
    page.on("request", requete => {
        if (requete.url().endsWith("/demo-route.mjs")) modulesDemo.push(requete.url());
    });

    try {
        await contexte.route("https://tile.openstreetmap.org/**", route => route.fulfill({
            status: 200, contentType: "image/svg+xml", body: tuile,
        }));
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
        await page.locator("#guide-utilisation > summary").click();
        assert.equal(await page.locator("#guide-utilisation").evaluate(element => element.open), true,
            "L’aide peut être ouverte à la demande.");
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
        await page.waitForFunction(() => document.querySelector("#choix-vue-carte").hidden
            && !document.querySelector("#note-vues-carte").hidden);
        assert.equal(await page.locator("#vue-carte").isVisible(), false,
            "Le menu des vues indisponibles est retiré quand Leaflet est actif.");
        assert.match(await page.locator("#note-vues-carte").innerText(), /seul le plan 2D est disponible/,
            "Le panneau explique pourquoi les autres vues n’apparaissent pas.");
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
        assert.deepEqual(erreurs, [], "Aucune exception JavaScript ne survient pendant ce parcours.");

        return [
            "Interface mobile standard : simulation disponible, fixture locale chargée seulement en repli, carte Leaflet limitée au plan.",
            "Recherche IGN simulée et nom hostile affiché sans injection HTML.",
            "Réponse OSRM piéton simulée : géométrie, consigne, distance et durée visibles; une seule requête.",
            "Géolocalisation Chromium : arrêt/redémarrage, recentrage et sélection comme départ vérifiés; un seul recalcul après le changement.",
            "Simulation sur la géométrie OSRM, restauration du plan et absence de redémarrage capteur vérifiées.",
        ];
    } finally {
        await contexte.close();
    }
}
