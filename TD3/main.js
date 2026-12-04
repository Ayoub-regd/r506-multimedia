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

const texture = new THREE.TextureLoader().load("terre.jpg", () => renderer.render(scene, camera));
const terre = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 32),
    new THREE.MeshLambertMaterial({ map: texture })
);
scene.add(terre);

function latLonToXYZ(lat, lon, r = 1.02) {
    const a = THREE.MathUtils.degToRad(lat);
    const b = THREE.MathUtils.degToRad(lon);

    return new THREE.Vector3(
        r * Math.cos(a) * Math.cos(b),
        r * Math.sin(a),
        -r * Math.cos(a) * Math.sin(b)
    );
}

const marqueur = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 12, 8),
    new THREE.MeshBasicMaterial({ color: 0xff0000 })
);
marqueur.position.copy(latLonToXYZ(43.7, 7.26));
scene.add(marqueur);

renderer.render(scene, camera);

window.addEventListener("resize", function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.render(scene, camera);
});
navigator.geolocation.getCurrentPosition(function (position) {
    marqueur.position.copy(latLonToXYZ(
        position.coords.latitude,
        position.coords.longitude
    ));
    renderer.render(scene, camera);
    console.log("Position GPS obtenue");
}, function (erreur) {
    console.warn("GPS indisponible :", erreur.message);
});
