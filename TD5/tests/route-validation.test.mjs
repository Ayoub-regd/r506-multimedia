import test from "node:test";
import assert from "node:assert/strict";
import { analyserRoutePietonne, decrireTrajet, pointSurTrajet, progression } from "../navigation.mjs";

const demandes = [
    { lat: 43.700, lng: 7.266 },
    { lat: 43.697, lng: 7.270 },
    { lat: 43.695, lng: 7.274 },
];
const reponse = () => ({
    code: "Ok",
    waypoints: demandes.map(point => ({ location: [point.lng, point.lat], distance: 0 })),
    routes: [{
        distance: 600, duration: 480,
        geometry: { type: "LineString", coordinates: demandsCoordinates() },
        legs: [0, 1].map(() => ({ distance: 300, duration: 240, steps: [
            { mode: "walking", distance: 300, duration: 240, name: "Voie publique", maneuver: { type: "depart" } },
        ] })),
    }],
});
function demandsCoordinates() { return demandes.map(point => [point.lng, point.lat]); }

test("accepte une route piétonne avec un arrêt intermédiaire et ses consignes", () => {
    const route = analyserRoutePietonne(reponse(), demandes);
    assert.equal(route.points.length, 3);
    assert.equal(route.instructions.length, 2);
    assert.equal(route.instructions[0].mode, "walking");
    assert.equal(route.distance, 600);
});

test("sépare les consignes OSRM des segments géométriques utilisés par la progression", () => {
    const route = analyserRoutePietonne(reponse(), demandes);
    const geometrie = decrireTrajet(route.points);
    const assemblee = { ...geometrie, instructions: route.instructions };
    assert.ok(geometrie.segments.length > 0);
    assert.equal(assemblee.instructions.length, 2);
    const point = pointSurTrajet(assemblee, geometrie.longueur / 2);
    assert.ok(Number.isFinite(point.lat) && Number.isFinite(point.lng));
    assert.ok(Number.isFinite(progression(point, assemblee).metres));
});

test("rejette une réponse sans géométrie ou une géométrie latitude/longitude inversée", () => {
    const invalide = reponse();
    invalide.routes[0].geometry.coordinates = [[43.700, 7.266], [43.695, 7.274]];
    assert.throws(() => analyserRoutePietonne(invalide, demandes), /inattendu|incohérent|extrémités/);
});

test("rejette les points intermédiaires incohérents et les points décrochés de plus d'un kilomètre", () => {
    const sansEtape = reponse();
    sansEtape.waypoints.pop();
    assert.throws(() => analyserRoutePietonne(sansEtape, demandes), /intermédiaires/);
    const loin = reponse();
    loin.waypoints[1].distance = 1001;
    assert.throws(() => analyserRoutePietonne(loin, demandes), /plus d’un kilomètre/);
});

test("rejette une route ou une étape motorisée, et protège les valeurs invalides", () => {
    const nonPietonne = reponse();
    nonPietonne.routes[0].legs[1].steps[0].mode = "driving";
    assert.throws(() => analyserRoutePietonne(nonPietonne, demandes), /à pied/);
    assert.throws(() => analyserRoutePietonne({ code: "NoRoute" }, demandes), /Aucun itinéraire/);
    assert.throws(() => analyserRoutePietonne(reponse(), [{ lat: 95, lng: 0 }, demandes[2]]), /invalides/);
});
