import test from "node:test";
import assert from "node:assert/strict";
import {
    angleRelatif, capAppareil, decrireTrajet, depuisGeoJSON, direction, distance,
    DELAI_CONFIRMATION_GPS_MAX_MS, distanceFinTrajet, mettreAJourProgression,
    normaliser, pointSurTrajet, pointValide, progression, rotationBabylon,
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
    assert.ok(Number.isFinite(angleRelatif(Number.MAX_VALUE, -Number.MAX_VALUE)));
    assert.ok(angleRelatif(Number.MAX_VALUE, -Number.MAX_VALUE) >= -180);
    assert.ok(angleRelatif(Number.MAX_VALUE, -Number.MAX_VALUE) < 180);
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
    assert.equal(capAppareil({ absolute: true, alpha: 90, beta: 0, gamma: 0 }, 90), null,
        "À plat, la caméra pointe verticalement : le cap horizontal de sa flèche est indéterminé.");
    assert.equal(capAppareil({ absolute: true, alpha: 90, beta: null, gamma: null }), null,
        "Sans beta et gamma, l’axe caméra ne peut pas être projeté.");
    assert.equal(capAppareil({ absolute: false, alpha: 0 }), null);
    assert.equal(capAppareil({ absolute: true, alpha: 360, beta: 90, gamma: 0 }), null);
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

test("500 mesures simulées suivent une route longue de 1 000 segments", () => {
    const points = Array.from({ length: 1001 }, (_, index) => ({ lat: 0, lng: index * 0.00001 }));
    const trajet = decrireTrajet(points);
    assert.equal(trajet.segments.length, 1000);
    assert.ok(trajet.longueur > 1100 && trajet.longueur < 1120);
    let validees = 0;
    for (let index = 0; index < 500; index++) {
        const point = points[index * 2];
        const estimation = progression(point, trajet, index * 2.22);
        const resultat = mettreAJourProgression(index * 2.22, estimation, 5, null, 1000 + index * 1000);
        assert.ok(Number.isFinite(resultat.metres));
        assert.ok(resultat.metres >= 0 && resultat.metres <= trajet.longueur);
        validees++;
    }
    assert.equal(validees, 500);
});

test("une route qui se recroise conserve la branche proche de la progression précédente", () => {
    const aller = Array.from({ length: 61 }, (_, index) => ({ lat: 0, lng: index * 0.0001 }));
    const retour = [...aller].reverse().slice(1);
    const trajet = decrireTrajet([...aller, ...retour]);
    const progressionAller = trajet.points[45];
    const estimation = progression(progressionAller, trajet, 500);
    assert.ok(Math.abs(estimation.metres - 500) < 70,
        `La position superposée doit rester près de la progression (obtenu ${estimation.metres.toFixed(1)} m).`);
});

test("dérive progressive et saut GPS latéral ne font pas avancer la progression", () => {
    const trajet = decrireTrajet(Array.from({ length: 101 }, (_, index) => ({ lat: 0, lng: index * 0.0001 })));
    let metres = 0;
    let attente = null;
    for (let index = 0; index < 5; index++) {
        const estimation = { metres: 100 + index * 2, ecart: 2 };
        const resultat = mettreAJourProgression(metres, estimation, 8, attente, 5000 + index * 1000);
        metres = resultat.metres;
        attente = resultat.enAttente;
    }
    const saut = progression({ lat: 0.003, lng: 0.004 }, trajet, metres);
    assert.ok(saut.ecart > 250);
    assert.ok(metres <= trajet.longueur);
});

test("progression aux croisements, retour confirmé, fluctuations et grands sauts GPS", () => {
    const croisement = decrireTrajet([
        { lat: -0.0001, lng: -0.0001 }, { lat: 0.0001, lng: 0.0001 },
        { lat: 0.0001, lng: -0.0001 }, { lat: -0.0001, lng: 0.0001 },
    ]);
    const auCroisement = progression({ lat: 0, lng: 0 }, croisement, 69);
    assert.ok(auCroisement.metres > 50, "Le point de croisement reste associé à la branche parcourue.");

    const fluctuation = mettreAJourProgression(120, { metres: 115, ecart: 2 }, 10, null, 1000);
    assert.equal(fluctuation.metres, 120, "Une fluctuation GPS légère ne fait pas reculer le compteur.");
    const premierRetour = mettreAJourProgression(120, { metres: 100, ecart: 2 }, 10, null, 2000);
    assert.equal(premierRetour.metres, 120, "Une mesure isolée ne confirme pas le retour.");
    const memeFix = mettreAJourProgression(120, { metres: 100, ecart: 2 }, 10, premierRetour.enAttente, 2000);
    assert.equal(memeFix.metres, 120, "Un second rendu du même fix GPS n'est pas une nouvelle confirmation.");
    const retourConfirme = mettreAJourProgression(120, { metres: 98, ecart: 2 }, 10, memeFix.enAttente, 3000);
    assert.equal(retourConfirme.metres, 98);
    assert.equal(retourConfirme.action, "retour-confirme");

    const premierSaut = mettreAJourProgression(20, { metres: 150, ecart: 1 }, 8, null, 4000);
    assert.equal(premierSaut.metres, 20, "Un grand saut isolé ne déplace pas immédiatement le guidage.");
    const sautConfirme = mettreAJourProgression(20, { metres: 155, ecart: 1 }, 8, premierSaut.enAttente, 5000);
    assert.equal(sautConfirme.metres, 155);
    assert.equal(sautConfirme.action, "saut-confirme");

    const horsRoute = mettreAJourProgression(155, { metres: 400, ecart: 90 }, 8, sautConfirme.enAttente, 6000);
    assert.equal(horsRoute.metres, 155);
    assert.equal(horsRoute.enAttente, null);
    assert.equal(horsRoute.action, "hors-trajet");
});

test("une confirmation de retour espacée de dix minutes est expirée", () => {
    assert.equal(DELAI_CONFIRMATION_GPS_MAX_MS, 15_000);
    const premier = mettreAJourProgression(120, { metres: 100, ecart: 2 }, 10, null, 1000);
    const mesureTardive = mettreAJourProgression(120, { metres: 99, ecart: 2 }, 10, premier.enAttente, 601000);
    assert.equal(mesureTardive.metres, 120, "Deux mesures espacées de dix minutes ne confirment pas le même retour.");
    assert.equal(mesureTardive.action, "confirmation-requise");
    assert.equal(mesureTardive.enAttente.horodatage, 601000, "La mesure tardive devient le début d'une confirmation neuve.");
    assert.equal(mesureTardive.confirmationExpiree, true);
    const confirmeApresNouveauFix = mettreAJourProgression(120,
        { metres: 98, ecart: 2 }, 10, mesureTardive.enAttente, 602000);
    assert.equal(confirmeApresNouveauFix.metres, 98, "Un second fix cohérent et récent confirme le retour.");
    assert.equal(confirmeApresNouveauFix.action, "retour-confirme");

    const borne = mettreAJourProgression(120, { metres: 100, ecart: 2 }, 10, null, 1000);
    const limite = mettreAJourProgression(120, { metres: 99, ecart: 2 }, 10, borne.enAttente,
        1000 + DELAI_CONFIRMATION_GPS_MAX_MS);
    assert.equal(limite.action, "retour-confirme", "La borne de 15 secondes reste incluse.");
});

test("les mesures GPS invalides et les horodatages inversés vident une confirmation", () => {
    const premier = mettreAJourProgression(120, { metres: 100, ecart: 2 }, 10, null, 5000);
    const invalide = mettreAJourProgression(120, { metres: Number.NaN, ecart: 2 }, 10, premier.enAttente, 6000);
    assert.equal(invalide.action, "mesure-invalide");
    assert.equal(invalide.enAttente, null);
    const heureInvalide = mettreAJourProgression(120, { metres: 99, ecart: 2 }, 10,
        premier.enAttente, Number.NaN);
    assert.equal(heureInvalide.action, "mesure-invalide");
    assert.equal(heureInvalide.enAttente, null);

    const horlogeInversee = mettreAJourProgression(120, { metres: 99, ecart: 2 }, 10,
        premier.enAttente, 4999);
    assert.equal(horlogeInversee.metres, 120);
    assert.equal(horlogeInversee.action, "confirmation-requise");
    assert.equal(horlogeInversee.enAttente.horodatage, 4999);
    assert.equal(horlogeInversee.confirmationExpiree, true);
});

test("fin calculée distincte de la destination et signe de rotation Babylon", () => {
    const destination = { lat: 43.69704, lng: 7.27175 };
    const longitudePar40m = 40 / (6371000 * Math.cos(destination.lat * Math.PI / 180)) * 180 / Math.PI;
    const fin = { lat: destination.lat, lng: destination.lng - longitudePar40m };
    const trajet = decrireTrajet([{ lat: 43.6973, lng: 7.2706 }, fin]);
    proche(distanceFinTrajet(trajet, destination), 40, 0.01);
    assert.equal(distanceFinTrajet(trajet, { lat: 91, lng: 0 }), null);
    proche(rotationBabylon(90), -Math.PI / 2);
    proche(rotationBabylon(-90), Math.PI / 2);
    assert.equal(rotationBabylon(null), null);
});
