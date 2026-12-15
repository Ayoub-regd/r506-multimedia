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
    const envoyerFixGPS = mesure => page.evaluate(m => window.testGPSFix(m), mesure);
    const ign = "https://data.geopf.fr/geocodage/search**";
    const foot = "https://routing.openstreetmap.de/routed-foot/**";
    const routeFictive = {
        code: "Ok",
        routes: [{
            geometry: { type: "LineString", coordinates: [[7.2706, 43.6973], [7.27125, 43.69755], [7.27175, 43.69704]] },
            distance: 134, duration: 105, legs: [{ distance: 134, duration: 105, steps: [
                { mode: "walking", distance: 134, duration: 105, name: "Voie simulée", maneuver: { type: "depart" } },
            ] }],
        }],
    };
    const tuile = route => route.fulfill({
        contentType: "image/svg+xml",
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>',
    });
    let appels = 0;
    let urlTrajet;
    let modeIGN = "normal";
    let repondreRoute = route => route.fulfill({ json: routeFictive });
    const apresLimite = () => new Promise(resolve => setTimeout(resolve, 1100));
    try {
        await contexte.route("https://tile.openstreetmap.org/**", tuile);
        await contexte.addInitScript(() => {
            DeviceOrientationEvent.requestPermission = async () => "granted";
            let prochainSuivi = 0;
            let suiviActif = null;
            let horodatageGPS = Date.now();
            const callbacksGPS = new Map();
            Object.defineProperty(navigator, "geolocation", { configurable: true, value: {
                watchPosition(succes) {
                    suiviActif = ++prochainSuivi;
                    callbacksGPS.set(suiviActif, succes);
                    return suiviActif;
                },
                clearWatch(id) {
                    callbacksGPS.delete(id);
                    if (suiviActif === id) suiviActif = null;
                },
            } });
            window.testGPSFix = ({ latitude, longitude, accuracy }) => {
                const succes = callbacksGPS.get(suiviActif);
                if (!succes) throw new Error("Aucun suivi GPS simulé actif.");
                horodatageGPS = Math.max(Date.now(), horodatageGPS + 1);
                succes({ coords: { latitude, longitude, accuracy }, timestamp: horodatageGPS });
            };
            window.testGPSInvalide = () => window.testGPSFix({ latitude: Number.NaN, longitude: 7.2706, accuracy: 10 });
            Object.defineProperty(navigator.clipboard, "writeText", {
                value: async texte => { window.testCopie = texte; },
            });
        });
        await contexte.route(ign, route => {
            if (modeIGN === "malforme") return route.fulfill({ json: { features: { inattendu: true } } });
            if (modeIGN === "html") return route.fulfill({ json: { features: [
                null,
                { geometry: { type: "Point", coordinates: [999, 999] }, properties: { label: "Coordonnées invalides" } },
                { geometry: { type: "Point", coordinates: [7.27175, 43.69704] }, properties: {
                    label: '<img src=x onerror="window.__xss=1"><svg onload="window.__xss=2"></svg>',
                } },
            ] } });
            return route.fulfill({ json: { features: [
                { geometry: { type: "Point", coordinates: [7.27175, 43.69704] }, properties: { label: "Lieu public A" } },
                { geometry: { type: "Point", coordinates: [7.27235, 43.69668] }, properties: { label: "Lieu public B" } },
            ] } });
        });
        await contexte.route(foot, route => {
            appels++;
            urlTrajet = route.request().url();
            return repondreRoute(route);
        });
        const urlTest = new URL(base);
        urlTest.searchParams.set("test", "1");
        await page.goto(urlTest.href, { waitUntil: "domcontentloaded" });
        await page.locator(".leaflet-container").waitFor({ timeout: 8000 });
        const carte = page.locator("#carte");
        const guide = page.locator("#guide-utilisation");
        assert(!(await guide.evaluate(element => element.open)), "Le guide reste replié pour préserver l’espace initial.");
        assert((await guide.locator("summary").innerText()).includes("Guide pas à pas"),
            "Le bouton du guide doit annoncer clairement son contenu.");
        await guide.locator("summary").click();
        const texteGuide = await guide.locator("#guide-contenu").innerText();
        assert(["Le point bleu montre votre position, pas un trajet", "choisissez le bon résultat", "Options GPS",
            "Utiliser ma position comme départ", "Départ manuel", "Calculer l’itinéraire", "GPS refusé ?", "Réduire"]
            .every(texte => texteGuide.includes(texte)), "Le guide doit montrer les étapes réelles et expliquer le refus GPS.");
        await guide.locator("summary").click();
        assert(!(await guide.evaluate(element => element.open)), "Le guide peut être replié.");
        for (const largeur of [320, 360, 390, 430, 730, 731, 768, 1280]) {
            await page.setViewportSize({ width: largeur, height: 844 });
            const dimensions = await page.evaluate(() => ({ page: document.documentElement.scrollWidth, viewport: innerWidth }));
            assert(dimensions.page <= dimensions.viewport, `Débordement pour une fenêtre de ${largeur} px.`);
        }
        await page.setViewportSize({ width: 390, height: 844 });
        await carte.tap({ position: { x: 90, y: 145 } });
        await carte.tap({ position: { x: 158, y: 195 } });
        const marqueursManuels = await carte.locator(".leaflet-overlay-pane svg path").count();
        assert(marqueursManuels === 1, `Marqueur vectoriel de destination unique : ${marqueursManuels}; points=${await page.locator("#points-itineraire").innerText()}.`);
        await lire("indication", "Une position récente");
        await cliquer("demarrer");
        await envoyerFixGPS({ latitude: 43.6973, longitude: 7.2706, accuracy: 10 });
        await lire("statut-gps", "10 m");
        await lire("indication", "à vol d’oiseau");
        await cliquer("arreter");
        await lire("statut-gps", "GPS arrêté");
        await cliquer("demarrer");
        await envoyerFixGPS({ latitude: 43.6973, longitude: 7.2706, accuracy: 10 });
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
        const metresRestants = async () => {
            const texteIndication = await page.locator("#indication").textContent();
            const valeur = texteIndication.match(/([\d\s]+) m environ le long du tracé/);
            assert(valeur, "La distance restante le long du trajet doit être lisible.");
            return Number(valeur[1].replace(/\s/g, ""));
        };
        await envoyerFixGPS({ latitude: 43.69755, longitude: 7.27125, accuracy: 11 });
        await lire("statut-gps", "11 m");
        assert(appels === 1, "Le GPS ne doit pas déclencher de nouveau calcul.");
        const avantRetour = await metresRestants();
        await envoyerFixGPS({ latitude: 43.6973, longitude: 7.2706, accuracy: 10 });
        await lire("indication", "Attente d’une seconde mesure GPS");
        await envoyerFixGPS({ latitude: 43.69731, longitude: 7.27062, accuracy: 10 });
        await lire("indication", " m environ le long du tracé");
        const apresRetour = await metresRestants();
        assert(apresRetour > avantRetour + 30,
            `Reproduction A — le restant doit augmenter au retour sur ses pas; avant=${avantRetour} m, après=${apresRetour} m.`);

        await envoyerFixGPS({ latitude: 43.69704, longitude: 7.27175, accuracy: 15 });
        await lire("indication", "Saut GPS détecté");
        await page.evaluate(() => window.testGPSInvalide());
        await lire("statut-gps", "Position invalide ignorée");
        await envoyerFixGPS({ latitude: 43.697045, longitude: 7.27175, accuracy: 15 });
        await lire("indication", "Saut GPS détecté");
        await envoyerFixGPS({ latitude: 43.69705, longitude: 7.27175, accuracy: 15 });
        await lire("indication", "Arrivée probable");

        await envoyerFixGPS({ latitude: 43.6973, longitude: 7.2706, accuracy: 10 });
        await lire("indication", "Retour détecté");
        await cliquer("arreter");
        await lire("statut-gps", "GPS arrêté");
        await cliquer("demarrer");
        await envoyerFixGPS({ latitude: 43.6973, longitude: 7.2706, accuracy: 10 });
        await lire("statut-gps", "10 m");
        await lire("indication", "Retour détecté");
        await envoyerFixGPS({ latitude: 43.69731, longitude: 7.27062, accuracy: 10 });
        await lire("indication", " m environ le long du tracé");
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

        await apresLimite();
        repondreRoute = route => route.fulfill({ json: { code: "Ok", routes: [{
            distance: "123", duration: 60,
            geometry: { type: "LineString", coordinates: [[999, 999], [7.27175, 43.69704]] },
        }] } });
        await cliquer("calculer");
        await lire("statut-trajet", "Format d’itinéraire inattendu. Itinéraire précédent conservé.");
        assert(await page.locator("#resume-trajet").isVisible(), "Un itinéraire précédent valide est conservé après une réponse OSRM malformée.");
        repondreRoute = route => route.fulfill({ json: routeFictive });

        await apresLimite();
        modeIGN = "malforme";
        await page.locator("#adresse").fill("recherche forme invalide");
        await cliquer("chercher");
        await lire("statut-recherche", "Format IGN inattendu.");
        assert(await page.locator("#resultats button").count() === 0, "Un objet `features` malformé ne crée pas de résultat.");
        await apresLimite();
        modeIGN = "html";
        await page.locator("#adresse").fill("recherche balisage hostile");
        await cliquer("chercher");
        await page.getByRole("button", { name: /<img src=x onerror/ }).waitFor();
        const renduHostile = await page.evaluate(() => ({
            texte: document.querySelector("#resultats button").textContent,
            elements: document.querySelectorAll("#resultats img, #resultats svg, #resultats script").length,
            execute: window.__xss ?? null,
        }));
        assert(renduHostile.texte.includes("<img") && renduHostile.elements === 0 && renduHostile.execute === null,
            "Les libellés HTML inattendus restent du texte inerte et les coordonnées invalides sont ignorées.");
        await page.locator("#diagnostic summary").click();
        const logsHostiles = await page.locator("#journal").textContent();
        assert(!logsHostiles.includes("recherche balisage hostile") && !logsHostiles.includes("<img")
            && !/7\.27|43\.69|https?:/.test(logsHostiles), "Les diagnostics n’incluent ni saisie, HTML, coordonnées ni URL.");
        resultats.push("IGN/OSRM malformés, coordonnées ignorées, libellé HTML rendu comme texte et diagnostics anonymisés.");
        modeIGN = "normal";
        await page.locator("#diagnostic summary").click();
        let terminerRecalculAutomatique;
        const recalculAutomatique = new Promise((resolve, reject) => {
            const timeout = setTimeout(() => reject(new Error("Le recalcul automatique après changement de destination n’a pas démarré.")), 5000);
            terminerRecalculAutomatique = () => { clearTimeout(timeout); resolve(); };
        });
        repondreRoute = route => {
            terminerRecalculAutomatique?.();
            terminerRecalculAutomatique = null;
            return route.fulfill({ json: routeFictive });
        };
        await page.locator("#resultats button").click();
        assert((await page.locator("#destination").textContent()).includes("<img"), "Le texte reçu reste sélectionnable sans injection DOM.");
        await recalculAutomatique;
        await lire("statut-trajet", "OSRM/FOSSGIS");
        await apresLimite();

        resultats.push("Résultats IGN, itinéraire piéton simulé, progression, arrivée, recalcul et erreurs NoRoute, HTTP 429 et JSON.");

        let debloquer;
        let signalerRequeteBloquee;
        const requeteBloquee = new Promise(resolve => { signalerRequeteBloquee = resolve; });
        repondreRoute = async route => {
            await new Promise(resolve => { debloquer = resolve; signalerRequeteBloquee(); });
            await route.fulfill({ json: routeFictive }).catch(() => {});
        };
        await cliquer("calculer");
        await lire("statut-trajet", "Calcul");
        await requeteBloquee;
        await page.locator("#adresse").fill("destination remplacée pendant le routage");
        await cliquer("chercher");
        await page.getByRole("button", { name: "Lieu public B" }).waitFor();
        await page.getByRole("button", { name: "Lieu public B" }).click();
        await lire("statut-trajet", "Point ajouté au trajet");
        let signalerRecalculApresRemplacement;
        const recalculApresRemplacement = new Promise((resolve, reject) => {
            const timeout = setTimeout(() => reject(new Error("Le nouveau trajet n’a pas été recalculé après le remplacement du point.")), 5000);
            signalerRecalculApresRemplacement = () => { clearTimeout(timeout); resolve(); };
        });
        repondreRoute = route => {
            signalerRecalculApresRemplacement?.();
            signalerRecalculApresRemplacement = null;
            return route.fulfill({ json: routeFictive });
        };
        debloquer?.();
        assert(await page.locator("#resume-trajet").isHidden(), "L’ancien trajet est supprimé au changement de destination.");
        await recalculApresRemplacement;
        await lire("statut-trajet", "OSRM/FOSSGIS");
        assert(urlTrajet.includes("7.272350,43.696680"), "Le recalcul utilise la destination sélectionnée après la requête obsolète.");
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

        const resumeAvantDemo = await page.locator("#resume-trajet").textContent();
        await cliquer("demo");
        await lire("mode", "Simulation");
        const etatDemo = await page.evaluate(() => window.testAppState());
        if (etatDemo.routeFictive) await lire("statut-trajet", "Simulation d’un itinéraire piéton local");
        else await lire("statut-trajet", "Simulation de l’itinéraire piéton calculé · OSRM/FOSSGIS");
        const avant = await page.locator("#indication").textContent();
        await page.waitForFunction(avant => document.querySelector("#indication").textContent !== avant, avant);
        await page.locator("#mode-cap-demo").selectOption("manuel");
        await page.locator("#cap-demo").fill("359");
        await lire("direction", "téléphone 359°");
        await cliquer("pause-demo");
        await cliquer("rejouer");
        const progressionFin = await page.evaluate(() => {
            const fin = window.testAppState().longueurMetres;
            window.testDemoProgressTo(fin);
            return window.testDemoProgressTo(fin);
        });
        assert(progressionFin > 0, "Le banc amène la simulation à la fin de sa géométrie locale.");
        await lire("indication", "Fin du trajet calculé. Destination à");
        await cliquer("demo");
        await lire("mode", "Mode réel");
        assert(await page.locator("#resume-trajet").isVisible()
            && await page.locator("#resume-trajet").textContent() === resumeAvantDemo,
        "Le trajet présent en mode réel est restauré après la simulation.");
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
        resultats.push("Simulation de route ou exemple local, cap simulé, pause, replay, arrivée, sortie, diagnostics expurgés.");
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
        await verifierTexte("statut-gps", "réglages de ce site");
        await verifierTexte("statut-gps", "localisation du téléphone");
        await reelle.locator("#demarrer").click();
        await reelle.evaluate(() => window.testGPS(120));
        await verifierTexte("statut-gps", "Précision insuffisante");
        const statutAvantFixAncien = await reelle.locator("#statut-gps").textContent();
        await reelle.evaluate(() => window.testGPS(9, 60000));
        assert(await reelle.locator("#statut-gps").textContent() === statutAvantFixAncien,
            "Un fix reçu en retard ne remplace ni la position récente ni son statut.");
        await reelle.evaluate(() => {
            const maintenant = Date.now.bind(Date);
            Date.now = () => maintenant() + 60000;
        });
        await verifierTexte("statut-gps", "Position trop ancienne");
        await reelle.locator("#options-avancees > summary").click();
        await reelle.locator("#orientation").click();
        await verifierTexte("statut-orientation", "refusée");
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

    const voix = await browser.newContext();
    try {
        await voix.route("https://tile.openstreetmap.org/**", tuile);
        await voix.addInitScript(() => {
            window.testVoiceMode = "success";
            window.testVoiceAbortCount = 0;
            window.testVoiceSessions = [];
            window.SpeechRecognition = class {
                constructor() { window.testVoiceSessions.push(this); }
                start() {
                    setTimeout(() => {
                        this.onstart?.();
                        if (window.testVoiceMode === "wait") return;
                        if (window.testVoiceMode === "denied") this.onerror?.({ error: "not-allowed" });
                        else if (window.testVoiceMode === "success") this.onresult?.({ results: [[{ transcript: "Tour Eiffel" }]] });
                        this.onend?.();
                    }, 0);
                }
                stop() { this.onend?.(); }
                abort() { window.testVoiceAbortCount++; this.onend?.(); }
            };
        });
        const rechercheVocale = await voix.newPage();
        rechercheVocale.on("pageerror", erreur => erreurs.push(erreur.message));
        let texteRequete = "";
        let indexRequeteVocale = [];
        let echecPOI = false;
        const attendreEtatVocal = async fragment => {
            try {
                await rechercheVocale.waitForFunction(fragment =>
                    document.querySelector("#statut-recherche").textContent.includes(fragment), fragment, { timeout: 5000 });
            } catch {
                const etat = await rechercheVocale.evaluate(() => ({
                    statut: document.querySelector("#statut-recherche").textContent,
                    bouton: document.querySelector("#voix").getAttribute("aria-label"),
                    appuye: document.querySelector("#voix").getAttribute("aria-pressed"),
                    diagnostic: document.querySelector("#etat-diagnostic").innerText,
                }));
                throw new Error("État vocal non atteint : " + JSON.stringify(etat));
            }
        };
        await voix.route(ign, route => {
            const url = new URL(route.request().url());
            texteRequete = url.searchParams.get("q") ?? "";
            const index = url.searchParams.get("index") ?? "address";
            indexRequeteVocale.push(index);
            if (echecPOI && index === "poi") return route.fulfill({ status: 503, json: { message: "Test" } });
            const features = index === "poi" ? [
                { geometry: { type: "Point", coordinates: [2.29424, 48.858264] }, properties: {
                    toponym: "Tour Eiffel", city: ["Paris"], category: ["monument"], score: 0.91,
                } },
            ] : [
                { geometry: { type: "Point", coordinates: [2.295, 48.8585] }, properties: { label: "Avenue Gustave Eiffel, Paris" } },
            ];
            return route.fulfill({ json: { features } });
        });
        await rechercheVocale.goto(base, { waitUntil: "domcontentloaded" });
        await rechercheVocale.locator("#voix").click();
        await rechercheVocale.waitForFunction(() => document.querySelectorAll("#resultats button").length === 2);
        assert(await rechercheVocale.locator("#adresse").inputValue() === "Tour Eiffel", "Le texte reconnu remplit la recherche.");
        assert(texteRequete === "Tour Eiffel", "Le texte reconnu est transmis au géocodeur IGN.");
        assert(indexRequeteVocale.includes("address") && indexRequeteVocale.includes("poi"),
            "La recherche consulte les adresses et l’index IGN des points d’intérêt.");
        const destinationAvantChoixVocal = await rechercheVocale.locator("#destination").textContent();
        assert(destinationAvantChoixVocal.includes("Aucune destination choisie") && !destinationAvantChoixVocal.includes("Tour Eiffel"),
            "La voix affiche des résultats sans sélectionner automatiquement une destination.");
        await rechercheVocale.getByRole("button", { name: /Tour Eiffel · Paris · monument/ }).click();
        assert((await rechercheVocale.locator("#destination").textContent()).includes("Tour Eiffel · Paris · monument"),
            "L’utilisateur choisit explicitement le résultat vocal.");
        await rechercheVocale.locator("#diagnostic summary").click();
        assert(!(await rechercheVocale.locator("#journal").textContent()).includes("Tour Eiffel"),
            "La transcription personnelle n’apparaît pas dans les logs.");

        echecPOI = true;
        await apresLimite();
        await rechercheVocale.locator("#adresse").fill("adresse partielle");
        await rechercheVocale.locator("#chercher").click();
        await rechercheVocale.waitForFunction(() => document.querySelector("#statut-recherche").textContent.includes("Certains résultats IGN sont indisponibles"));
        assert(await rechercheVocale.locator("#resultats button").count() === 1,
            "Les résultats d’adresses restent disponibles quand l’index POI échoue.");
        echecPOI = false;

        await rechercheVocale.evaluate(() => { window.testVoiceMode = "denied"; });
        await rechercheVocale.locator("#voix").click();
        await attendreEtatVocal("Permission du microphone refusée");
        await rechercheVocale.evaluate(() => { window.testVoiceMode = "wait"; });
        await rechercheVocale.locator("#voix").click();
        await attendreEtatVocal("Écoute active");
        const sessionEnErreur = await rechercheVocale.evaluate(() => window.testVoiceSessions.length - 1);
        await rechercheVocale.evaluate(index => window.testVoiceSessions[index].onerror({ error: "network" }), sessionEnErreur);
        await attendreEtatVocal("Réseau vocal indisponible");
        await rechercheVocale.locator("#voix").click();
        await attendreEtatVocal("Écoute active");
        const nouvelleSession = await rechercheVocale.evaluate(() => window.testVoiceSessions.length - 1);
        await rechercheVocale.evaluate(index => window.testVoiceSessions[index].onend(), sessionEnErreur);
        const etatNouvelleSession = await rechercheVocale.evaluate(() => ({
            label: document.querySelector("#voix").getAttribute("aria-label"),
            appuye: document.querySelector("#voix").getAttribute("aria-pressed"),
            statut: document.querySelector("#statut-recherche").textContent,
        }));
        assert(etatNouvelleSession.appuye === "true"
            && etatNouvelleSession.label === "Arrêter l’écoute"
            && etatNouvelleSession.statut.includes("Écoute active"),
        "La fin tardive d’une ancienne session ne modifie pas la nouvelle écoute.");
        await rechercheVocale.evaluate(index => window.testVoiceSessions[index].onend(), nouvelleSession);
        await attendreEtatVocal("Écoute terminée sans résultat");
        await rechercheVocale.locator("#voix").click();
        await attendreEtatVocal("Écoute active");
        await rechercheVocale.locator("#voix").click();
        await rechercheVocale.waitForFunction(() => document.querySelector("#voix").getAttribute("aria-label") === "Recherche vocale");
        await rechercheVocale.locator("#voix").click();
        await attendreEtatVocal("Écoute active");
        await rechercheVocale.locator("#demo").click();
        assert(await rechercheVocale.evaluate(() => window.testVoiceAbortCount === 1),
            "Le mode démonstration arrête une écoute vocale active.");
        resultats.push("Recherche vocale simulée : résultat IGN, permission refusée, callback obsolète ignoré, arrêt/redémarrage; transcription absente des logs.");
    } finally {
        await voix.close();
    }

    const sansVoix = await browser.newContext();
    try {
        await sansVoix.route("https://tile.openstreetmap.org/**", tuile);
        await sansVoix.addInitScript(() => {
            Object.defineProperty(window, "SpeechRecognition", { value: undefined, configurable: true });
            Object.defineProperty(window, "webkitSpeechRecognition", { value: undefined, configurable: true });
        });
        const fallback = await sansVoix.newPage();
        fallback.on("pageerror", erreur => erreurs.push(erreur.message));
        await fallback.goto(base, { waitUntil: "domcontentloaded" });
        await fallback.locator("#voix").click();
        await fallback.waitForFunction(() => document.querySelector("#statut-recherche").textContent.includes("indisponible dans ce navigateur"));
        assert(await fallback.locator("#adresse").isEnabled(), "La recherche saisie reste utilisable sans API vocale.");
        resultats.push("API vocale absente : message clair et recherche clavier préservée.");
    } finally {
        await sansVoix.close();
    }

    const finRoute = await browser.newContext({
        viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
        geolocation: { latitude: 43.6973, longitude: 7.2706, accuracy: 10 },
        permissions: ["geolocation"],
    });
    try {
        await finRoute.addInitScript(() => {
            let prochainSuivi = 0;
            let suiviActif = null;
            let horodatageGPS = Date.now();
            const callbacksGPS = new Map();
            Object.defineProperty(navigator, "geolocation", { configurable: true, value: {
                watchPosition(succes) {
                    suiviActif = ++prochainSuivi;
                    callbacksGPS.set(suiviActif, succes);
                    return suiviActif;
                },
                clearWatch(id) {
                    callbacksGPS.delete(id);
                    if (suiviActif === id) suiviActif = null;
                },
            } });
            window.testGPSFix = ({ latitude, longitude, accuracy }) => {
                const succes = callbacksGPS.get(suiviActif);
                if (!succes) throw new Error("Aucun suivi GPS simulé actif.");
                horodatageGPS = Math.max(Date.now(), horodatageGPS + 1);
                succes({ coords: { latitude, longitude, accuracy }, timestamp: horodatageGPS });
            };
        });
        await finRoute.route("https://tile.openstreetmap.org/**", tuile);
        await finRoute.route(ign, route => route.fulfill({ json: { features: [
            { geometry: { type: "Point", coordinates: [7.27175, 43.69704] }, properties: { label: "Destination test publique" } },
        ] } }));
        await finRoute.route(foot, route => route.fulfill({ json: {
            code: "Ok",
            routes: [{ geometry: { type: "LineString", coordinates: [
                [7.2706, 43.6973], [7.27125, 43.69755], [7.27175, 43.6974],
            ] }, distance: 134, duration: 105, legs: [{ distance: 134, duration: 105, steps: [
                { mode: "walking", distance: 134, duration: 105, name: "Voie simulée", maneuver: { type: "depart" } },
            ] }] }],
        } }));
        const terminaison = await finRoute.newPage();
        terminaison.on("pageerror", erreur => erreurs.push(erreur.message));
        await terminaison.goto(base, { waitUntil: "domcontentloaded" });
        await terminaison.locator("#adresse").fill("Destination test");
        await terminaison.locator("#chercher").click();
        await terminaison.getByRole("button", { name: "Destination test publique" }).click();
        await terminaison.locator("#demarrer").click();
        await terminaison.evaluate(() => window.testGPSFix({ latitude: 43.6973, longitude: 7.2706, accuracy: 10 }));
        await terminaison.waitForFunction(() => document.querySelector("#statut-gps").textContent.includes("GPS actif"));
        await terminaison.locator("#calculer").click();
        await terminaison.waitForFunction(() => document.querySelector("#fin-trajet").textContent.includes("40 m de la destination"));
        assert(await terminaison.locator("#fin-trajet").isVisible(), "L’écart final non routé est signalé.");
        await terminaison.evaluate(() => window.testGPSFix({ latitude: 43.6974, longitude: 7.27175, accuracy: 11 }));
        await terminaison.waitForFunction(() => document.querySelector("#statut-gps").textContent.includes("Précision 11 m"));
        await terminaison.waitForFunction(() => document.querySelector("#indication").textContent.includes("Saut GPS détecté"));
        await terminaison.evaluate(() => window.testGPSFix({ latitude: 43.697405, longitude: 7.27175, accuracy: 12 }));
        await terminaison.waitForFunction(() => document.querySelector("#statut-gps").textContent.includes("Précision 12 m"));
        await terminaison.waitForFunction(() => document.querySelector("#indication").textContent.includes("Fin du trajet calculé"));
        assert(!(await terminaison.locator("#indication").textContent()).includes("Arrivée probable"),
            "Une destination éloignée de la fin de route n’est pas annoncée comme atteinte.");
        resultats.push("Fin OSRM distante de 40 m : avertissement explicite et absence de fausse arrivée.");
    } finally {
        await finRoute.close();
    }

    assert(erreurs.length === 0, "Erreurs JavaScript non gérées : " + erreurs.join("; "));
    return resultats;
}
