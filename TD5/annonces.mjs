// Petit adaptateur testable autour de SpeechSynthesis. Aucun audio n'est
// produit tant que l'utilisateur n'a pas activé explicitement les annonces.
export function creerAnnonces({ synthese, Utterance }) {
    const disponible = !!synthese && typeof synthese.speak === "function"
        && typeof synthese.cancel === "function" && typeof Utterance === "function";
    let active = false;
    let generation = 0;
    let dernierMessage = null;
    const etats = new Map();

    function annulerAudio() {
        generation++;
        if (disponible) {
            try { synthese.cancel(); } catch { /* API désactivée par le navigateur. */ }
        }
    }

    function annoncer(cle, message) {
        if (!active || !disponible || !message || dernierMessage === cle) return false;
        annulerAudio();
        dernierMessage = cle;
        const generationCourante = generation;
        try {
            const utterance = new Utterance(message);
            utterance.lang = "fr-FR";
            utterance.onerror = () => {
                if (generationCourante === generation) dernierMessage = null;
            };
            synthese.speak(utterance);
            return true;
        } catch {
            if (generationCourante === generation) dernierMessage = null;
            return false;
        }
    }

    function reinitialiser() {
        annulerAudio();
        dernierMessage = null;
        etats.clear();
    }

    return {
        disponible,
        activer(valeur) {
            if (!disponible) return false;
            active = Boolean(valeur);
            reinitialiser();
            return true;
        },
        annoncer,
        etat(cle, actif, message) {
            const precedent = etats.get(cle) ?? false;
            etats.set(cle, Boolean(actif));
            if (actif && !precedent) annoncer(cle, message);
            if (!actif && precedent && dernierMessage === cle) {
                annulerAudio();
                dernierMessage = null;
            }
        },
        reinitialiser,
        desactiver() {
            active = false;
            reinitialiser();
        },
        get active() { return active; },
    };
}
