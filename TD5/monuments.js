import { creerCarte } from "./carte.mjs";

const $ = id => document.getElementById(id);
const catalogue = [{
    nom: "Tour Eiffel",
    lieu: "Paris, France",
    lat: 48.858264,
    lng: 2.29424,
    clefs: ["tour eiffel", "eiffel tower", "la tour eiffel"],
    fichier: "./assets/eiffel-tower-light.glb",
    taille: "1,59 Mo",
    source: "https://grab3d.com/models/buildings/eiffel-tower/",
}, {
    nom: "Colisée",
    lieu: "Rome, Italie",
    lat: 41.8902,
    lng: 12.4922,
    clefs: ["colisee", "colosseum", "colosseo", "colisee rome", "colosseum rome"],
    fichier: "./assets/colosseum-light.glb",
    taille: "1,56 Mo",
    source: "https://grab3d.com/models/buildings/colosseum/",
}, {
    nom: "Pyramide de Gizeh",
    lieu: "Gizeh, Égypte",
    lat: 29.97915,
    lng: 31.13422,
    clefs: ["pyramide", "pyramide de gizeh", "pyramides de gizeh", "grande pyramide", "great pyramid", "khufu", "cheops"],
    fichier: "./assets/egyptian-pyramid.glb",
    taille: "977 Ko",
    source: "https://grab3d.com/models/buildings/egyptian-pyramid/",
}, {
    nom: "Tour de Pise",
    lieu: "Pise, Italie",
    lat: 43.72306,
    lng: 10.39639,
    clefs: ["tour de pise", "leaning tower of pisa", "pisa", "pise"],
    fichier: "./assets/leaning-tower-of-pisa-light.glb",
    taille: "1,66 Mo",
    source: "https://grab3d.com/models/buildings/leaning-tower-of-pisa/",
}];
const BABYLON_JS = "https://cdn.jsdelivr.net/npm/babylonjs@8.32.0/babylon.js";
const BABYLON_GLTF = "https://cdn.jsdelivr.net/npm/babylonjs-loaders@8.32.0/babylonjs.loaders.min.js";
let chargementBabylon;
let generation = 0;
let moteur = null;
let scene = null;
let conteneur = null;
let fichierConteneur = null;
let camera = null;
let boucle = null;
let boucleActive = false;
let modeleAffiche = false;
let carteMonument = null;
let selectionCourante = catalogue[0];

function normaliser(texte) {
    return texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr-FR").trim();
}

function message(texte) { $("statut").textContent = texte; }
function etatScene(texte) { $("etat-scene").textContent = texte; }
function boutons(actifs) {
    for (const id of ["tourner-gauche", "tourner-droite", "zoom-moins", "zoom-plus"]) $(id).disabled = !actifs;
}

function chargerScript(url) {
    return new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = url;
        script.onload = () => resolve();
        script.onerror = () => { script.remove(); reject(new Error("Bibliothèque 3D indisponible.")); };
        document.head.append(script);
    });
}

function preparerLienItineraire(monument) {
    const url = new URL("./index.html", location.href);
    url.searchParams.set("destination", monument.nom);
    url.searchParams.set("lat", String(monument.lat));
    url.searchParams.set("lng", String(monument.lng));
    $("itineraire-monument").href = url.href;
    $("itineraire-monument").textContent = `Préparer un itinéraire vers ${monument.nom}`;
}

async function initialiserCarteMonument() {
    try {
        carteMonument = await creerCarte({
            element: $("carte-monument"),
            centre: { lat: selectionCourante.lat, lng: selectionCourante.lng },
            journaliser: (categorie, niveau, message) => console[niveau](`[${categorie}] ${message}`),
            onSelection: () => {},
        });
        const point = { lat: selectionCourante.lat, lng: selectionCourante.lng, role: "destination", nom: selectionCourante.nom };
        preparerLienItineraire(selectionCourante);
        carteMonument.setPoints([point]);
        carteMonument.setView(point, 16);
        if (new URLSearchParams(location.search).get("test") === "1") {
            window.testMonumentMapState = () => carteMonument?.state();
        }
        const estLeaflet = carteMonument.moteur.startsWith("Leaflet");
        $("choix-vue-monument").hidden = estLeaflet;
        $("statut-carte-monument").textContent = estLeaflet
            ? `Carte 2D · repère indicatif de ${selectionCourante.nom}.`
            : `Repère indicatif de ${selectionCourante.nom}. Les fonds IGN couvrent la France métropolitaine; le plan global reste visible hors couverture.`;
    } catch {
        $("choix-vue-monument").hidden = true;
        $("statut-carte-monument").textContent = "Carte indisponible. Le prototype 3D reste utilisable.";
        console.error("[MAP] Carte du monument indisponible.");
    }
}

