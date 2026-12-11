# Audit des anomalies et limites

Date : 11 décembre 2026. Audit ciblé sur la progression, la fin du trajet calculé, l’orientation et la libération des ressources. Les constats s’appuient sur les tests cités; les essais matériels restent à faire.

## Progression, retours et croisements

**Constat reproduit.** Le test `TD5-20261211-REPRO-A` a observé un restant de 70 m avant et après le retour du marcheur. La progression monotone fondée sur le maximum historique empêchait de reculer le long de la route.

**Correction.** La progression examine plusieurs segments proches de la position GPS. Le choix au croisement tient compte de la proximité, de la continuité avec le segment précédent et du décalage latéral. Une fluctuation seule ne fait pas reculer la progression; un retour ou un saut important doit être confirmé par deux mesures GPS distinctes et cohérentes. Le calcul signale aussi l’écart latéral.

**Validation.** Les tests unitaires couvrent un croisement, un retour confirmé, du bruit GPS, un saut et une position hors trajet. Playwright vérifie un retour puis l’arrivée. La suite finale compte 9 tests unitaires et 10 groupes Playwright. Cela valide les fixtures et l’algorithme sur données simulées, pas le GPS en ville.

## Destination différente de la fin OSRM

**Constat reproduit.** `TD5-20261211-REPRO-B` a utilisé une fin de polyligne à environ 40 m du point demandé. L’ancienne logique affichait 0 m restant sur la ligne routée malgré cet écart.

**Correction.** L’application distingue la destination demandée et la fin calculée. Au-delà du seuil défini dans le code, elle affiche la distance à vol d’oiseau comme un écart non routé, conserve l’information de fin de route et ne déclare pas l’arrivée comme si ce segment était un chemin piéton vérifié.

**Validation.** Les tests unitaires et Playwright simulent cet écart; ils confirment l’avertissement et l’absence de fausse arrivée.

## Orientation et flèche Babylon.js

Le module de navigation teste les caps cardinaux, le passage 359°/0°, le cap fourni par Safari, les valeurs manquantes ou invalides et les inclinaisons. Le cap estimé est rejeté si la projection de l’axe caméra sur l’horizontale est trop faible. La rotation Babylon est une fonction testable et son signe est comparé aux calculs de la flèche 2D.

**Limite explicite :** aucune mesure sur téléphone réel n’a été faite. Les conventions navigateur et le bruit magnétique peuvent varier selon l’appareil, la calibration, le navigateur, le format portrait/paysage et la manière dont le téléphone est tenu. Les tests mathématiques ne remplacent pas un essai physique.

## Caméra, WebGL et libération

Les tests navigateur simulent le flux caméra, le refus de permission, la libération des pistes, la destruction du moteur Babylon et le secours 2D lorsque Babylon ou WebGL est indisponible. Chromium a chargé la dépendance Babylon pendant ces scénarios. Cela ne valide pas les permissions ou performances d’un appareil mobile réel.

## Géocodage de monuments et voix

L’index IGN par défaut cible les adresses; l’index `poi` renvoie des lieux nommés, dont le POI « Tour Eiffel » lors d’une requête réelle à faible volume. Les résultats d’adresses et de POI sont fusionnés et restent sélectionnables. La reconnaissance vocale est facultative; son test est simulé. Le navigateur peut transmettre l’audio à un service distant; l’application le signale, garde la saisie manuelle et ne journalise ni l’audio ni la transcription.

### Callback de fin d’une ancienne session

**Reproduction.** `TD5-20261211-VOICE-REPRO-01` démarre une écoute, déclenche une erreur réseau, redémarre la reconnaissance, puis appelle `onend` sur l’ancienne instance. Avant la correction, ce callback remettait le libellé et `aria-pressed` à l’état inactif et remplaçait le statut « Écoute active » de la nouvelle session.

**Cause et correction.** `onerror` libérait déjà la référence active, mais `onend` modifiait ensuite l’interface sans vérifier son instance. Tous les callbacks vocaux s’appuient désormais sur l’identité de la reconnaissance active; l’événement tardif de l’ancienne instance n’a aucun effet.

**Validation.** Le test Playwright de régression reproduit l’ordre erreur → redémarrage → fin tardive, puis vérifie le libellé, `aria-pressed` et le statut avant de terminer la nouvelle session.

## Confirmation GPS hors délai et interruptions

**Reproduction.** `TD5-20261211-GPS-REPRO-01` créait une mesure de retour à t=1 000 ms et présentait une mesure semblable à t=601 000 ms. L’ancien calcul acceptait cette seconde mesure et reculait de 120 à 99 m après dix minutes.

**Correction.** La durée maximale entre deux fixes qui confirment un retour ou un grand saut est **15 secondes** (`DELAI_CONFIRMATION_GPS_MAX_MS`). La valeur est un seuil applicatif explicite, aligné en ordre de grandeur avec le délai GPS de 15 s déjà configuré; ce n’est pas une cadence promise par le navigateur. MDN définit l’horodatage comme l’heure d’acquisition et ne documente pas de fréquence fixe pour `watchPosition()`. Un intervalle dépassé, un temps inversé, un horodatage invalide, une estimation invalide, un fix inutilisable, une erreur GPS ou l’arrêt du suivi efface la confirmation. Le fix courant peut alors commencer une nouvelle séquence.

**Validation.** Tests unitaires : 10 minutes expirent, une nouvelle paire sous 15 s confirme, la borne de 15 s est incluse, l’horodatage inversé et les mesures invalides réinitialisent. Playwright : une position invalide et un arrêt/redémarrage entre deux fixes ne peuvent pas confirmer une séquence interrompue. La recette complète `TD5-20261211-SUITE-09` a terminé avec le code 0.

## Étude 3D

Aucun modèle de monument détaillé ni ancrage géographique n’est intégré. Les sources et limites de licence, couverture et compatibilité sont dans `SOURCES.md`. La flèche reste une indication directionnelle 3D non ancrée.

## Défauts historiques et état final

Les échecs initiaux ont été conservés dans les sorties brutes locales, ignorées par Git. Des extraits expurgés figurent dans `preuves/`. Les corrections et relances sont datées dans `JOURNAL.md`; la suite finale est consignée dans `../VALIDATION.md`.
