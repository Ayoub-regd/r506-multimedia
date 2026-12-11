import {
    angleRelatif, capAppareil, decrireTrajet, depuisGeoJSON, direction, distance,
    distanceFinTrajet, mettreAJourProgression, pointSurTrajet, pointValide, progression,
} from "./navigation.mjs";
import { preparerAR } from "./ar.js";
import { creerAnnonces } from "./annonces.mjs";

const $ = id => document.getElementById(id);
const texte = (id, message) => { if ($(id).textContent !== message) $(id).textContent = message; };
const NICE = { lat: 43.700, lng: 7.266 };
const IGN = "https://data.geopf.fr/geocodage/search";
const ROUTAGE = "https://routing.openstreetmap.de/routed-foot/route/v1/driving/";
const MAX_AGE = 20000;
const MAX_PRECISION = 60;
const MAX_PRECISION_ARRIVEE = 25;
const DEMO = decrireTrajet([
    { lat: 43.6973, lng: 7.2706 }, { lat: 43.69755, lng: 7.27125 },
    { lat: 43.69704, lng: 7.27175 }, { lat: 43.69668, lng: 7.27235 },
]);
let carte, repere, cercle, marqueurDestination, ligne;
let position = null;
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

function initialiserCarte() {
    if (!window.L || !$("leaflet-css").sheet) {
        etatCarte = "Leaflet indisponible";
        texte("statut-carte", "Carte indisponible. La recherche et le guidage restent accessibles.");
        journaliser("MAP", "error", "Leaflet indisponible.");
        return;
    }
    carte = L.map("carte").setView(NICE, 13);
    const fond = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    });
    let erreurTuiles = false;
    fond.on("loading", () => { erreurTuiles = false; });
    fond.on("tileerror", () => {
        erreurTuiles = true;
        etatCarte = "Tuiles indisponibles";
        texte("statut-carte", "Le fond de carte est partiellement ou totalement indisponible.");
        journaliser("MAP", "warn", "Chargement de tuiles en échec.", 10000);
    });
    fond.on("load", () => {
        if (erreurTuiles) return;
        etatCarte = "Tuiles chargées";
        texte("statut-carte", "");
    });
    fond.addTo(carte);
    carte.on("click", ({ latlng }) => {
        if (!simulation) choisirDestination(latlng.wrap(), "Point sélectionné sur la carte");
    });
    journaliser("MAP", "info", "Carte Leaflet initialisée.");
}

function dessinerPosition() {
    if (!carte || !position) return;
    if (!repere) {
        cercle = L.circle(position, { color: "#007d73", weight: 1, interactive: false }).addTo(carte);
        repere = L.circleMarker(position, {
            radius: 7, color: "white", weight: 2, fillColor: "#006451", fillOpacity: 1, interactive: false,
        }).addTo(carte);
    }
    cercle.setLatLng(position).setRadius(position.accuracy);
    repere.setLatLng(position);
}

function choisirDestination(point, nom, centrer = false) {
    if (!pointValide(point)) return;
    annulerRecherche();
    annulerRoutage();
    annoncesNavigation.reinitialiser();
    effacerTrajet();
    destination = { lat: point.lat, lng: point.lng, nom };
    if (carte) {
        marqueurDestination ??= L.marker(point, { alt: "Destination", interactive: false, keyboard: false }).addTo(carte);
        marqueurDestination.setLatLng(point);
        if (centrer) carte.setView(point, 16);
    }
    texte("destination", nom);
    texte("statut-trajet", "Destination choisie. Calculez l’itinéraire piéton.");
    journaliser("NAVIGATION", "info", "Destination sélectionnée.");
    actualiser();
}

function effacerTrajet() {
    ligne?.remove();
    ligne = null;
    trajet = null;
    progres = 0;
    progressionEnAttente = null;
    arrivee = false;
    $("resume-trajet").hidden = true;
    $("fin-trajet").hidden = true;
    texte("fin-trajet", "");
}

