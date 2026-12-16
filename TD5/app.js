import {
    analyserRoutePietonne, angleRelatif, capAppareil, decrireTrajet, depuisGeoJSON, direction, distance,
    distanceFinTrajet, mettreAJourProgression, pointSurTrajet, pointValide, progression,
} from "./navigation.mjs";
import { preparerAR } from "./ar.js";
import { creerAnnonces } from "./annonces.mjs";
import { creerCarte } from "./carte.mjs";

const $ = id => document.getElementById(id);
const modeTest = new URLSearchParams(location.search).get("test") === "1";
const texte = (id, message) => { if ($(id).textContent !== message) $(id).textContent = message; };
const NICE = { lat: 43.700, lng: 7.266 };
const IGN = "https://data.geopf.fr/geocodage/search";
const ROUTAGE = "https://routing.openstreetmap.de/routed-foot/route/v1/driving/";
const MAX_AGE = 20000;
const MAX_PRECISION = 60;
const MAX_PRECISION_ARRIVEE = 25;
let DEMO = null;
let carte;
let position = null;
let pointDepart = null;
let etapes = [];
let destination = null;
let trajet = null;
let progres = 0;
let progressionEnAttente = null;
let visee = null;
let arrivee = false;
let suivi = null;
let gpsMesureValide = false;
let gps = "GPS inactif.";
let simulation = false;
let minuterieDemo = null;
let metresDemo = 0;
let dernierTempsDemo = 0;
let secondesSimulation = 0;
let etatAvantDemo = null;
let transitionSimulation = false;
let minuterieRecalculEtape = null;
let sequenceEtape = 0;
let cap = null;
let dateCap = 0;
let orientation = "Boussole inactive.";
let etatCapteur = "inactif";
let generationCapteur = 0;
let recherche = null;
let routage = null;
let derniereRoute = -Infinity;
let derniereRecherche = -Infinity;
let etatIGN = "Inactif";
let etatOSRM = "Inactif";
let etatVoix = (window.SpeechRecognition || window.webkitSpeechRecognition) ? "Disponible" : "Indisponible";
let reconnaissanceVoix = null;
let requeteVocale = false;
let numeroAnnonceTrajet = 0;
const annoncesNavigation = creerAnnonces({
    synthese: window.speechSynthesis,
    Utterance: window.SpeechSynthesisUtterance,
});
let etatCarte = "Initialisation";
const historique = [];
const derniereTrace = new Map();

