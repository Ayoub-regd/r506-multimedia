import test from "node:test";
import assert from "node:assert/strict";
import { creerAnnonces } from "../annonces.mjs";

function fabriquer() {
    const parlees = [];
    let annulations = 0;
    class Utterance {
        constructor(texte) { this.text = texte; }
    }
    const synthese = {
        speak(utterance) { parlees.push(utterance); },
        cancel() { annulations++; },
    };
    return { annonces: creerAnnonces({ synthese, Utterance }), parlees, annulations: () => annulations };
}

test("les annonces restent muettes par défaut et les états ne se répètent pas", () => {
    const { annonces, parlees } = fabriquer();
    annonces.etat("deviation", true, "Vous vous écartez de l’itinéraire.");
    assert.equal(parlees.length, 0);
    annonces.activer(true);
    annonces.etat("deviation", true, "Vous vous écartez de l’itinéraire.");
    assert.equal(parlees.length, 1);
    assert.equal(parlees[0].lang, "fr-FR");
    for (let i = 0; i < 500; i++) annonces.etat("deviation", true, "Vous vous écartez de l’itinéraire.");
    assert.equal(parlees.length, 1, "500 rafraîchissements GPS ne doivent pas répéter l’annonce.");
    annonces.etat("deviation", false);
    annonces.etat("deviation", true, "Vous vous écartez de l’itinéraire.");
    assert.equal(parlees.length, 2, "Une nouvelle entrée dans l’état permet une nouvelle annonce.");
});

test("une erreur tardive d’une ancienne annonce ne touche pas la plus récente", () => {
    const { annonces, parlees } = fabriquer();
    annonces.activer(true);
    annonces.annoncer("ancienne", "Itinéraire calculé.");
    const ancienne = parlees[0];
    annonces.annoncer("nouvelle", "Vous approchez.");
    ancienne.onerror?.({ error: "interrupted" });
    assert.equal(annonces.annoncer("nouvelle", "Vous approchez."), false,
        "La callback périmée ne doit pas rendre répétable l’annonce active.");
    assert.equal(parlees.length, 2);
});

test("la désactivation annule l’audio et les navigateurs sans API restent en mode dégradé", () => {
    const { annonces, parlees, annulations } = fabriquer();
    annonces.activer(true);
    annonces.annoncer("route", "Itinéraire calculé.");
    annonces.desactiver();
    assert.equal(annonces.active, false);
    assert.ok(annulations() >= 2);
    assert.equal(annonces.annoncer("obsolete", "Ancienne annonce."), false);
    const sansApi = creerAnnonces({ synthese: null, Utterance: null });
    assert.equal(sansApi.disponible, false);
    assert.equal(sansApi.activer(true), false);
    assert.equal(parlees.length, 1);
});