function chargerBabylon() {
    if (!chargementBabylon) {
        chargementBabylon = chargerScript(BABYLON_JS)
            .then(() => chargerScript(BABYLON_GLTF))
            .then(() => {
                if (!window.BABYLON?.SceneLoader?.LoadAssetContainerAsync) throw new Error("Chargeur GLB indisponible.");
                return window.BABYLON;
            })
            .catch(erreur => { chargementBabylon = null; throw erreur; });
    }
    return chargementBabylon;
}

function libererModele() {
    if (boucleActive && moteur) moteur.stopRenderLoop(boucle);
    boucleActive = false;
    modeleAffiche = false;
    // Le seul modèle du catalogue reste en cache pendant cette page. On le
    // détache pour une nouvelle recherche, puis on le libère à pagehide.
    conteneur?.removeAllFromScene();
}

function libererScene() {
    libererModele();
    conteneur?.dispose();
    conteneur = null;
    fichierConteneur = null;
    scene?.dispose();
    scene = null;
    moteur?.dispose();
    moteur = null;
    camera = null;
    boucle = null;
}

function initialiserScene(B) {
    if (moteur) return;
    moteur = new B.Engine($("monument-3d"), true, { preserveDrawingBuffer: false, stencil: true });
    scene = new B.Scene(moteur);
    scene.clearColor = new B.Color4(0.035, 0.075, 0.09, 1);
    camera = new B.ArcRotateCamera("orbite", -Math.PI / 2, Math.PI / 2.45, 520, B.Vector3.Zero(), scene);
    camera.lowerRadiusLimit = 55;
    camera.upperRadiusLimit = 1600;
    camera.wheelDeltaPercentage = 0.015;
    camera.pinchDeltaPercentage = 0.015;
    camera.panningSensibility = 0;
    camera.attachControl($("monument-3d"), true);
    const lumiere = new B.HemisphericLight("lumiere", new B.Vector3(0, 1, 0), scene);
    lumiere.intensity = 1.15;
    boucle = () => scene?.render();
}

function inclureLimites(limites, point) {
    limites.minX = Math.min(limites.minX, point.x);
    limites.minY = Math.min(limites.minY, point.y);
    limites.minZ = Math.min(limites.minZ, point.z);
    limites.maxX = Math.max(limites.maxX, point.x);
    limites.maxY = Math.max(limites.maxY, point.y);
    limites.maxZ = Math.max(limites.maxZ, point.z);
}

async function afficherModele(monument) {
    const maGeneration = ++generation;
    libererModele();
    if (conteneur && fichierConteneur !== monument.fichier) {
        conteneur.dispose();
        conteneur = null;
        fichierConteneur = null;
    }
    boutons(false);
    etatScene("Chargement du modèle 3D…");
    try {
        const B = await chargerBabylon();
        if (maGeneration !== generation) return;
        if (!B.Engine.isSupported()) throw new Error("WebGL indisponible dans ce navigateur.");
        initialiserScene(B);
        if (!conteneur) {
            const asset = await B.LoadAssetContainerAsync(monument.fichier, scene);
            if (maGeneration !== generation) {
                asset.dispose();
                return;
            }
            conteneur = asset;
            fichierConteneur = monument.fichier;
        }
        conteneur.addAllToScene();
        modeleAffiche = true;
        const limites = { minX: Infinity, minY: Infinity, minZ: Infinity, maxX: -Infinity, maxY: -Infinity, maxZ: -Infinity };
        for (const mesh of conteneur.meshes) {
            if (!mesh.getTotalVertices?.()) continue;
            mesh.computeWorldMatrix(true);
            const boite = mesh.getBoundingInfo().boundingBox;
            for (const point of boite.vectorsWorld) inclureLimites(limites, point);
        }
        if (!Number.isFinite(limites.minY)) throw new Error("Le modèle ne contient pas de géométrie visible.");
        const centre = new B.Vector3((limites.minX + limites.maxX) / 2,
            (limites.minY + limites.maxY) / 2, (limites.minZ + limites.maxZ) / 2);
        const hauteur = limites.maxY - limites.minY;
        camera.setTarget(centre);
        camera.radius = Math.max(hauteur * 1.7, 100);
        camera.lowerRadiusLimit = Math.max(45, hauteur * .32);
        moteur.resize();
        if (!document.hidden) {
            moteur.runRenderLoop(boucle);
            boucleActive = true;
        }
        boutons(true);
        etatScene("Modèle chargé. Faites-le tourner ou zoomez.");
    } catch (erreur) {
        if (maGeneration !== generation) return;
        libererModele();
        etatScene(erreur.message || "Impossible d’afficher le modèle 3D.");
    }
}