function formaterDistance(metres) {
    return metres < 1000 ? Math.round(metres) + " m"
        : (metres / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " km";
}

function formaterDuree(secondes) {
    const minutes = Math.max(0, Math.round(secondes / 60));
    if (minutes < 60) return `${minutes} min`;
    return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

function decrireManoeuvre(instruction) {
    const type = String(instruction?.type ?? "").toLowerCase();
    const direction = String(instruction?.direction ?? "").toLowerCase();
    const directions = {
        left: "à gauche", "slight left": "légèrement à gauche", "sharp left": "franchement à gauche",
        right: "à droite", "slight right": "légèrement à droite", "sharp right": "franchement à droite",
        straight: "tout droit", uturn: "faites demi-tour",
    };
    if (type === "depart") return "Commencez à pied";
    if (type === "arrive") return "Arrivée à destination";
    if (["roundabout", "rotary", "roundabout turn"].includes(type)) return "Au rond-point, suivez la sortie indiquée";
    if (["turn", "end of road", "fork"].includes(type)) {
        return directions[direction] ? `Tournez ${directions[direction]}` : "Suivez la direction indiquée";
    }
    if (["merge", "on ramp", "off ramp"].includes(type)) return "Suivez la voie indiquée";
    return "Continuez";
}

function importerDestinationDepuisURL() {
    const params = new URLSearchParams(location.search);
    const nom = params.get("destination");
    const latitude = params.get("lat");
    const longitude = params.get("lng");
    if (nom === null && latitude === null && longitude === null) return;
    const point = { lat: Number(latitude), lng: Number(longitude) };
    if (!nom?.trim() || latitude === null || longitude === null || !latitude.trim() || !longitude.trim()
        || nom.length > 100 || /[\u0000-\u001f\u007f]/.test(nom) || !pointValide(point)) {
        texte("statut-planification", "Lien de destination invalide. Choisissez le lieu manuellement.");
        journaliser("NAVIGATION", "warn", "Lien de destination externe rejeté.");
        return;
    }
    destination = { ...point, role: "destination", nom: nom.trim() };
    texte("destination", destination.nom);
    texte("statut-planification", `Destination importée : ${destination.nom}. Sélectionnez un départ sur la carte ou démarrez le GPS.`);
    texte("statut-trajet", "Choisissez un départ puis calculez l’itinéraire piéton.");
    journaliser("NAVIGATION", "info", "Destination publique importée depuis le prototype 3D.");
}

// Les messages viennent uniquement du code. Aucune valeur saisie, URL ni coordonnée.
function journaliser(categorie, niveau, message, delai = 0) {
    if (!$("activer-logs").checked) return;
    const cle = categorie + message;
    if (delai && Date.now() - (derniereTrace.get(cle) ?? 0) < delai) return;
    if (delai) derniereTrace.set(cle, Date.now());
    const entree = `${new Date().toISOString()} [${categorie}] ${niveau.toUpperCase()} ${message}`;
    console[niveau](entree);
    historique.push(entree);
    if (historique.length > 100) historique.shift();
    if ($("diagnostic").open) texte("journal", historique.slice(-20).join("\n"));
}

const ar = preparerAR({
    dialogue: $("vue-ar"), video: $("video"), canvas: $("canvas-ar"), journaliser,
    actualiser: afficherDirection,
});

function pointsAffiches() {
    const depart = pointDepart ?? (position ? { ...position, role: "depart", nom: "Position GPS actuelle" } : null);
    return [depart, ...etapes, destination].filter(Boolean);
}

function pointsDemandes() {
    const points = pointsAffiches();
    return points.length >= 2 && points[0].role === "depart"
        && points.at(-1).role === "destination" ? points : [];
}

function afficherPoints() {
    const liste = $("points-itineraire");
    const points = pointsAffiches();
    $("points-panel").hidden = points.length === 0;
    liste.replaceChildren();
    for (const [index, point] of points.entries()) {
        const item = document.createElement("li");
        const libelle = point.role === "depart" ? "Départ" : point.role === "destination" ? "Destination" : `Étape ${index}`;
        const textePoint = document.createElement("span");
        textePoint.textContent = `${libelle} : ${point.nom}`;
        item.append(textePoint);
        if (point.role === "etape") {
            const retirer = document.createElement("button");
            retirer.type = "button";
            retirer.textContent = "Retirer";
            retirer.setAttribute("aria-label", `Retirer ${point.nom} du trajet`);
            retirer.addEventListener("click", () => retirerEtape(point.id));
            item.append(retirer);
        }
        liste.append(item);
    }
    carte?.setPoints(points);
    $("depart-gps").disabled = !position || simulation;
}

function retirerEtape(id) {
    const avaitTrajet = Boolean(trajet);
    etapes = etapes.filter(point => point.id !== id);
    changerPoints("Étape retirée.", avaitTrajet);
}

function changerPoints(message, recalculer = false) {
    annulerRoutage();
    annoncesNavigation.reinitialiser();
    if (trajet) effacerTrajet();
    progressionEnAttente = null;
    progres = 0;
    arrivee = false;
    afficherPoints();
    texte("destination", destination?.nom ?? "Aucune destination choisie.");
    texte("statut-planification", message);
    texte("statut-trajet", message);
    journaliser("NAVIGATION", "info", "Points de l’itinéraire mis à jour.");
    actualiser();
    clearTimeout(minuterieRecalculEtape);
    if (recalculer && pointsDemandes().length >= 2) {
        minuterieRecalculEtape = setTimeout(calculer, 1100);
    }
}

function choisirPoint(point, nom, role = $("type-point").value, centrer = false) {
    if (!pointValide(point) || !["depart", "etape", "destination"].includes(role)) return;
    const avaitTrajet = Boolean(trajet);
    annulerRecherche();
    if (role === "depart") pointDepart = { lat: point.lat, lng: point.lng, role, nom };
    else if (role === "destination") destination = { lat: point.lat, lng: point.lng, role, nom };
    else {
        if (etapes.length >= 3) {
            texte("statut-planification", "Trois étapes intermédiaires au maximum sont autorisées.");
            return;
        }
        etapes.push({ lat: point.lat, lng: point.lng, role, nom, id: ++sequenceEtape });
    }
    $("type-point").value = "destination";
    changerPoints(role === "etape" ? "Étape ajoutée; trajet complet en cours de mise à jour." : "Point ajouté au trajet.", avaitTrajet);
    if (centrer) carte?.setView(point, 16);
    journaliser("NAVIGATION", "info", role === "etape" ? "Étape intermédiaire ajoutée." : "Départ ou destination sélectionné.");
}

function choisirPositionGPSCommeDepart() {
    if (!position || !pointValide(position)) return;
    pointDepart = { lat: position.lat, lng: position.lng, role: "depart", nom: "Position GPS actuelle (approximative)" };
    changerPoints("Position GPS ajoutée comme départ. Le calcul reste possible même si sa précision est faible.", Boolean(trajet));
}

async function initialiserCarte() {
    try {
        carte = await creerCarte({ element: $("carte"), centre: NICE, journaliser,
            onSelection: point => { if (!simulation) choisirPoint(point, "Point choisi sur la carte"); } });
        etatCarte = carte.moteur;
        if (modeTest) {
            let horodatageDemoTest = 0;
            window.testCarteState = () => carte?.state();
            window.testAppState = () => ({ simulation, progression: metresDemo, renduDemoActif: minuterieDemo !== null,
                gpsActif: suivi !== null, points: pointsAffiches().length, itineraireActif: Boolean(trajet),
                longueurMetres: trajet?.longueur ?? 0, routeDistance: trajet?.distance ?? null,
                routePoints: trajet?.points?.length ?? 0, routeFictive: Boolean(trajet?.fictif), visible: !document.hidden });
            window.testDemoProgressTo = metres => {
                if (!simulation || !trajet || !Number.isFinite(metres)) return false;
                metresDemo = Math.min(trajet.longueur, Math.max(0, metres));
                horodatageDemoTest = Math.max(Date.now(), horodatageDemoTest) + 1000;
                positionDemo(horodatageDemoTest);
                if (metresDemo >= trajet.longueur) pauseDemo();
                return metresDemo;
            };
        }
        afficherPoints();
        carte.setMode("plan");
        if (destination) carte.setView(destination, 16);
        definirVuesCarte(carte.moteur);
        $("agrandir-carte").disabled = false;
        texte("statut-carte", "");
    } catch (erreur) {
        etatCarte = "Indisponible";
        $("choix-vue-carte").hidden = true;
        $("note-vues-carte").hidden = true;
        $("agrandir-carte").disabled = true;
        texte("statut-carte", "Carte indisponible. Recherche et guidage restent accessibles.");
        journaliser("MAP", "error", "Carte indisponible.");
    }
}

function dessinerPosition() {
    carte?.setPosition(position);
    afficherPoints();
}

function effacerTrajet() {
    trajet = null;
    progres = 0;
    progressionEnAttente = null;
    arrivee = false;
    carte?.setRoute(null, pointsAffiches());
    $("resume-trajet").hidden = true;
    $("etapes-itineraire").replaceChildren();
    $("etapes-itineraire").hidden = true;
    $("consignes-trajet").hidden = true;
    $("consignes-trajet").open = false;
    $("fin-trajet").hidden = true;
    texte("fin-trajet", "");
}

function afficherTrajet(data, fictif = false) {
    effacerTrajet();
    trajet = { ...data, fictif };
    carte?.setRoute(trajet, pointsAffiches(), true);
    const longueur = formaterDistance(data.distance);
    const duree = formaterDuree(data.duree);
    texte("statut-trajet", fictif ? "Simulation d’un itinéraire piéton local"
        : simulation ? "Simulation de l’itinéraire piéton calculé · OSRM/FOSSGIS" : "Itinéraire piéton · OSRM/FOSSGIS");
    texte("resume-trajet", longueur + " · Durée estimée " + duree);
    $("resume-trajet").hidden = false;
    const listeInstructions = $("etapes-itineraire");
    listeInstructions.replaceChildren();
    for (const instruction of Array.isArray(data.instructions) ? data.instructions : []) {
        if (!instruction || !Number.isFinite(instruction.distance) || !Number.isFinite(instruction.duree)) continue;
        const item = document.createElement("li");
        const manoeuvre = document.createElement("strong");
        manoeuvre.textContent = decrireManoeuvre(instruction);
        const voie = document.createElement("span");
        voie.textContent = instruction.nom ? ` · ${instruction.nom}` : "";
        const details = document.createElement("small");
        details.textContent = `${formaterDistance(instruction.distance)} · ${formaterDuree(instruction.duree)}`;
        item.append(manoeuvre, voie, details);
        listeInstructions.append(item);
    }
    listeInstructions.hidden = listeInstructions.childElementCount === 0;
    $("consignes-trajet").hidden = listeInstructions.childElementCount === 0;
    $("consignes-trajet").open = false;
    const ecartFinal = distanceFinTrajet(data, destination);
    const finNonRoutée = !fictif && ecartFinal !== null && ecartFinal > 15;
    texte("fin-trajet", finNonRoutée
        ? `Le tracé s’arrête à ${formaterDistance(ecartFinal)} de la destination (à vol d’oiseau). Aucun chemin piéton n’est vérifié jusqu’à celle-ci.`
        : "");
    $("fin-trajet").hidden = !finNonRoutée;
    if (finNonRoutée) journaliser("ROUTING", "warn", "La fin du tracé est distincte de la destination; dernier segment non routé.");
    actualiser();
}

function agePosition() { return position ? Date.now() - position.timestamp : Infinity; }
function mesureUtile() {
    return position && (simulation || (suivi !== null && gpsMesureValide
        && agePosition() <= MAX_AGE && position.accuracy <= MAX_PRECISION));
}

function arreterGPS(message = "GPS arrêté.") {
    progressionEnAttente = null;
    gpsMesureValide = false;
    annoncesNavigation.reinitialiser();
    if (suivi !== null) {
        navigator.geolocation.clearWatch(suivi);
        suivi = null;
        journaliser("GPS", "info", "Suivi arrêté.");
    }
    gps = message;
    actualiser();
}

function demarrerGPS() {
    if (simulation || suivi !== null) return;
    progressionEnAttente = null;
    gpsMesureValide = false;
    if (!isSecureContext || !navigator.geolocation) {
        gps = "GPS indisponible. Utilisez HTTPS ou localhost avec un navigateur compatible.";
        journaliser("GPS", "warn", "API de géolocalisation indisponible.");
        actualiser();
        return;
    }
    gps = "Recherche de la position…";
    let premiere = true;
    let identifiant;
    try {
        identifiant = navigator.geolocation.watchPosition(mesure => {
            if (suivi !== identifiant) return;
            const { latitude: lat, longitude: lng, accuracy } = mesure.coords;
            if (!pointValide({ lat, lng }) || !Number.isFinite(accuracy) || accuracy < 0
                || !Number.isFinite(mesure.timestamp) || mesure.timestamp > Date.now() + 5000) {
                gpsMesureValide = false;
                progressionEnAttente = null;
                gps = "Position invalide ignorée.";
                journaliser("GPS", "warn", "Mesure GPS invalide.", 10000);
                actualiser();
                return;
            }
            if (position && mesure.timestamp <= position.timestamp) {
                journaliser("GPS", "warn", "Mesure GPS ancienne ou dupliquée ignorée.", 10000);
                return;
            }
            position = { lat, lng, accuracy, timestamp: mesure.timestamp };
            gpsMesureValide = true;
            if (!mesureUtile()) progressionEnAttente = null;
            gps = "GPS actif";
            dessinerPosition();
            if (premiere && mesureUtile()) {
                carte?.setView(position, 16);
                premiere = false;
            }
            journaliser("GPS", "debug", "Mesure GPS reçue.", 10000);
            actualiser();
        }, ({ code }) => {
            if (suivi !== identifiant) return;
            gpsMesureValide = false;
            progressionEnAttente = null;
            if (code === 1) {
                journaliser("GPS", "warn", "Autorisation GPS refusée.");
                arreterGPS("Géolocalisation refusée. Autorisez la position dans les réglages de ce site et vérifiez que la localisation du téléphone est activée, puis réessayez « Ma position ».");
            } else {
                gps = code === 3 ? "Délai GPS dépassé. Le suivi continue." : "Position indisponible. Le suivi continue.";
                journaliser("GPS", "warn", gps, 10000);
                actualiser();
            }
        }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
    } catch (erreur) {
        progressionEnAttente = null;
        gpsMesureValide = false;
        const refus = ["NotAllowedError", "SecurityError"].includes(erreur?.name);
        gps = refus ? "Géolocalisation refusée. Autorisez la position dans les réglages de ce site et vérifiez que la localisation du téléphone est activée, puis réessayez « Ma position »."
            : "Impossible de démarrer le suivi GPS.";
        journaliser("GPS", refus ? "warn" : "error", gps);
        actualiser();
        return;
    }
    suivi = identifiant;
    journaliser("GPS", "info", "Suivi demandé.");
    actualiser();
}

function definirVuesCarte(moteur) {
    const leaflet = moteur.startsWith("Leaflet");
    const vues = leaflet
        ? [["plan", "Plan · OSM"], ["satellite", "Satellite · IGN (France)"], ["relief", "Relief · IGN"]]
        : [["plan", "Plan · OSM"], ["satellite", "Satellite · IGN (France)"], ["hybride", "Hybride · IGN (France) · expérimental"],
            ["relief", "Relief · IGN (France)"], ["3d", "Vue inclinée · expérimentale"]];
    $("vue-carte").replaceChildren(...vues.map(([valeur, libelle]) => {
        const option = document.createElement("option");
        option.value = valeur;
        option.textContent = libelle;
        return option;
    }));
    $("vue-carte").value = "plan";
    $("choix-vue-carte").hidden = false;
    $("carte").parentElement.classList.toggle("maplibre-active", !leaflet);
    $("note-vues-carte").hidden = !leaflet;
    if (leaflet) texte("note-vues-carte", "Satellite et relief IGN · France métropolitaine.");
}

function definirCarteAgrandie(agrandie) {
    document.body.classList.toggle("carte-agrandie", agrandie);
    const bouton = $("agrandir-carte");
    const nom = agrandie ? "Réduire la carte" : "Agrandir la carte";
    bouton.setAttribute("aria-label", nom);
    bouton.setAttribute("aria-expanded", String(agrandie));
    bouton.title = nom;
    texte("libelle-taille-carte", agrandie ? "Réduire" : "Agrandir");
    requestAnimationFrame(() => carte?.resize?.());
    journaliser("MAP", "info", agrandie ? "Mode carte agrandie activé." : "Affichage normal de la carte rétabli.", 2000);
}

function definirBoutonVoix(ecoute) {
    const libelle = ecoute ? "Arrêter l’écoute" : "Recherche vocale";
    $("voix").setAttribute("aria-label", libelle);
    $("voix").title = libelle;
    $("voix").setAttribute("aria-pressed", String(ecoute));
}

function annulerRecherche() {
    if (recherche) {
        recherche.abort();
        recherche = null;
        etatIGN = "Annulé";
        journaliser("GEOCODING", "debug", "Requête annulée.");
    }
    $("resultats").hidden = true;
    $("resultats").replaceChildren();
    texte("statut-recherche", "");
}

function annulerRoutage() {
    if (!routage) return;
    routage.abort();
    routage = null;
    etatOSRM = "Annulé";
    journaliser("ROUTING", "debug", "Requête annulée.");
}

async function recevoirJSON(url, controleur, categorie) {
    const minuterie = setTimeout(() => controleur.abort("delai"), 10000);
    const debut = performance.now();
    try {
        const reponse = await fetch(url, { signal: controleur.signal, credentials: "omit" });
        journaliser(categorie, "debug", `Réponse HTTP ${reponse.status} après ${Math.round(performance.now() - debut)} ms.`);
        if (!reponse.ok && !(categorie === "ROUTING" && reponse.status === 400)) {
            throw new Error(reponse.status === 429 ? "Service limité. Réessayez plus tard." : "Erreur HTTP " + reponse.status + ".");
        }
        let data;
        try { data = await reponse.json(); }
        catch (erreur) {
            if (controleur.signal.aborted) throw erreur;
            throw new Error("Réponse JSON invalide.");
        }
        if (!reponse.ok && !["NoRoute", "NoSegment"].includes(data?.code)) {
            throw new Error("Erreur HTTP " + reponse.status + ".");
        }
        return data;
    } catch (erreur) {
        if (controleur.signal.aborted) {
            throw new Error(controleur.signal.reason === "delai" ? "Délai réseau dépassé." : "Requête annulée.");
        }
        if (erreur instanceof TypeError) {
            journaliser("NETWORK", "warn", "Requête bloquée : réseau, serveur ou CORS.");
            throw new Error("Service inaccessible. Vérifiez le réseau ou réessayez plus tard.");
        }
        throw erreur;
    } finally {
        clearTimeout(minuterie);
    }
}

async function chercher(event) {
    event.preventDefault();
    const saisie = $("adresse").value.trim();
    if (simulation || saisie.length < 3) return;
    const depuisVoix = requeteVocale;
    requeteVocale = false;
    if (performance.now() - derniereRecherche < 1000) {
        texte("statut-recherche", (depuisVoix ? `Entendu « ${saisie} ». ` : "")
            + "Attendez une seconde avant de relancer la recherche.");
        return;
    }
    annulerRecherche();
    derniereRecherche = performance.now();
    const controleur = recherche = new AbortController();
    const url = new URL(IGN);
    url.search = new URLSearchParams({ q: saisie, limit: "5" });
    const urlPOI = new URL(url);
    urlPOI.searchParams.set("index", "poi");
    etatIGN = "En cours";
    texte("statut-recherche", "Recherche IGN…");
    journaliser("GEOCODING", "info", "Recherche IGN d’adresses et de lieux envoyée.");
    try {
        const reponses = await Promise.allSettled([
            recevoirJSON(url, controleur, "GEOCODING"),
            recevoirJSON(urlPOI, controleur, "GEOCODING"),
        ]);
        if (recherche !== controleur) return;
        const candidats = [];
        const erreurs = [];
        reponses.forEach((reponse, index) => {
            if (reponse.status === "rejected") {
                erreurs.push(reponse.reason);
                return;
            }
            if (!Array.isArray(reponse.value?.features)) {
                erreurs.push(new Error("Format IGN inattendu."));
                return;
            }
            for (const resultat of reponse.value.features.slice(0, 5)) {
                const props = resultat?.properties ?? {};
                const nom = typeof props.label === "string" ? props.label.trim()
                    : typeof props.toponym === "string" ? props.toponym.trim()
                        : Array.isArray(props.name) ? String(props.name[0] ?? "").trim() : "";
                const ville = Array.isArray(props.city) ? props.city[0] : props.city;
                const categorie = Array.isArray(props.category) ? props.category[0] : props.category;
                const libelle = [nom, ville && ville !== nom ? ville : "", categorie && !props.label ? categorie : ""]
                    .filter(Boolean).join(" · ");
                const point = resultat?.geometry?.type === "Point" && depuisGeoJSON(resultat.geometry.coordinates);
                if (!point || !libelle) continue;
                candidats.push({ point, libelle, score: Number.isFinite(props.score) ? props.score : 0, index });
            }
        });
        if (erreurs.length === reponses.length) throw erreurs[0];
        const uniques = new Map();
        for (const candidat of candidats.sort((a, b) => b.score - a.score || b.index - a.index)) {
            const cle = `${candidat.point.lat.toFixed(5)},${candidat.point.lng.toFixed(5)},${candidat.libelle.toLocaleLowerCase("fr-FR")}`;
            if (!uniques.has(cle)) uniques.set(cle, candidat);
        }
        const resultats = $("resultats");
        for (const { point, libelle } of [...uniques.values()].slice(0, 5)) {
            const item = document.createElement("li");
            const bouton = document.createElement("button");
            bouton.textContent = libelle;
            bouton.onclick = () => choisirPoint(point, libelle, $("type-point").value, true);
            item.append(bouton);
            resultats.append(item);
        }
        resultats.hidden = !resultats.children.length;
        etatIGN = erreurs.length ? "Réponse partielle" : "Réponse reçue";
        const avertissement = erreurs.length ? " Certains résultats IGN sont indisponibles." : "";
        const retour = (resultats.hidden ? "Aucun résultat IGN." : "Choisissez une destination parmi les adresses et lieux.") + avertissement;
        texte("statut-recherche", depuisVoix ? `Entendu « ${saisie} ». ${retour}` : retour);
        if (erreurs.length) journaliser("GEOCODING", "warn", "Une source IGN est indisponible; résultats partiels conservés.");
        journaliser("GEOCODING", "info", resultats.hidden ? "Aucun résultat." : "Résultats d’adresses et/ou de lieux affichés.");
    } catch (erreur) {
        if (recherche !== controleur) return;
        etatIGN = "En échec";
        texte("statut-recherche", (depuisVoix ? `Entendu « ${saisie} ». ` : "") + "IGN · " + erreur.message);
        journaliser("GEOCODING", "warn", erreur.message);
    } finally {
        if (recherche === controleur) recherche = null;
    }
}

function lancerRechercheVocale() {
    if (simulation) return;
    if (reconnaissanceVoix) {
        try { reconnaissanceVoix.stop(); }
        catch { texte("statut-recherche", "Impossible d’arrêter le micro. Saisissez votre recherche."); }
        return;
    }
    const Constructeur = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (typeof Constructeur !== "function") {
        etatVoix = "Indisponible";
        texte("statut-recherche", "Reconnaissance vocale indisponible dans ce navigateur. Saisissez votre recherche.");
        journaliser("GEOCODING", "warn", "API de reconnaissance vocale indisponible.");
        afficherDiagnostic();
        return;
    }

    let reconnaissance;
    try {
        reconnaissance = new Constructeur();
        reconnaissance.lang = "fr-FR";
        reconnaissance.continuous = false;
        reconnaissance.interimResults = false;
        reconnaissance.maxAlternatives = 1;
        reconnaissanceVoix = reconnaissance;
        etatVoix = "Démarrage";
        definirBoutonVoix(true);
        reconnaissance.onstart = () => {
            if (reconnaissanceVoix !== reconnaissance) return;
            etatVoix = "Écoute active";
            texte("statut-recherche", "Écoute active. Dites une adresse ou un nom de lieu.");
            journaliser("GEOCODING", "info", "Reconnaissance vocale démarrée.");
            afficherDiagnostic();
        };
        reconnaissance.onresult = event => {
            if (reconnaissanceVoix !== reconnaissance) return;
            const texteReconnu = event.results?.[0]?.[0]?.transcript;
            const transcription = typeof texteReconnu === "string" ? texteReconnu.trim() : "";
            if (transcription.length < 3 || transcription.length > 160) {
                etatVoix = "Résultat inutilisable";
                texte("statut-recherche", "Résultat vocal trop court ou trop long. Saisissez votre recherche.");
                return;
            }
            $("adresse").value = transcription;
            requeteVocale = true;
            etatVoix = "Recherche envoyée";
            journaliser("GEOCODING", "info", "Transcription vocale reçue; texte absent des logs.");
            $("recherche").requestSubmit();
        };
        reconnaissance.onerror = event => {
            if (reconnaissanceVoix !== reconnaissance) return;
            const messages = {
                "not-allowed": "Permission du microphone refusée.",
                "service-not-allowed": "Service de reconnaissance vocale refusé ou indisponible.",
                "audio-capture": "Microphone indisponible.",
                "no-speech": "Aucune parole détectée.",
                network: "Réseau vocal indisponible.",
                aborted: "Écoute vocale annulée.",
            };
            const message = messages[event.error] ?? "Erreur de reconnaissance vocale.";
            reconnaissanceVoix = null;
            definirBoutonVoix(false);
            etatVoix = message;
            texte("statut-recherche", message + " Vous pouvez saisir votre recherche.");
            journaliser("GEOCODING", "warn", "Reconnaissance vocale en échec; détail : " + message);
            afficherDiagnostic();
        };
        reconnaissance.onend = () => {
            if (reconnaissanceVoix !== reconnaissance) return;
            reconnaissanceVoix = null;
            definirBoutonVoix(false);
            if (etatVoix === "Écoute active" || etatVoix === "Démarrage") {
                etatVoix = "Écoute terminée";
                texte("statut-recherche", "Écoute terminée sans résultat. Saisissez votre recherche.");
            }
            afficherDiagnostic();
        };
        reconnaissance.start();
        journaliser("GEOCODING", "info", "Demande d’accès au microphone déclenchée par le clic.");
    } catch {
        reconnaissanceVoix = null;
        etatVoix = "Démarrage refusé";
        definirBoutonVoix(false);
        texte("statut-recherche", "Impossible de démarrer le microphone. Vérifiez la permission ou saisissez votre recherche.");
        journaliser("GEOCODING", "warn", "Démarrage de la reconnaissance vocale refusé.");
        afficherDiagnostic();
    }
}

function arreterRechercheVocale() {
    const reconnaissance = reconnaissanceVoix;
    reconnaissanceVoix = null;
    if (!reconnaissance) return;
    reconnaissance.onstart = reconnaissance.onresult = reconnaissance.onerror = reconnaissance.onend = null;
    try { reconnaissance.abort(); } catch { /* Le navigateur a peut-être déjà arrêté le micro. */ }
    etatVoix = "Inactif";
    definirBoutonVoix(false);
}

async function calculer() {
    const points = pointsDemandes();
    if (points.length < 2 || !destination || routage || simulation) return;
    if (performance.now() - derniereRoute < 1000) {
        texte("statut-trajet", "Attendez une seconde avant de recalculer.");
        return;
    }
    if (points.some((point, index) => index > 0 && distance(points[index - 1], point) < 1)) {
        texte("statut-trajet", "Deux points successifs du trajet sont confondus.");
        return;
    }
    derniereRoute = performance.now();
    annoncesNavigation.reinitialiser();
    const coord = p => [p.lng.toFixed(6), p.lat.toFixed(6)].join(",");
    const url = ROUTAGE + points.map(coord).join(";") + "?overview=full&steps=true&geometries=geojson";
    const controleur = routage = new AbortController();
    etatOSRM = "En cours";
    texte("statut-trajet", "Calcul de l’itinéraire piéton…");
    actualiser();
    journaliser("ROUTING", "info", "Requête FOSSGIS piétonne envoyée.");
    try {
        const data = await recevoirJSON(url, controleur, "ROUTING");
        if (routage !== controleur) return;
        const nouveau = analyserRoutePietonne(data, points);
        const description = decrireTrajet(nouveau.points);
        if (!description.segments.length) throw new Error("Itinéraire piéton trop court.");
        etatOSRM = "Itinéraire reçu";
        afficherTrajet({ ...description, distance: nouveau.distance, duree: nouveau.duree,
            instructions: nouveau.instructions });
        annoncesNavigation.annoncer("itineraire-" + (++numeroAnnonceTrajet), "Itinéraire piéton calculé.");
        journaliser("ROUTING", "info", "Itinéraire piéton affiché.");
    } catch (erreur) {
        if (routage !== controleur) return;
        etatOSRM = "En échec";
        texte("statut-trajet", erreur.message + (trajet ? " Itinéraire précédent conservé." : ""));
        journaliser("ROUTING", "warn", erreur.message);
    } finally {
        if (routage === controleur) {
            routage = null;
            actualiser();
        }
    }
}

function guidage() {
    visee = null;
    if (!mesureUtile() || !destination) {
        annoncesNavigation.etat("deviation", false);
        annoncesNavigation.etat("approche", false);
        annoncesNavigation.etat("arrivee", false);
        texte("indication", "Une position récente et précise et une destination sont nécessaires.");
        return;
    }
    let cible = destination;
    let message = "Cap direct vers la destination · à vol d’oiseau.";
    let restant = distance(position, destination);
    let horsTrajet = false;
    if (trajet) {
        const estimation = progression(position, trajet, progres);
        horsTrajet = estimation.ecart > Math.max(25, position.accuracy + 10);
        const evolution = mettreAJourProgression(progres, estimation, position.accuracy,
            progressionEnAttente, position.timestamp);
        if (evolution.confirmationExpiree) {
            journaliser("NAVIGATION", "warn", "Confirmation GPS périmée ou non chronologique réinitialisée.", 5000);
        }
        progressionEnAttente = evolution.enAttente;
        const attenteRetour = progressionEnAttente && progressionEnAttente.metres < progres;
        if (!horsTrajet) {
            if (evolution.metres !== progres) journaliser("NAVIGATION", "debug", "Progression du trajet mise à jour.", 5000);
            if (evolution.action === "confirmation-requise") {
                journaliser("NAVIGATION", "debug", attenteRetour
                    ? "Retour détecté; attente d’une seconde mesure GPS."
                    : "Saut GPS détecté; attente d’une seconde mesure GPS.", 5000);
            }
            progres = evolution.metres;
        } else {
            progressionEnAttente = null;
            journaliser("NAVIGATION", "warn", "Position écartée du trajet calculé.", 10000);
        }
        restant = Math.max(0, trajet.longueur - progres);
        cible = pointSurTrajet(trajet, horsTrajet ? progres : progres + 15);
        message = horsTrajet ? "Écart au tracé. Vérifiez la carte ou recalculez l’itinéraire."
            : progressionEnAttente ? attenteRetour
                ? "Retour détecté. Attente d’une seconde mesure GPS avant d’actualiser le guidage."
                : "Saut GPS détecté. Attente d’une seconde mesure avant de déplacer le guidage."
                : `${Math.round(restant)} m environ le long du tracé.`;
        const ecartFinal = distanceFinTrajet(trajet, destination);
        if (!horsTrajet && !progressionEnAttente && restant <= 15 && ecartFinal > 15) {
            cible = null;
            message = `Fin du trajet calculé. Destination à ${formaterDistance(ecartFinal)} à vol d’oiseau; aucun chemin piéton n’est vérifié pour ce dernier segment.`;
        }
    }
    const proche = distance(position, destination) <= 20
        && position.accuracy <= MAX_PRECISION_ARRIVEE && (!trajet || (!horsTrajet && restant <= 25));
    const approche = distance(position, destination) <= 75 && !proche
        && position.accuracy <= MAX_PRECISION_ARRIVEE && (!trajet || (!horsTrajet && restant <= 90));
    annoncesNavigation.etat("deviation", horsTrajet, "Vous vous écartez de l’itinéraire.");
    annoncesNavigation.etat("approche", approche, "Vous approchez de votre destination.");
    annoncesNavigation.etat("arrivee", proche, "Arrivée probable. Vérifiez la destination autour de vous.");
    if (proche && !arrivee) journaliser("NAVIGATION", "info", "Arrivée probable.");
    arrivee = proche;
    if (!proche && !horsTrajet && !progressionEnAttente && cible) visee = direction(position, cible);
    texte("indication", proche ? "Arrivée probable. Vérifiez la destination autour de vous." : message);
}

function afficherDirection() {
    const capActuel = simulation || Date.now() - dateCap < 5000 ? cap : null;
    const relatif = visee !== null && capActuel !== null ? angleRelatif(visee, capActuel) : null;
    const info = visee === null ? "Direction indisponible."
        : `Cap cible ${Math.round(visee) % 360}°` + (relatif === null ? " · cap du téléphone indisponible"
            : ` · téléphone ${Math.round(capActuel) % 360}°`);
    texte("direction", info);
    const fleche = $("fleche");
    fleche.classList.toggle("inactive", relatif === null);
    fleche.style.transform = "rotate(" + (relatif ?? 0) + "deg)";
    ar.angle(relatif);
    const etat = ar.etat();
    if (etat) {
        texte("titre-ar", simulation ? "Vue AR · simulation" : "Vue AR");
        texte("etat-ar", etat.camera + " · " + etat.rendu);
        texte("indication-ar", info + " · " + $("indication").textContent
            + (simulation ? "" : " Tenez le téléphone redressé, écran face à vous."));
        $("fleche-ar").hidden = !etat.secours || relatif === null;
        $("fleche-ar").style.transform = fleche.style.transform;
    }
}

function actualiser() {
    const precision = position ? ` · Précision ${Math.round(position.accuracy)} m` : "";
    const limite = !position || simulation ? ""
        : suivi === null ? " · Suivi arrêté"
            : agePosition() > MAX_AGE ? " · Position trop ancienne; redémarrez le GPS"
                : position.accuracy > MAX_PRECISION ? " · Précision insuffisante pour le guidage" : "";
    texte("statut-gps", gps + precision + limite);
    $("demarrer").disabled = simulation || suivi !== null;
    $("arreter").disabled = suivi === null;
    $("recentrer").disabled = !carte || !position;
    $("depart-gps").disabled = !position || simulation;
    $("options-gps").hidden = !position || simulation;
    $("calculer").disabled = simulation || pointsDemandes().length < 2 || !destination || !!routage;
    texte("calculer", trajet ? "Recalculer l’itinéraire" : "Calculer l’itinéraire");
    $("demo").disabled = transitionSimulation;
    texte("demo", simulation ? "Quitter la simulation" : "Simuler un trajet");
    $("bandeau-simulation").hidden = !simulation;
    $("quitter-simulation").disabled = transitionSimulation;
    texte("orientation", etatCapteur === "écoute" ? "Désactiver la boussole" : "Activer la boussole");
    $("orientation").disabled = simulation || !isSecureContext || !window.DeviceOrientationEvent
        || etatCapteur === "permission";
    $("ouvrir-ar").disabled = simulation || !isSecureContext || !navigator.mediaDevices?.getUserMedia;
    texte("statut-orientation", orientation);
    guidage();
    afficherDirection();
    if ($("diagnostic").open) afficherDiagnostic();
}

function lireOrientation(event) {
    if (Date.now() - dateCap < 80) return;
    const valeur = capAppareil(event, screen.orientation?.angle ?? window.orientation ?? 0);
    if (valeur === null) return;
    cap = valeur;
    dateCap = Date.now();
    orientation = "Boussole active.";
    journaliser("ORIENTATION", "debug", "Cap absolu reçu.", 10000);
    afficherDirection();
}

async function activerOrientation() {
    if (simulation || ["écoute", "permission"].includes(etatCapteur)) return;
    if (!isSecureContext || !window.DeviceOrientationEvent) {
        orientation = "Capteurs d’orientation indisponibles.";
        journaliser("ORIENTATION", "warn", orientation);
        actualiser();
        return;
    }
    const generation = ++generationCapteur;
    etatCapteur = "permission";
    orientation = "Activation de la boussole…";
    journaliser("ORIENTATION", "info", "Activation des capteurs demandée.");
    actualiser();
    try {
        const autoriser = window.DeviceOrientationEvent.requestPermission;
        if (typeof autoriser === "function" && await autoriser.call(window.DeviceOrientationEvent, true) !== "granted") {
            throw new Error("refus");
        }
        if (generation !== generationCapteur) return;
        etatCapteur = "écoute";
        orientation = "En attente d’un cap absolu.";
        dateCap = Date.now();
        window.addEventListener("deviceorientationabsolute", lireOrientation);
        window.addEventListener("deviceorientation", lireOrientation);
        journaliser("ORIENTATION", "info", "Écoute des capteurs démarrée.");
    } catch {
        if (generation !== generationCapteur) return;
        etatCapteur = "refus";
        orientation = "Boussole refusée ou inaccessible.";
        journaliser("ORIENTATION", "warn", orientation);
    }
    actualiser();
}

function arreterOrientation() {
    if (etatCapteur !== "inactif") journaliser("ORIENTATION", "info", "Écoute des capteurs arrêtée.");
    generationCapteur++;
    window.removeEventListener("deviceorientationabsolute", lireOrientation);
    window.removeEventListener("deviceorientation", lireOrientation);
    etatCapteur = "inactif";
    orientation = "Boussole inactive.";
    cap = null;
    dateCap = 0;
}

function positionDemo(horodatage = Date.now()) {
    if (!trajet) return;
    const point = pointSurTrajet(trajet, metresDemo);
    position = { ...point, accuracy: 5, timestamp: horodatage };
    if ($("mode-cap-demo").value === "automatique") {
        cap = direction(point, pointSurTrajet(trajet, Math.min(trajet.longueur, metresDemo + 15))) ?? cap;
    }
    dessinerPosition();
    texte("temps-demo", `Temps de simulation : ${formaterDuree(secondesSimulation)} · Estimation de marche : ${formaterDuree(trajet.duree)}`);
    actualiser();
}

function jouerDemo() {
    if (minuterieDemo !== null || !trajet || metresDemo >= trajet.longueur) return;
    texte("pause-demo", "Pause");
    dernierTempsDemo = performance.now();
    minuterieDemo = setInterval(() => {
        const maintenant = performance.now();
        const secondes = Math.max(0, (maintenant - dernierTempsDemo) / 1000);
        dernierTempsDemo = maintenant;
        secondesSimulation += secondes;
        metresDemo = Math.min(trajet.longueur, metresDemo + secondes * 1.3 * Number($("vitesse-demo").value));
        positionDemo();
        if (metresDemo >= trajet.longueur) pauseDemo();
    }, 250);
}

function pauseDemo() {
    clearInterval(minuterieDemo);
    minuterieDemo = null;
    texte("pause-demo", "Reprendre");
    $("pause-demo").disabled = Boolean(trajet && metresDemo >= trajet.longueur);
}

function rejouer() {
    pauseDemo();
    metresDemo = 0;
    secondesSimulation = 0;
    progres = 0;
    progressionEnAttente = null;
    arrivee = false;
    $("pause-demo").disabled = false;
    positionDemo();
    jouerDemo();
}

async function basculerDemo() {
    if (transitionSimulation) return;
    transitionSimulation = true;
    $("demo").disabled = true;
    try {
        if (!simulation) {
            const routePlanifiee = !routage && trajet?.points?.length > 1 ? trajet : null;
            if (!routePlanifiee && !DEMO) {
                try {
                    const { ITINERAIRE_DEMO } = await import("./demo-route.mjs");
                    DEMO = { ...decrireTrajet(ITINERAIRE_DEMO.points), distance: ITINERAIRE_DEMO.distance,
                        duree: ITINERAIRE_DEMO.duree, instructions: ITINERAIRE_DEMO.instructions,
                        jalons: ITINERAIRE_DEMO.jalons, labels: ITINERAIRE_DEMO.labels, attribution: ITINERAIRE_DEMO.attribution };
                } catch {
                    texte("statut-demo", "Simulation indisponible : la route locale de repli n’a pas pu être chargée.");
                    return;
                }
            }
            const vueCarteAvantDemo = carte ? await carte.state() : null;
            etatAvantDemo = { position, pointDepart, etapes, destination, trajet, progres,
                progressionEnAttente, arrivee, gps, etatOSRM };
            etatAvantDemo.vueCarte = vueCarteAvantDemo;
            if (suivi !== null) arreterGPS("GPS arrêté pendant la simulation; il ne redémarrera pas automatiquement.");
            arreterRechercheVocale();
            ar.fermer();
            arreterOrientation();
            annulerRecherche();
            annulerRoutage();
            clearTimeout(minuterieRecalculEtape);
            simulation = true;
            gpsMesureValide = false;
            gps = "Position simulée · aucun capteur GPS utilisé";
            cap = Number($("cap-demo").value);
            metresDemo = 0;
            secondesSimulation = 0;
            $("mode").classList.add("simulation");
            texte("mode", "Simulation");
            $("commandes-demo").hidden = false;
            for (const id of ["adresse", "chercher", "voix", "orientation", "type-point"]) $(id).disabled = true;
            if (routePlanifiee) {
                trajet = { ...routePlanifiee, ...decrireTrajet(routePlanifiee.points),
                    distance: routePlanifiee.distance, duree: routePlanifiee.duree,
                    instructions: routePlanifiee.instructions ?? [], fictif: false };
                texte("statut-demo", "Simulation du trajet piéton calculé. La position suit sa géométrie OSRM; aucune nouvelle requête n’est envoyée.");
                texte("demo-attribution", "Géométrie et consignes de l’itinéraire calculé; vitesse de base 1,3 m/s, modifiable ci-dessous.");
            } else {
                pointDepart = { ...DEMO.jalons[0], role: "depart", nom: DEMO.labels[0] };
                etapes = DEMO.jalons.slice(1, -1).map(point => ({ ...point, role: "etape", id: ++sequenceEtape }));
                destination = { ...DEMO.jalons.at(-1), role: "destination", nom: DEMO.labels.at(-1) };
                position = null;
                trajet = { ...decrireTrajet(DEMO.points), distance: DEMO.distance, duree: DEMO.duree,
                    instructions: DEMO.instructions, fictif: true };
                texte("statut-demo", "Aucun itinéraire calculé : exemple local de Nice utilisé. Cette simulation ne représente pas votre destination.");
                texte("demo-attribution", `${DEMO.attribution} Fixture hors ligne; aucun GPS ni appel de routage n’est utilisé.`);
            }
            afficherPoints();
            afficherTrajet(trajet, trajet.fictif);
            rejouer();
        } else {
            pauseDemo();
            simulation = false;
            $("mode").classList.remove("simulation");
            texte("mode", "Mode réel");
            $("commandes-demo").hidden = true;
            for (const id of ["adresse", "chercher", "voix", "orientation", "type-point"]) $(id).disabled = false;
            const etat = etatAvantDemo;
            etatAvantDemo = null;
            pointDepart = etat?.pointDepart ?? null;
            etapes = etat?.etapes ?? [];
            destination = etat?.destination ?? null;
            position = etat?.position ?? null;
            trajet = null;
            progres = etat?.progres ?? 0;
            progressionEnAttente = etat?.progressionEnAttente ?? null;
            arrivee = etat?.arrivee ?? false;
            gpsMesureValide = false;
            gps = etat?.gps === "GPS inactif." ? etat.gps : "GPS arrêté à la sortie de la simulation; redémarrez-le manuellement.";
            etatOSRM = etat?.etatOSRM ?? etatOSRM;
            metresDemo = 0;
            secondesSimulation = 0;
            afficherPoints();
            if (etat?.trajet) afficherTrajet(etat.trajet);
            else effacerTrajet();
            carte?.setPosition(position);
            if (!etat?.trajet && Number.isFinite(etat?.vueCarte?.zoom)
                && Number.isFinite(etat.vueCarte.centre?.lat) && Number.isFinite(etat.vueCarte.centre?.lng)) {
                carte?.setView(etat.vueCarte.centre, etat.vueCarte.zoom);
            }
            texte("statut-planification", "État du trajet restauré. Le GPS et les capteurs restent arrêtés; redémarrez-les manuellement.");
        }
        journaliser("NAVIGATION", "info", simulation ? "Simulation démarrée sur la géométrie du trajet planifié ou la fixture locale." : "Plan antérieur restauré; aucun capteur redémarré.");
    } finally {
        transitionSimulation = false;
        actualiser();
    }
}

function afficherDiagnostic() {
    const capRecent = simulation || Date.now() - dateCap < 5000 ? cap : null;
    const formater = valeur => valeur === null ? "—" : Math.round(valeur) + "°";
    const infos = {
        Mode: simulation ? "Simulation" : "Réel",
        GPS: $("statut-gps").textContent,
        Capteurs: (window.DeviceOrientationEvent ? "API disponible" : "API absente") + " · " + etatCapteur,
        "Âge GPS": position ? `${Math.max(0, Math.round(agePosition() / 1000))} s` : "Aucune mesure",
        "Cap téléphone": formater(capRecent),
        "Cap cible": formater(visee),
        "Angle relatif": formater(visee === null || capRecent === null ? null : angleRelatif(visee, capRecent)),
        Caméra: ar.diagnosticCamera(),
        Voix: `${(window.SpeechRecognition || window.webkitSpeechRecognition) ? "API disponible" : "API absente"} · ${etatVoix}`,
        API: `GPS ${navigator.geolocation ? "disponible" : "absent"} · Caméra ${navigator.mediaDevices?.getUserMedia ? "disponible" : "absente"} · ${isSecureContext ? "contexte sécurisé" : "contexte non sécurisé"}`,
        Services: `IGN : ${etatIGN} · OSRM/FOSSGIS : ${etatOSRM} · OSM : ${etatCarte}`,
        "Annonces de navigation": annoncesNavigation.disponible
            ? (annoncesNavigation.active ? "Activées" : "Désactivées") : "SpeechSynthesis indisponible",
        "Dernière erreur": historique.findLast(entree => / (WARN|ERROR) /.test(entree)) ?? "—",
    };
    $("etat-diagnostic").replaceChildren(...Object.entries(infos).flatMap(([label, valeur]) => {
        const dt = document.createElement("dt");
        const dd = document.createElement("dd");
        dt.textContent = label;
        dd.textContent = valeur;
        return [dt, dd];
    }));
}

function connexion() {
    $("connexion").hidden = navigator.onLine;
    journaliser("NETWORK", navigator.onLine ? "info" : "warn",
        navigator.onLine ? "Navigateur en ligne." : "Navigateur hors connexion.");
}

let demandeVueCarte = 0;
$("vue-carte").addEventListener("change", async () => {
    if (!carte) return;
    const demande = ++demandeVueCarte;
    const mode = $("vue-carte").value;
    const disponible = await carte.setMode(mode);
    if (demande !== demandeVueCarte) return;
    if (!disponible) {
        definirVuesCarte(carte.moteur);
        texte("statut-carte", "Cette vue est indisponible. Le plan est conservé.");
    } else {
        const messages = {
            plan: "Plan OSM. Le trajet, les points et la position restent visibles.",
            satellite: "Photographies aériennes IGN en France métropolitaine. Hors couverture, le plan reste visible.",
            hybride: "Orthophoto IGN et noms de lieux en France métropolitaine. Hors couverture, le plan reste visible.",
            relief: "Relief du terrain IGN superposé aux rues du plan OSM. Disponible en France métropolitaine.",
            "3d": "Vue inclinée expérimentale. Le plan 2D reste disponible.",
        };
        texte("statut-carte", messages[mode] ?? "Fond de carte changé.");
    }
});

$("agrandir-carte").addEventListener("click", () => {
    definirCarteAgrandie(!document.body.classList.contains("carte-agrandie"));
});
document.addEventListener("keydown", event => {
    if (event.key === "Escape" && document.body.classList.contains("carte-agrandie")) {
        event.preventDefault();
        definirCarteAgrandie(false);
        $("agrandir-carte").focus();
    }
});

$("recherche").addEventListener("submit", chercher);
$("adresse").addEventListener("input", () => { requeteVocale = false; annulerRecherche(); });
$("voix").onclick = lancerRechercheVocale;
if (modeTest) {
    $("options-avancees").open = true;
    $("demo").disabled = false;
    texte("demo", "Lancer la démonstration");
    texte("statut-demo", "Simulation locale active uniquement pour les vérifications automatisées.");
}
$("annonces-vocales").disabled = !annoncesNavigation.disponible;
$("annonces-vocales").onclick = () => {
    const active = !annoncesNavigation.active;
    annoncesNavigation.activer(active);
    $("annonces-vocales").setAttribute("aria-pressed", String(active));
    texte("annonces-vocales", active ? "Désactiver les annonces vocales" : "Activer les annonces vocales");
    texte("annonces-statut", active ? "Annonces activées. Les annonces répétitives sont limitées." : "Annonces désactivées.");
    journaliser("NAVIGATION", "info", active ? "Annonces vocales activées." : "Annonces vocales désactivées.");
    afficherDiagnostic();
};
$("demarrer").onclick = demarrerGPS;
$("arreter").onclick = () => arreterGPS();
$("recentrer").onclick = () => { if (position) carte?.setView(position, 16); };
$("depart-gps").onclick = choisirPositionGPSCommeDepart;
$("calculer").onclick = calculer;
$("demo").onclick = basculerDemo;
$("quitter-simulation").onclick = basculerDemo;
$("orientation").onclick = () => {
    if (etatCapteur === "écoute") {
        arreterOrientation();
        actualiser();
    } else {
        void activerOrientation();
    }
};
$("ouvrir-ar").onclick = () => ar.ouvrir(simulation);
$("pause-demo").onclick = () => minuterieDemo === null ? jouerDemo() : pauseDemo();
$("rejouer").onclick = rejouer;
$("mode-cap-demo").onchange = () => {
    const manuel = $("mode-cap-demo").value === "manuel";
    $("cap-demo").hidden = !manuel;
    $("libelle-cap-demo").hidden = !manuel;
    if (!manuel && simulation) positionDemo();
};
$("cap-demo").oninput = () => { cap = Number($("cap-demo").value); afficherDirection(); };
$("fermer-ar").onclick = ar.fermer;
$("diagnostic").addEventListener("toggle", () => {
    if (!$("diagnostic").open) return;
    afficherDiagnostic();
    texte("journal", historique.slice(-20).join("\n"));
});
$("activer-logs").onchange = () => {
    if (!$("activer-logs").checked) {
        historique.length = 0;
        derniereTrace.clear();
        texte("journal", "");
    }
    afficherDiagnostic();
};
$("copier").onclick = async () => {
    try {
        if (!historique.length) return texte("copie", "Aucun log à copier.");
        await navigator.clipboard.writeText(historique.join("\n"));
        texte("copie", "Logs copiés.");
    } catch {
        texte("copie", "Copie indisponible. Sélectionnez les logs affichés.");
    }
};
window.addEventListener("online", connexion);
window.addEventListener("offline", connexion);
window.addEventListener("error", event => {
    if (event instanceof ErrorEvent) journaliser("ERROR", "error", "Erreur JavaScript inattendue.");
});
window.addEventListener("unhandledrejection", () => journaliser("ERROR", "error", "Promesse rejetée sans gestion."));
window.addEventListener("pagehide", () => {
    annoncesNavigation.desactiver();
    arreterRechercheVocale();
    ar.fermer();
    if (!simulation) arreterGPS();
    arreterOrientation();
    annulerRecherche();
    annulerRoutage();
    pauseDemo();
});
let minuterieActualisation = null;
function demarrerActualisation() {
    if (minuterieActualisation === null) minuterieActualisation = setInterval(actualiser, 1000);
}
function arreterActualisation() {
    clearInterval(minuterieActualisation);
    minuterieActualisation = null;
}
function gererVisibiliteApplication() {
    if (document.hidden) {
        arreterActualisation();
        if (minuterieDemo !== null) pauseDemo();
    } else {
        demarrerActualisation();
    }
}
window.addEventListener("pagehide", arreterActualisation);
window.addEventListener("pageshow", demarrerActualisation);
document.addEventListener("visibilitychange", gererVisibiliteApplication);
importerDestinationDepuisURL();
initialiserCarte();
connexion();
actualiser();
demarrerActualisation();
journaliser("INIT", "info", "AR Navigator initialisé.");