function afficherTrajet(data, fictif = false) {
    effacerTrajet();
    trajet = data;
    if (carte) {
        ligne = L.polyline(data.points, { color: "#006dba", weight: 5, dashArray: fictif ? "8 7" : null, interactive: false }).addTo(carte);
        carte.fitBounds(ligne.getBounds(), { padding: [24, 24], maxZoom: 17 });
    }
    const longueur = formaterDistance(data.distance);
    const duree = Math.max(1, Math.round(data.duree / 60)) + " min";
    texte("statut-trajet", fictif ? "Tracé fictif" : "Itinéraire piéton · OSRM/FOSSGIS");
    texte("resume-trajet", longueur + " · Durée estimée " + duree);
    $("resume-trajet").hidden = false;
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
                arreterGPS("Géolocalisation refusée. Vérifiez les permissions du site.");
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
        gps = refus ? "Géolocalisation refusée. Vérifiez les permissions du site."
            : "Impossible de démarrer le suivi GPS.";
        journaliser("GPS", refus ? "warn" : "error", gps);
        actualiser();
        return;
    }
    suivi = identifiant;
    journaliser("GPS", "info", "Suivi demandé.");
    actualiser();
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
    if (performance.now() - derniereRecherche < 1000) {
        texte("statut-recherche", "Attendez une seconde avant de relancer la recherche.");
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
            bouton.onclick = () => choisirDestination(point, libelle, true);
            item.append(bouton);
            resultats.append(item);
        }
        resultats.hidden = !resultats.children.length;
        etatIGN = erreurs.length ? "Réponse partielle" : "Réponse reçue";
        const avertissement = erreurs.length ? " Certains résultats IGN sont indisponibles." : "";
        texte("statut-recherche", (resultats.hidden ? "Aucun résultat IGN." : "Choisissez une destination parmi les adresses et lieux.") + avertissement);
        if (erreurs.length) journaliser("GEOCODING", "warn", "Une source IGN est indisponible; résultats partiels conservés.");
        journaliser("GEOCODING", "info", resultats.hidden ? "Aucun résultat." : "Résultats d’adresses et/ou de lieux affichés.");
    } catch (erreur) {
        if (recherche !== controleur) return;
        etatIGN = "En échec";
        texte("statut-recherche", "IGN · " + erreur.message);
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
        texte("voix", "Arrêter l’écoute");
        $("voix").setAttribute("aria-pressed", "true");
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
            texte("voix", "Recherche vocale");
            $("voix").setAttribute("aria-pressed", "false");
            etatVoix = message;
            texte("statut-recherche", message + " Vous pouvez saisir votre recherche.");
            journaliser("GEOCODING", "warn", "Reconnaissance vocale en échec; détail : " + message);
            afficherDiagnostic();
        };
        reconnaissance.onend = () => {
            if (reconnaissanceVoix !== reconnaissance) return;
            reconnaissanceVoix = null;
            texte("voix", "Recherche vocale");
            $("voix").setAttribute("aria-pressed", "false");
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
        texte("voix", "Recherche vocale");
        $("voix").setAttribute("aria-pressed", "false");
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
    texte("voix", "Recherche vocale");
    $("voix").setAttribute("aria-pressed", "false");
}

