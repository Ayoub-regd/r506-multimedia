import assert from "node:assert/strict";
import test from "node:test";
import {
    angleRelatif,
    capAppareil,
    decrireTrajet,
    depuisGeoJSON,
    direction,
    distance,
    mettreAJourProgression,
    normaliser,
    pointSurTrajet,
    pointValide,
    progression,
} from "../navigation.mjs";

const GRAINE = 0x5eed5eed;
const NOMBRE_ENTREES = 10_000;

function generateurGraineFixe(graine) {
    let etat = graine >>> 0;
    return () => {
        etat ^= etat << 13;
        etat ^= etat >>> 17;
        etat ^= etat << 5;
        return (etat >>> 0) / 0x1_0000_0000;
    };
}

test(`fuzz déterministe de ${NOMBRE_ENTREES} entrées (graine 0x${GRAINE.toString(16)})`, () => {
    const aleatoire = generateurGraineFixe(GRAINE);
    let positionsValides = 0;
    let positionsRejetees = 0;
    let geometriesDegeneres = 0;

    for (let index = 0; index < NOMBRE_ENTREES; index++) {
        const tirage = () => aleatoire() * 2 - 1;
        let a;
        let b;
        let coordonnees;

        switch (index % 10) {
            case 0:
                a = { lat: 0, lng: 179.999999 };
                b = { lat: 0, lng: -179.999999 };
                coordonnees = [a.lng, a.lat];
                break;
            case 1:
                a = { lat: 90, lng: tirage() * 180 };
                b = { lat: 90, lng: tirage() * 180 };
                coordonnees = [a.lng, a.lat];
                break;
            case 2:
                a = { lat: tirage() * 90, lng: tirage() * 180 };
                b = { ...a };
                coordonnees = [a.lng, a.lat];
                break;
            case 3:
                a = { lat: tirage() * 80, lng: tirage() * 170 };
                b = { lat: a.lat + 1e-12, lng: a.lng - 1e-12 };
                coordonnees = [a.lng, a.lat];
                break;
            case 4:
                a = { lat: -90, lng: -180 };
                b = { lat: 90, lng: 180 };
                coordonnees = [a.lng, a.lat];
                break;
            case 5:
                a = { lat: aleatoire() * 180 - 90, lng: aleatoire() * 360 - 180 };
                b = { lat: aleatoire() * 180 - 90, lng: aleatoire() * 360 - 180 };
                coordonnees = [a.lng, a.lat];
                break;
            case 6:
                coordonnees = [aleatoire() * 360 - 180, 90 + aleatoire() * 10];
                break;
            case 7:
                coordonnees = [180 + aleatoire() * 100, aleatoire() * 180 - 90];
                break;
            case 8:
                coordonnees = [String(aleatoire() * 180), aleatoire() * 180 - 90];
                break;
            default:
                coordonnees = [aleatoire() > 0.5 ? Infinity : NaN, aleatoire() * 180 - 90];
                break;
        }

        const point = depuisGeoJSON(coordonnees);
        const valide = Array.isArray(coordonnees)
            && Number.isFinite(coordonnees[0]) && Math.abs(coordonnees[0]) <= 180
            && Number.isFinite(coordonnees[1]) && Math.abs(coordonnees[1]) <= 90;
        assert.equal(point !== null, valide, `Validation GeoJSON incohérente à l’entrée ${index}.`);
        if (!valide) {
            positionsRejetees++;
            assert.equal(pointValide(point), false);
            continue;
        }

        positionsValides++;
        assert.ok(pointValide(point));

        const angleA = index % 997 === 0 ? Number.MAX_VALUE : aleatoire() * 1e300;
        const angleB = index % 997 === 0 ? -Number.MAX_VALUE : aleatoire() * 1e300;
        const capRelatif = angleRelatif(angleA, angleB);
        assert.ok(Number.isFinite(capRelatif) && capRelatif >= -180 && capRelatif < 180,
            `Angle relatif hors bornes à l’entrée ${index}: ${capRelatif}.`);
        const angle = normaliser(angleA);
        assert.ok(Number.isFinite(angle) && angle >= 0 && angle < 360);

        const metres = distance(a, b);
        assert.ok(Number.isFinite(metres) && metres >= 0 && metres <= Math.PI * 6371000 + 1e-6,
            `Distance invalide à l’entrée ${index}: ${metres}.`);
        assert.ok(Math.abs(metres - distance(b, a)) < 1e-5,
            `La distance n’est pas symétrique à l’entrée ${index}.`);

        const cap = direction(a, b);
        assert.ok(cap === null || (Number.isFinite(cap) && cap >= 0 && cap < 360));
        const route = decrireTrajet([a, a, b, b]);
        assert.ok(Number.isFinite(route.longueur) && route.longueur >= 0);
        assert.ok(route.segments.every(segment => Number.isFinite(segment.metres) && segment.metres >= 0.01));
        if (route.longueur === 0) geometriesDegeneres++;
        assert.deepEqual(pointSurTrajet(route, 0), route.longueur === 0 ? b : a);

        const estimation = progression(a, route, 0);
        assert.ok(Number.isFinite(estimation.metres) && estimation.metres >= 0);
        const progressionMiseAJour = mettreAJourProgression(0, estimation, 10, null, index + 1);
        assert.ok(Number.isFinite(progressionMiseAJour.metres) && progressionMiseAJour.metres >= 0);

        const capCapteur = capAppareil({ absolute: true, alpha: aleatoire() * 360,
            beta: aleatoire() * 180 - 90, gamma: aleatoire() * 180 - 90 }, [0, 90, 180, 270][index % 4]);
        assert.ok(capCapteur === null || (Number.isFinite(capCapteur) && capCapteur >= 0 && capCapteur < 360));
    }

    assert.equal(positionsValides + positionsRejetees, NOMBRE_ENTREES);
    assert.ok(positionsValides > 0 && positionsRejetees > 0 && geometriesDegeneres > 0);
    console.log(`[TEST] FUZZ seed=0x${GRAINE.toString(16)} entrées=${NOMBRE_ENTREES} valides=${positionsValides} rejetées=${positionsRejetees} géométries dégénérées=${geometriesDegeneres}.`);
});