function selectionnerMonument(monument) {
    selectionCourante = monument;
    const point = { lat: monument.lat, lng: monument.lng, role: "destination", nom: monument.nom };
    preparerLienItineraire(monument);
    carteMonument?.setPoints([point]);
    carteMonument?.setView(point, 16);
    $("statut-carte-monument").textContent = carteMonument?.moteur.startsWith("Leaflet")
        ? `Carte 2D · repère indicatif de ${monument.nom}.`
        : `Repère indicatif de ${monument.nom}. Fonds IGN en France métropolitaine; le plan reste visible hors couverture. Le modèle 3D n’est pas géoréférencé.`;
    $("titre-carte-monument").textContent = `Localisation de ${monument.nom}`;
    $("description-carte-monument").textContent = `Repère indicatif à ${monument.lieu}. Le modèle 3D reste stylisé et n’est pas géoréférencé.`;
    $("titre-modele").textContent = `Aperçu 3D · ${monument.nom}`;
    $("monument-3d").setAttribute("aria-label", `Modèle 3D interactif : ${monument.nom}`);
    $("limite-modele").textContent = `Modèle stylisé sous licence CC0 1.0, présenté à titre illustratif. Il ne s’agit pas d’une reproduction géographique exacte. Fichier ${monument.taille}.`;
    $("source-modele").href = monument.source;
    $("source-modele").textContent = `Fiche Grab3D · ${monument.nom}`;
    message(`Modèle sélectionné : ${monument.nom}. Chargement du fichier local…`);
    afficherModele(monument);
}

function afficherResultats(texte) {
    const requete = normaliser(texte);
    const resultats = catalogue.filter(monument => monument.clefs.some(cle => cle.includes(requete) || requete.includes(cle)));
    const liste = $("resultats");
    liste.replaceChildren();
    liste.hidden = resultats.length === 0;
    for (const monument of resultats) {
        const item = document.createElement("li");
        const bouton = document.createElement("button");
        bouton.type = "button";
        bouton.textContent = `${monument.nom} · ${monument.lieu} · ${monument.taille}`;
        bouton.addEventListener("click", () => selectionnerMonument(monument));
        item.append(bouton);
        liste.append(item);
    }
    if (!resultats.length) {
        generation++;
        libererModele();
        boutons(false);
        etatScene("Aucun modèle correspondant dans le catalogue pilote.");
        message("Aucun modèle correspondant dans le catalogue local. Essayez Tour Eiffel, Colisée, Pyramide de Gizeh ou Tour de Pise.");
        return;
    }
    message(`${resultats.length} modèle(s) du catalogue local trouvé(s). Sélectionnez un résultat.`);
}

$("recherche-monument").addEventListener("submit", event => {
    event.preventDefault();
    afficherResultats($("requete").value);
});
$("vue-monument").addEventListener("change", async () => {
    if (!carteMonument) return;
    const mode = $("vue-monument").value;
    const disponible = await carteMonument.setMode(mode);
    if (!disponible) {
        $("vue-monument").value = "plan";
        if (carteMonument.moteur.startsWith("Leaflet")) {
            $("choix-vue-monument").hidden = true;
            $("statut-carte-monument").textContent = "Carte 2D · plan Leaflet uniquement.";
        } else {
            $("statut-carte-monument").textContent = "Cette vue est indisponible. Le plan est conservé.";
        }
        return;
    }
    $("statut-carte-monument").textContent = mode === "satellite"
        ? "Satellite IGN en France métropolitaine. Hors couverture, le plan global reste visible."
        : mode === "hybride"
            ? "Vue hybride IGN et plan vectoriel en France métropolitaine. Hors couverture, le plan global reste visible."
            : "Repère du monument et attribution conservés sur la carte.";
});
$("tourner-gauche").addEventListener("click", () => { if (camera) camera.alpha -= .28; });
$("tourner-droite").addEventListener("click", () => { if (camera) camera.alpha += .28; });
$("zoom-moins").addEventListener("click", () => { if (camera) camera.radius = Math.min(camera.upperRadiusLimit, camera.radius * 1.18); });
$("zoom-plus").addEventListener("click", () => { if (camera) camera.radius = Math.max(camera.lowerRadiusLimit, camera.radius / 1.18); });
window.addEventListener("resize", () => moteur?.resize());
document.addEventListener("visibilitychange", () => {
    if (!moteur || !boucle) return;
    if (document.hidden && boucleActive) {
        moteur.stopRenderLoop(boucle);
        boucleActive = false;
        etatScene("Rendu suspendu pendant que l’onglet est en arrière-plan.");
    } else if (!document.hidden && modeleAffiche && conteneur && !boucleActive) {
        moteur.resize();
        moteur.runRenderLoop(boucle);
        boucleActive = true;
        etatScene("Modèle chargé. Faites-le tourner ou zoomez.");
    }
});
window.addEventListener("pagehide", () => { generation++; libererScene(); });
initialiserCarteMonument();