async function calculer() {
    if (!mesureUtile() || !destination || routage || simulation) return;
    if (performance.now() - derniereRoute < 1000) {
        texte("statut-trajet", "Attendez une seconde avant de recalculer.");
        return;
    }
    if (distance(position, destination) < 1) {
        texte("statut-trajet", "Départ et destination confondus.");
        return;
    }
    derniereRoute = performance.now();
    annoncesNavigation.reinitialiser();
    const coord = p => [p.lng.toFixed(6), p.lat.toFixed(6)].join(",");
    const url = ROUTAGE + coord(position) + ";" + coord(destination) + "?overview=full&steps=true&geometries=geojson";
    const controleur = routage = new AbortController();
    etatOSRM = "En cours";
    texte("statut-trajet", "Calcul de l’itinéraire piéton…");
    actualiser();
    journaliser("ROUTING", "info", "Requête FOSSGIS piétonne envoyée.");
    try {
        const data = await recevoirJSON(url, controleur, "ROUTING");
        if (routage !== controleur) return;
        if (["NoRoute", "NoSegment"].includes(data?.code)) throw new Error("Aucun itinéraire piéton trouvé.");
        const route = data?.code === "Ok" ? data.routes?.[0] : null;
        const coords = route?.geometry?.type === "LineString" && route.geometry.coordinates;
        const points = Array.isArray(coords) ? coords.map(depuisGeoJSON) : [];
        if (points.length < 2 || points.some(p => !p) || !Number.isFinite(route.distance)
            || !Number.isFinite(route.duration) || route.distance < 0 || route.duration < 0) {
            throw new Error("Format d’itinéraire inattendu.");
        }
        const nouveau = decrireTrajet(points);
        if (!nouveau.segments.length) throw new Error("Itinéraire piéton trop court.");
        etatOSRM = "Itinéraire reçu";
        afficherTrajet({ ...nouveau, distance: route.distance, duree: route.duration });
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
    const limite = !position || simulation || suivi === null ? ""
        : agePosition() > MAX_AGE ? " · Mesure ancienne" : position.accuracy > MAX_PRECISION ? " · Mesure imprécise" : "";
    texte("statut-gps", gps + precision + limite);
    $("demarrer").disabled = simulation || suivi !== null;
    $("arreter").disabled = suivi === null;
    $("recentrer").disabled = !carte || !position;
    $("calculer").disabled = simulation || !mesureUtile() || !destination || !!routage;
    texte("calculer", trajet ? "Recalculer l’itinéraire" : "Calculer l’itinéraire");
    const attenteCap = etatCapteur === "écoute" && Date.now() - dateCap >= 5000;
    const boussoleActive = ["écoute", "permission"].includes(etatCapteur);
    texte("orientation", boussoleActive ? "Arrêter la boussole" : "Activer la boussole");
    texte("statut-orientation", simulation ? "Cap du téléphone simulé." : attenteCap
        ? "Cap absolu indisponible. Redressez le téléphone ou vérifiez les capteurs." : orientation);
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

function positionDemo() {
    position = { ...pointSurTrajet(DEMO, metresDemo), accuracy: 5, timestamp: Date.now() };
    dessinerPosition();
    actualiser();
}

function jouerDemo() {
    if (minuterieDemo !== null || metresDemo >= DEMO.longueur) return;
    texte("pause-demo", "Pause");
    minuterieDemo = setInterval(() => {
        metresDemo = Math.min(DEMO.longueur, metresDemo + 8);
        positionDemo();
        if (metresDemo >= DEMO.longueur) pauseDemo();
    }, 400);
}

function pauseDemo() {
    clearInterval(minuterieDemo);
    minuterieDemo = null;
    texte("pause-demo", "Reprendre");
    $("pause-demo").disabled = metresDemo >= DEMO.longueur;
}

function rejouer() {
    pauseDemo();
    metresDemo = 0;
    progres = 0;
    progressionEnAttente = null;
    arrivee = false;
    $("pause-demo").disabled = false;
    positionDemo();
    jouerDemo();
}

function basculerDemo() {
    arreterRechercheVocale();
    ar.fermer();
    arreterGPS();
    arreterOrientation();
    annulerRecherche();
    annulerRoutage();
    effacerTrajet();
    for (const couche of [repere, cercle, marqueurDestination]) couche?.remove();
    repere = cercle = marqueurDestination = position = destination = null;
    simulation = !simulation;
    $("mode").classList.toggle("simulation", simulation);
    texte("mode", simulation ? "Simulation" : "Mode réel");
    texte("demo", simulation ? "Quitter la démonstration" : "Lancer la démonstration");
    $("commandes-demo").hidden = !simulation;
    for (const id of ["adresse", "chercher", "voix", "orientation"]) $(id).disabled = simulation;
    if (simulation) {
        gps = "Position GPS simulée";
        cap = Number($("cap-demo").value);
        choisirDestination(DEMO.points.at(-1), "Destination fictive · Nice");
        afficherTrajet({ ...DEMO, distance: DEMO.longueur, duree: DEMO.longueur / 1.3 }, true);
        rejouer();
    } else {
        pauseDemo();
        carte?.setView(NICE, 13);
        texte("destination", "Touchez la carte ou choisissez un résultat.");
        texte("statut-trajet", "Choisissez une destination et démarrez le GPS.");
    }
    journaliser("NAVIGATION", "info", simulation ? "Mode simulation démarré." : "Mode réel restauré.");
    actualiser();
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

$("recherche").addEventListener("submit", chercher);
$("adresse").addEventListener("input", annulerRecherche);
$("voix").onclick = lancerRechercheVocale;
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
$("calculer").onclick = calculer;
$("orientation").onclick = () => {
    if (["permission", "écoute"].includes(etatCapteur)) {
        arreterOrientation();
        actualiser();
    } else {
        activerOrientation();
    }
};
$("demo").onclick = basculerDemo;
$("pause-demo").onclick = () => minuterieDemo === null ? jouerDemo() : pauseDemo();
$("rejouer").onclick = rejouer;
$("cap-demo").oninput = () => { cap = Number($("cap-demo").value); afficherDirection(); };
$("ouvrir-ar").onclick = () => {
    if (!simulation) activerOrientation();
    ar.ouvrir(simulation);
};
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
initialiserCarte();
connexion();
actualiser();
demarrerActualisation();
journaliser("INIT", "info", "AR Navigator initialisé.");
