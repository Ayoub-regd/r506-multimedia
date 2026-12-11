import test from "node:test";
import assert from "node:assert/strict";
import {
    angleRelatif, capAppareil, decrireTrajet, depuisGeoJSON, direction, distance,
    normaliser, pointSurTrajet, pointValide, progression,
} from "../navigation.mjs";

const origine = { lat: 0, lng: 0 };
const proche = (mesure, attendu, marge = 0.001) => assert.ok(
    Math.abs(mesure - attendu) <= marge, `${mesure} attendu près de ${attendu}`,
);

test("géométrie GeoJSON en longitude/latitude et validation", () => {
    assert.deepEqual(depuisGeoJSON([7.27, 43.7]), { lat: 43.7, lng: 7.27 });
    assert.equal(depuisGeoJSON([3, 91]), null);
    assert.equal(depuisGeoJSON(["3", 43]), null);
    assert.equal(pointValide({ lat: 3, lng: Infinity }), false);
});
test("caps cardinaux, même point et ligne de changement de date", () => {
    for (const [point, cap] of [
        [{ lat: 1, lng: 0 }, 0], [{ lat: 0, lng: 1 }, 90],
        [{ lat: -1, lng: 0 }, 180], [{ lat: 0, lng: -1 }, 270],
    ]) proche(direction(origine, point), cap);
    assert.equal(direction(origine, origine), null);
    proche(distance(origine, { lat: 0, lng: 1 }), 111195, 1);
    proche(direction({ lat: 0, lng: 179 }, { lat: 0, lng: -179 }), 90);
});
test("passage par zéro et rotation relative", () => {
    assert.equal(normaliser(-1), 359);
    assert.equal(normaliser(360), 0);
    assert.equal(angleRelatif(0, 359), 1);
    assert.equal(angleRelatif(359, 0), -1);
    assert.equal(angleRelatif(180, 0), -180);
});
test("capteur absolu, cap Safari, orientation relative et précision invalide", () => {
    const cap = (alpha, beta, gamma) => capAppareil({ absolute: true, alpha, beta, gamma });
    proche(cap(0, 90, 0), 0);
    proche(cap(270, 90, 0), 90);
    proche(cap(0, 0, -90), 90);
    for (const attendu of [0, 90, 180, 270]) {
        proche(capAppareil({ absolute: true, alpha: 270 - attendu, beta: 0, gamma: 90 }), attendu);
    }
    for (const alpha of [0, 90, 180, 270]) {
        for (const gamma of [-30, 0, 30]) proche(cap(alpha, 90, gamma), normaliser(-alpha - gamma));
    }
    proche(capAppareil({ absolute: true, alpha: 90, beta: 0, gamma: 0 }, 90), 0);
    assert.equal(capAppareil({ absolute: false, alpha: 0 }), null);
    assert.equal(capAppareil({ webkitCompassHeading: 42, webkitCompassAccuracy: -1 }), null);
    assert.equal(capAppareil({ webkitCompassHeading: 42 }, 90), 132);
});
test("progression, point de guidage et distance hors tracé", () => {
    const virage = { lat: 0, lng: 0.001 };
    const fin = { lat: 0.001, lng: 0.001 };
    const trajet = decrireTrajet([origine, origine, virage, fin]);
    assert.equal(trajet.segments.length, 2);
    const estimation = progression({ lat: 0, lng: 0.0005 }, trajet);
    proche(estimation.metres, 55.597, 0.01);
    proche(estimation.ecart, 0);
    const apres = pointSurTrajet(trajet, 120);
    assert.ok(apres.lat > 0);
    proche(apres.lng, fin.lng, 1e-8);
    assert.ok(progression({ lat: -0.001, lng: 0.0005 }, trajet).ecart > 100);
    assert.deepEqual(pointSurTrajet(trajet, trajet.longueur + 10), fin);
});
