export default async function verifier(browser, base = "http://127.0.0.1:8765/") {
    const assert = (condition, message) => { if (!condition) throw new Error(message); };
    const resultats = [];
    const erreurs = [];
    const contexte = await browser.newContext({
        viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
        geolocation: { latitude: 43.6973, longitude: 7.2706, accuracy: 10 },
        permissions: ["geolocation"],
    });
    const page = await contexte.newPage();
    page.on("pageerror", erreur => erreurs.push(erreur.message));
    async function lire(id, fragment, timeout = 5000) {
        try {
            await page.waitForFunction(
                ([id, fragment]) => document.getElementById(id).textContent.includes(fragment),
                [id, fragment], { timeout },
            );
        } catch {
            throw new Error(id + " : attendu « " + fragment + " », obtenu « "
                + await page.locator("#" + id).textContent() + " ».");
        }
    }
    const cliquer = id => page.locator("#" + id).click();
    const ign = "https://data.geopf.fr/geocodage/search**";
    const foot = "https://routing.openstreetmap.de/routed-foot/**";
    const routeFictive = {
        code: "Ok",
        routes: [{
            geometry: { type: "LineString", coordinates: [[7.2706, 43.6973], [7.27125, 43.69755], [7.27175, 43.69704]] },
            distance: 134, duration: 105, legs: [{ steps: [{ mode: "walking" }] }],
        }],
    };
    const tuile = route => route.fulfill({
        contentType: "image/svg+xml",
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>',
    });
    let appels = 0;
    let urlTrajet;
    let repondreRoute = route => route.fulfill({ json: routeFictive });
    const apresLimite = () => new Promise(resolve => setTimeout(resolve, 1100));
    try {
        await contexte.route("https://tile.openstreetmap.org/**", tuile);
        await contexte.addInitScript(() => {
            DeviceOrientationEvent.requestPermission = async () => "granted";
            Object.defineProperty(navigator.clipboard, "writeText", {
                value: async texte => { window.testCopie = texte; },
            });
        });
        await contexte.route(ign, route => route.fulfill({ json: { features: [
            { geometry: { type: "Point", coordinates: [7.27175, 43.69704] }, properties: { label: "Lieu public A" } },
            { geometry: { type: "Point", coordinates: [7.27235, 43.69668] }, properties: { label: "Lieu public B" } },
        ] } }));
        await contexte.route(foot, route => {
            appels++;
            urlTrajet = route.request().url();
            return repondreRoute(route);
        });
        await page.goto(base, { waitUntil: "domcontentloaded" });
        await page.locator(".leaflet-container").waitFor({ timeout: 8000 });
        const carte = page.locator("#carte");
        const guide = page.locator("#guide-utilisation");
        assert(await guide.evaluate(element => element.open), "Le guide doit être visible au premier chargement.");
        const texteGuide = await guide.innerText();
        assert(["Démarrer le GPS", "Recentrer", "Recalculer", "boussole", "simulation", "Diagnostic"]
            .every(texte => texteGuide.includes(texte)), "Le guide doit expliquer les boutons principaux.");
        await guide.locator("summary").click();
        assert(!(await guide.evaluate(element => element.open)), "Le guide peut être replié.");
        await guide.locator("summary").click();
        assert(await guide.evaluate(element => element.open), "Le guide peut être rouvert.");
        for (const largeur of [320, 360, 390, 430, 730, 731, 768, 1280]) {
            await page.setViewportSize({ width: largeur, height: 844 });
            const dimensions = await page.evaluate(() => ({ page: document.documentElement.scrollWidth, viewport: innerWidth }));
            assert(dimensions.page <= dimensions.viewport, `Débordement pour une fenêtre de ${largeur} px.`);
        }
        await page.setViewportSize({ width: 390, height: 844 });
        await carte.tap({ position: { x: 90, y: 145 } });
        await carte.tap({ position: { x: 158, y: 195 } });
        assert(await carte.locator(".leaflet-marker-icon").count() === 1, "Marqueur de destination unique.");
        await lire("indication", "Une position récente");
        await cliquer("demarrer");
        await lire("statut-gps", "10 m");
        await lire("indication", "à vol d’oiseau");
        await cliquer("arreter");
        await lire("statut-gps", "GPS arrêté");
        await cliquer("demarrer");
        await lire("statut-gps", "GPS actif");
        await cliquer("orientation");
        await lire("statut-orientation", "En attente");
        await page.waitForTimeout(100);
        await page.evaluate(() => window.dispatchEvent(new DeviceOrientationEvent("deviceorientationabsolute", {
            alpha: 270, beta: 90, gamma: 0, absolute: true,
        })));
        await lire("direction", "téléphone 90°");
        await cliquer("orientation");
        await lire("direction", "cap du téléphone indisponible");
        resultats.push("Guide visible et repliable, mise en page responsive, sélection sur carte, GPS simulé, arrêt et redémarrage.");

        await page.locator("#adresse").fill("adresse publique de test");
        await cliquer("chercher");
        await lire("statut-recherche", "Choisissez une destination");
        assert(await page.locator("#resultats button").count() === 2, "Les deux résultats IGN sont affichés.");
        await page.getByRole("button", { name: "Lieu public A" }).click();
        await cliquer("calculer");
        await lire("statut-trajet", "OSRM/FOSSGIS");
        await lire("resume-trajet", "134 m · Durée estimée 2 min");
        assert(urlTrajet.includes("7.270600,43.697300;7.271750,43.697040"), "Les coordonnées OSRM sont en longitude,latitude.");
        assert(urlTrajet.includes("overview=full&steps=true&geometries=geojson"), "Paramètres OSRM attendus.");
        await lire("indication", " m environ le long du tracé");
        await contexte.setGeolocation({ latitude: 43.69755, longitude: 7.27125, accuracy: 11 });
        await lire("statut-gps", "11 m");
        assert(appels === 1, "Le GPS ne doit pas déclencher de nouveau calcul.");
        await contexte.setGeolocation({ latitude: 43.69704, longitude: 7.27175, accuracy: 15 });
        await lire("indication", "Arrivée probable");
        await contexte.setGeolocation({ latitude: 43.6973, longitude: 7.2706, accuracy: 10 });
        await lire("statut-gps", "10 m");
        await apresLimite();
        repondreRoute = route => route.fulfill({ status: 400, json: { code: "NoRoute" } });
        await cliquer("calculer");
        await lire("statut-trajet", "Aucun itinéraire piéton trouvé. Itinéraire précédent conservé.");
        assert(await page.locator("#resume-trajet").isVisible(), "Distance et durée précédentes conservées.");
        await apresLimite();
        repondreRoute = route => route.fulfill({ status: 429, json: { message: "Too many requests" } });
        await cliquer("calculer");
        await lire("statut-trajet", "Service limité. Réessayez plus tard. Itinéraire précédent conservé.");
        await apresLimite();
        repondreRoute = route => route.fulfill({ contentType: "application/json", body: "{" });
        await cliquer("calculer");
        await lire("statut-trajet", "Réponse JSON invalide. Itinéraire précédent conservé.");
        resultats.push("Résultats IGN, itinéraire piéton simulé, progression, arrivée, recalcul et erreurs NoRoute, HTTP 429 et JSON.");

        await apresLimite();
        let debloquer;
        repondreRoute = async route => {
            await new Promise(resolve => { debloquer = resolve; });
            await route.fulfill({ json: routeFictive }).catch(() => {});
        };
        await cliquer("calculer");
        await lire("statut-trajet", "Calcul");
        await carte.tap({ position: { x: 138, y: 162 } });
        await lire("statut-trajet", "Destination choisie");
        debloquer?.();
        assert(await page.locator("#resume-trajet").isHidden(), "L’ancien trajet est supprimé au changement de destination.");
        await apresLimite();
        repondreRoute = route => route.abort("internetdisconnected");
        await cliquer("calculer");
        await lire("statut-trajet", "Service inaccessible");
        await contexte.unroute(ign);
        await contexte.route(ign, route => route.fulfill({ contentType: "application/json", body: "{" }));
        await page.locator("#adresse").fill("autre lieu");
        await cliquer("chercher");
        await lire("statut-recherche", "JSON invalide");
        await contexte.setOffline(true);
        await page.locator("#connexion").waitFor({ state: "visible" });
        await contexte.setOffline(false);
        await page.locator("#connexion").waitFor({ state: "hidden" });
        resultats.push("Annulation d’une réponse obsolète, panne réseau, hors connexion et JSON invalide.");

        await cliquer("demo");
        await lire("mode", "Simulation");
        await lire("statut-trajet", "Tracé fictif");
        const avant = await page.locator("#indication").textContent();
        await page.waitForFunction(avant => document.querySelector("#indication").textContent !== avant, avant);
        await page.locator("#cap-demo").fill("359");
        await lire("direction", "téléphone 359°");
        await cliquer("pause-demo");
        await cliquer("rejouer");
        await lire("indication", "Arrivée probable", 15000);
        await cliquer("demo");
        await lire("mode", "Mode réel");
        assert(await page.locator("#resume-trajet").isHidden(), "Le tracé fictif doit disparaître.");
        await page.locator("#diagnostic summary").click();
        await lire("journal", "[NAVIGATION]");
        const logs = await page.locator("#journal").textContent();
        assert(!/7\.27|43\.69|adresse publique|Lieu public A|https?:/.test(logs), "Journaux sans URL, adresse ni coordonnées.");
        await cliquer("copier");
        await lire("copie", "Logs copiés");
        const copie = await page.evaluate(() => window.testCopie);
        assert(copie.includes("[INIT]") && !/7\.27|43\.69|adresse publique|Lieu public A|https?:/.test(copie),
            "La copie de l’historique doit aussi être expurgée.");
        await cliquer("activer-logs");
        assert((await page.locator("#journal").textContent()) === "", "La désactivation vide les logs.");
        resultats.push("Démonstration, cap simulé, pause, rejouer, arrivée, sortie, diagnostics expurgés.");
    } finally {
        await contexte.close();
    }

    const capteurs = await browser.newContext();
    try {
        await capteurs.route("https://tile.openstreetmap.org/**", tuile);
        await capteurs.addInitScript(() => {
            let modeCamera = "refuse";
            let repondreCamera;
            let exceptionGPS = false;
            window.testCamera = (mode) => { modeCamera = mode; };
            window.testGPSException = valeur => { exceptionGPS = valeur; };
            window.testLibererCamera = () => repondreCamera();
            DeviceOrientationEvent.requestPermission = async () => "denied";
            let id = 0;
            let envoi;
            Object.defineProperty(navigator, "geolocation", { value: {
                watchPosition(succes, erreur) {
                    if (exceptionGPS) throw new DOMException("Test", "SecurityError");
                    const courant = ++id;
                    if (courant === 1) setTimeout(() => erreur({ code: 1 }), 0);
                    envoi = succes;
                    return courant;
                },
                clearWatch() { envoi = null; },
            } });
            window.testGPS = (accuracy, age = 0) => envoi({
                coords: { latitude: 43.6973, longitude: 7.2706, accuracy },
                timestamp: Date.now() - age,
            });
            navigator.mediaDevices.getUserMedia = async () => {
                if (modeCamera === "refuse") throw new DOMException("Test", "NotAllowedError");
                if (modeCamera === "attente") await new Promise(resolve => { repondreCamera = resolve; });
                const source = document.createElement("canvas");
                const rendu = source.getContext("2d");
                rendu.fillRect(0, 0, 32, 32);
                const flux = source.captureStream(10);
                window.testPiste = flux.getVideoTracks()[0];
                return flux;
            };
        });
        const reelle = await capteurs.newPage();
        reelle.on("pageerror", erreur => erreurs.push(erreur.message));
        const verifierTexte = (id, fragment) => reelle.waitForFunction(([id, fragment]) =>
            document.getElementById(id).textContent.includes(fragment), [id, fragment], { timeout: 15000 });
        await reelle.goto(base, { waitUntil: "domcontentloaded" });
        await reelle.evaluate(() => window.testGPSException(true));
        await reelle.locator("#demarrer").click();
        await verifierTexte("statut-gps", "Géolocalisation refusée");
        await reelle.evaluate(() => window.testGPSException(false));
        await reelle.locator("#demarrer").click();
        await verifierTexte("statut-gps", "refusée");
        await reelle.locator("#demarrer").click();
        await reelle.evaluate(() => window.testGPS(120));
        await verifierTexte("statut-gps", "Mesure imprécise");
        await reelle.evaluate(() => window.testGPS(9, 60000));
        await verifierTexte("statut-gps", "Mesure ancienne");
        await reelle.locator("#ouvrir-ar").click();
        await verifierTexte("statut-orientation", "refusée");
        await verifierTexte("etat-ar", "Accès à la caméra refusé");
        await verifierTexte("etat-ar", "Flèche 3D active");
        await reelle.locator("#fermer-ar").click();
        await reelle.evaluate(() => window.testCamera("attente"));
        await reelle.locator("#ouvrir-ar").click();
        await reelle.locator("#fermer-ar").click();
        await reelle.evaluate(() => window.testLibererCamera());
        await reelle.waitForFunction(() => window.testPiste?.readyState === "ended");
        await reelle.evaluate(() => window.testCamera("active"));
        await reelle.locator("#ouvrir-ar").click();
        await verifierTexte("etat-ar", "Caméra active");
        await reelle.keyboard.press("Escape");
        await reelle.waitForFunction(() => window.testPiste?.readyState === "ended" && !document.querySelector("video").srcObject);
        await reelle.locator("#diagnostic summary").click();
        await verifierTexte("etat-diagnostic", "Inactive · dernier état : Caméra active");
        await reelle.locator("#demo").click();
        await reelle.locator("#ouvrir-ar").click();
        await verifierTexte("etat-ar", "Simulation sans caméra · Flèche 3D active");
        assert(await reelle.evaluate(() => {
            const scene = window.BABYLON.EngineStore.LastCreatedScene;
            return scene?.getMeshByName("pointe")?.isEnabled() === true;
        }), "La flèche Babylon est activée en simulation.");
        await reelle.locator("#fermer-ar").click();
        await reelle.waitForFunction(() => window.BABYLON.EngineStore.Instances.length === 0);
        resultats.push("Refus GPS/orientation/caméra, GPS ancien/imprécis, Babylon réel, arrêt du flux simulé et libération du moteur.");
    } finally {
        await capteurs.close();
    }

    const secours = await browser.newContext();
    try {
        await secours.route("https://tile.openstreetmap.org/**", tuile);
        await secours.route("https://cdn.jsdelivr.net/npm/babylonjs@**", route => route.abort());
        const degradee = await secours.newPage();
        degradee.on("pageerror", erreur => erreurs.push(erreur.message));
        await degradee.goto(base, { waitUntil: "domcontentloaded" });
        await degradee.locator("#demo").click();
        await degradee.locator("#ouvrir-ar").click();
        await degradee.locator("#fleche-ar").waitFor({ state: "visible" });
        await degradee.locator("#fermer-ar").click();
        await degradee.locator("#vue-ar").waitFor({ state: "hidden" });
        resultats.push("Babylon indisponible : flèche 2D et fermeture de la vue.");
    } finally {
        await secours.close();
    }
    const sansWebGL = await browser.newContext();
    try {
        await sansWebGL.route("https://tile.openstreetmap.org/**", tuile);
        await sansWebGL.addInitScript(() => {
            const original = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function (type, options) {
                return /webgl/.test(type) ? null : original.call(this, type, options);
            };
        });
        const degradee = await sansWebGL.newPage();
        degradee.on("pageerror", erreur => erreurs.push(erreur.message));
        await degradee.goto(base, { waitUntil: "domcontentloaded" });
        await degradee.locator("#demo").click();
        await degradee.locator("#ouvrir-ar").click();
        await degradee.locator("#fleche-ar").waitFor({ state: "visible" });
        assert(await degradee.evaluate(() => window.BABYLON.Engine.Version === "8.32.0"),
            "Babylon doit avoir été chargé pour vérifier le secours WebGL.");
        resultats.push("WebGL indisponible avec Babylon chargé : flèche 2D opérationnelle.");
    } finally {
        await sansWebGL.close();
    }
    assert(erreurs.length === 0, "Erreurs JavaScript non gérées : " + erreurs.join("; "));
    return resultats;
}
