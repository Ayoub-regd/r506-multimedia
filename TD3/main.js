import * as THREE from "three";

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
    60, window.innerWidth / window.innerHeight, 0.1, 100
);
camera.position.set(3, 1.6, 0.4);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
scene.add(new THREE.AmbientLight(0xffffff, 2));

const loader = new THREE.TextureLoader();
const texture = loader.load("terre.jpg", () => renderer.render(scene, camera));
const terre = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 32),
    new THREE.MeshLambertMaterial({ map: texture })
);
scene.add(terre);

function latLonToXYZ(lat, lon, rayon = 1.04) {
    const a = THREE.MathUtils.degToRad(lat);
    const b = THREE.MathUtils.degToRad(lon);
    return new THREE.Vector3(
        rayon * Math.cos(a) * Math.cos(b),
        rayon * Math.sin(a),
        -rayon * Math.cos(a) * Math.sin(b)
    );
}

const marqueur = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 12, 8),
    new THREE.MeshBasicMaterial({ color: 0xff0000 })
);
navigator.geolocation.getCurrentPosition(function (position) {
    marqueur.position.copy(latLonToXYZ(
        position.coords.latitude, position.coords.longitude
    ));
    scene.add(marqueur);
    renderer.render(scene, camera);
    console.log("Position GPS obtenue");
}, function (erreur) {
    console.warn("GPS indisponible :", erreur.message);
});

const info = document.createElement("div");
info.style.cssText = "position:fixed;top:12px;left:12px;color:white;font:14px Arial;background:#0009;padding:8px;border-radius:4px";
info.textContent = "Chargement des pays...";
document.body.appendChild(info);

// Positions de secours si l'API ne répond pas.
const paysSecours = [
    ["France", 46.23, 2.21, "fr"],
    ["Germany", 51.17, 10.45, "de"],
    ["Spain", 39.90, -2.49, "es"],
    ["Italy", 41.87, 12.56, "it"],
    ["Portugal", 39.56, -7.84, "pt"],
    ["United Kingdom", 54.63, -3.43, "gb"],
    ["Sweden", 62.20, 17.64, "se"],
    ["Greece", 38.28, 23.81, "gr"],
    ["Poland", 51.92, 19.14, "pl"],
    ["Netherlands", 52.13, 5.30, "nl"]
];

const codes = Object.fromEntries(paysSecours.map(p => [p[0], p[3]]));

function afficherPays(pays, secours = false) {
    let nombre = 0;
    for (const paysCourant of pays) {
        const nom = paysCourant.names?.common;
        const coord = paysCourant.coordinates;
        if (!codes[nom] || !coord || !Number.isFinite(coord.lat) || !Number.isFinite(coord.lng)) continue;

        const fichierLocal = "drapeaux/" + codes[nom] + ".svg";
        const drapeau = new THREE.Sprite(new THREE.SpriteMaterial());
        drapeau.position.copy(latLonToXYZ(coord.lat, coord.lng, 1.10));
        drapeau.scale.set(0.13, 0.085, 1);
        scene.add(drapeau);

        function chargerImage(url) {
            drapeau.material.map = loader.load(url, function () {
                drapeau.material.needsUpdate = true;
                renderer.render(scene, camera);
            }, undefined, function () {
                if (url !== fichierLocal) chargerImage(fichierLocal);
                else console.warn("Drapeau indisponible :", nom);
            });
            drapeau.material.needsUpdate = true;
        }

        chargerImage(paysCourant.flag?.url_png || fichierLocal);
        nombre++;
    }
    info.textContent = nombre + " drapeaux" + (secours ? " (positions de secours)" : " (REST Countries)");
    renderer.render(scene, camera);
    console.log("Drapeaux places :", nombre);
}

const cleAPI = "rc_live_27e70ff00a254d77b223ffb23c36d9f5";
const url = "https://api.restcountries.com/countries/v5?region=Europe&limit=100&response_fields=names.common,coordinates.lat,coordinates.lng,flag.url_png";

fetch(url, { headers: { Authorization: "Bearer " + cleAPI } })
    .then(function (reponse) {
        if (!reponse.ok) throw new Error("HTTP " + reponse.status);
        return reponse.json();
    })
    .then(function (json) {
        if (!Array.isArray(json.data?.objects)) throw new Error("Reponse API invalide");
        const selection = json.data.objects.filter(p => codes[p.names?.common]);
        if (!selection.length) throw new Error("Aucun pays correspondant");
        afficherPays(selection);
    })
    .catch(function (erreur) {
        console.warn("REST Countries indisponible :", erreur.message);
        afficherPays(paysSecours.map(p => ({
            names: { common: p[0] },
            coordinates: { lat: p[1], lng: p[2] }
        })), true);
    });

renderer.render(scene, camera);
window.addEventListener("resize", function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.render(scene, camera);
});
