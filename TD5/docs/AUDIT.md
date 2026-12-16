# Audit des anomalies et limites

## Revue de clôture après réduction du périmètre — 13 décembre 2026

Le parcours essentiel exécuté après simplification confirme le chargement, la recherche IGN simulée, l’affichage d’une route routed-foot simulée, le GPS simulé et la fermeture des ressources AR. Aucun échec applicatif n’a été observé. La tentative de commande npm sans `run` était une erreur de syntaxe de commande, pas un défaut produit; la recette corrigée passe. La démonstration ne se charge pas dans l’interface standard. La seule réserve cartographique confirmée reste l’imagerie satellite/hybride à Paris; le plan Leaflet assure le repli.

Les mesures de performance avancées et les tests exhaustifs de la démonstration sont maintenant hors périmètre (T14/T19 NON APPLICABLE). Les anciens résultats restent historiques. Les essais physiques et la cause du chargement d’images à Paris ne sont pas établis par la recette ciblée.

Date : 13 décembre 2026. Audit du code TD5, de la progression GPS, des requêtes asynchrones, de la caméra/WebGL, de la synthèse vocale, du prototype 3D, de l’interface et de la recette multi-étapes. Les constats reproduits et les scénarios sont distingués des limites non mesurables sans téléphone.

## Synthèse de gravité

| Gravité | Constat | Emplacement et reproduction | État |
|---|---|---|---|
| Moyenne, corrigée | La simulation affichait un itinéraire mais la progression GPS levait `TypeError` et n’avançait pas. | `app.js`, `navigation.mjs`; ouvrir la démonstration avec les données locales. L’échec Playwright montrait `progression` lisant `a.lat` sur des consignes OSRM qui avaient remplacé les segments géométriques. | Les consignes sont désormais dans `instructions`; `segments` reste la géométrie de `decrireTrajet`. Test unitaire et scénario de simulation vérifient la position, les 115 sommets, pause/reprise et absence d’erreur. |
| Moyenne, corrigée | L’attribution et les contrôles de carte pouvaient recouvrir un point d’extrémité après recadrage mobile. | `carte.mjs`; recadrer le trajet multi-étapes sur un petit écran puis inspecter la carte. La marge symétrique de 48 px ne réservait pas d’espace sous la barre d’attribution et à droite des contrôles. | `fitBounds` emploie des marges asymétriques mobiles; le test vérifie que tous les sommets tiennent dans le cadre avant le zoom et conserve la couche après zoom. Capture mobile expurgée dans `docs/preuves/`. |
| Moyenne, corrigée | Le prototype du monument montrait un GLB mais n’offrait pas de carte ni de passage de destination vers la navigation. | `monuments.html`, `monuments.js`, `app.js`; ouvrir le prototype et utiliser son lien. | Carte MapLibre/Leaflet de repli, marqueur nommé, vues, URL validée dans l’application. Les paramètres incomplets, limites de coordonnées et HTML hostile sont rejetés; le départ reste exigé. |
| Moyenne, corrigée | Une piste caméra terminée restait référencée comme active. Après la perte du flux, un retour au premier plan ne redemandait pas la caméra. | `ar.js`, callback `MediaStreamTrack.ended`; reproduit dans le scénario AR simulé de `tests/avances.mjs` par terminaison de piste puis masquage/retour. | La référence est vidée et `video.srcObject` est détaché. Les scénarios avancés et la recette finale passent; arrêt physique de la caméra reste à vérifier sur téléphone. |
| Moyenne, corrigée antérieurement | `onend` d’une ancienne session SpeechRecognition réinitialisait les contrôles d’une nouvelle session après une erreur et un redémarrage. | `app.js`, callback vocal; reproduction `TD5-20261211-VOICE-REPRO-01` et parcours Playwright. | Tous les callbacks vérifient l’identité de l’instance active. |
| Moyenne, corrigée antérieurement | Un deuxième fix GPS reçu dix minutes après le premier pouvait confirmer un retour arrière ancien. | `navigation.mjs`, progression; reproduction `TD5-20261211-GPS-REPRO-01`. | Confirmation bornée à 15 s; interruption/horodatage invalide réinitialisent la paire. |
| Faible, corrigée dans le banc de test | Le test caméra classait les pistes selon l’ordre des réponses, alors qu’un flux différé est créé après le second flux. | `tests/avances.mjs`, scénario de réponse différée; échec `continuation-avance-01.stderr.txt`. | Le test identifie chaque piste par le numéro de requête, puis passe. Ce n’était pas un défaut applicatif. |
| Faible, observée | Le prototype 3D conserve un modèle GLB en mémoire jusqu’au départ de la page afin d’éviter des téléchargements répétés. | `monuments.js`, `AssetContainer`; 50 sélections locales, heap JS forcé après GC. | Choix borné à un asset; croissance après 50 cycles observée à environ 0,92 Mo, sans preuve suffisante d’une fuite. Ressources GPU non mesurées. |
| Faible, réserve de service | Au P0 Paris, la vue satellite/hybride garde le trajet mais MapLibre rapporte encore `styleLoaded=false`, `tilesLoaded=false` et `imageryLoaded=false` après 12 s. | `tests/cartographie-p0-reel.mjs --paris`; 23 réponses IGN HTTP 200, zéro erreur navigateur; la capture montre une tuile blanche. La vue Nice a, elle, atteint les états chargés. | Cause inconnue, aucune panne applicative confirmée. Limite à recontrôler avec la disponibilité réelle des tuiles; voir la preuve P0 et `COMMANDES.md`. |
| Faible, corrigée dans les tests | Des assertions Playwright employaient des classes et libellés historiques; un délai fixe de 1,1 s entrait en course avec le recalcul automatique d’une étape. | `tests/parcours.mjs`; la recette s’arrêtait successivement sur le guide, un sélecteur d’icône, le recalcul, la démo, la voix et la restauration. | Assertions remplacées par les formes SVG, libellés actuels et attente des événements/réponses; la recette consolidée passe. Aucun de ces échecs tardifs n’a été attribué à tort à une panne applicative. |

### Autres catégories examinées

- **Concurrence et réseau :** les résultats IGN et routed-foot sont protégés par `AbortController` et une vérification d’identité avant mutation de l’interface. Une destination remplacée pendant une réponse lente conserve la nouvelle route. Les erreurs HTTP, réseau/CORS, délai, JSON invalide, réponse périmée et disponibilité partielle IGN sont simulées dans Playwright. Pas de requête à chaque événement GPS.
- **Position et route :** les timestamps plus anciens sont rejetés; la géométrie GeoJSON `[longitude, latitude]` est convertie explicitement en `{ lat, lng }`. La progression utilise une fenêtre locale et une confirmation pour les sauts/retours. Les tests couvrent 500 mesures et un tracé de 1 000 segments, intersections, superposition, dérive, hors-route, fin OSRM décalée et changement de destination. Les routes avec géométrie extrême et données OSM erronées restent un risque inhérent.
- **Minuteries, événements et rendu :** un intervalle d’actualisation unique est arrêté sur `pagehide` et lorsque le document est masqué, puis repris au premier plan. La démo s’arrête à sa fin ou sur fermeture. Babylon stoppe sa boucle en arrière-plan, à la perte de contexte et à la fermeture; scène, moteur et pistes sont détruits. Les scénarios simulent quatre cycles d’ouverture/fermeture, paysage, perte/restauration WebGL, fin de piste, réponse caméra différée et fermeture en cours d’initialisation.
- **Code mort et sécurité :** aucune utilisation de `eval` ou d’insertion HTML dynamique identifiée dans les chemins examinés; les libellés dynamiques sont insérés en texte. Les hôtes de requêtes sont fixés à IGN et FOSSGIS et les recherches sont encodées comme paramètres. Aucune clé secrète n’est requise. Les bibliothèques CDN sont épinglées à une version, mais sans SRI : une compromission du CDN reste un risque de chaîne d’approvisionnement. Les logs expurgent les coordonnées et termes de recherche.
- **Compatibilité :** Chromium, Firefox et WebKit Playwright chargent la carte et les scénarios simulés. Dans cette version de WebKit, `mediaDevices/getUserMedia` et SpeechRecognition sont absents; les états de permission n’y sont pas interrogeables. La carte et la navigation restent disponibles, la saisie manuelle et le rendu 2D fournissent le repli. WebKit Playwright n’est pas Safari sur iPhone.
- **Accessibilité et ergonomie :** tests responsive de 320 à 1 280 px, aucun débordement horizontal constaté sur les largeurs de recette; boutons principaux et contrôles de zoom mesurés à 44 px de haut, libellés accessibles présents et commandes 3D utilisables au clavier. Contrastes principaux calculés sur les couleurs déclarées dans CSS; ce contrôle n’est pas une étude utilisateur. Le parcours de base demande 3 actions après chargement avec sélection manuelle (démarrer GPS, choisir point, calculer) ou 4 via recherche (démarrer GPS, rechercher, choisir résultat, calculer); les permissions et le temps de saisie s’ajoutent.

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

Les tests navigateur simulent le flux caméra, le refus de permission, la fin d’une piste, sa reconnexion au retour au premier plan, la libération des pistes, la destruction du moteur Babylon et le secours 2D lorsque Babylon ou WebGL est indisponible. Chromium a chargé la dépendance Babylon pendant ces scénarios. Cela ne valide pas les permissions ou performances d’un appareil mobile réel.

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

Un prototype isolé charge un GLB stylisé CC0 de Tour Eiffel dans Babylon.js. Il est interactif par rotation et zoom, et n’est ni géoréférencé ni connecté au flux caméra de navigation. Le catalogue ne contient qu’un modèle. Les options de moteur/données et l’analyse de reconnaissance visuelle sont dans `SOURCES.md`.

## Défauts historiques et état final

Les échecs initiaux et le scénario avancé de réponse caméra différée sont conservés dans les sorties brutes locales, ignorées par Git. Le dernier échec de ce scénario provenait d’un indexage incorrect des pistes dans le test; le correctif du banc et la relance réussie sont consignés dans `JOURNAL.md`. Les résultats finaux après le dernier changement caméra doivent être confirmés par la recette finale décrite dans `../VALIDATION.md`.

## Fonds satellite/hybride IGN — vérification ciblée du 16 décembre 2026

**Gravité : moyenne.** Hors couverture IGN, les vues satellite/hybride pouvaient sembler vides et empêcher la lecture de la carte. Le défaut était reproductible autour de la Tour de Pise : l’emprise raster déclarée finit à 9.6° E, alors que le monument est vers 10.397° E; MapLibre n’émet pas de requête raster hors de l’emprise. Le code masquait aussi le fond vectoriel mondial en satellite et en hybride.

**Correction.** Le fond vectoriel MapLibre reste dessiné derrière le raster, les libellés restent au-dessus en hybride, et les marqueurs/tracé restent au-dessus du satellite. La carte Leaflet garde le plan OSM chargé sous son overlay IGN. Les deux pages signalent que le fond IGN est limité à la France et que le plan global reste affiché hors couverture. Le changement de vue ne rappelle pas OSRM.

**Preuve à jour.** `npm.cmd --prefix TD5/tests run test:finalisation` : code 0, 19/19 tests Node, parcours navigateur réussi et `PAGE_ERRORS=[]`; WMTS simulé. `node .\TD5\tests\lancer.mjs --monument-cible --maplibre` : code 0; la vraie page monuments sélectionne Pise, passe par Satellite et Hybride, conserve le fond et l’étiquette, affiche l’état hors couverture et n’envoie aucune requête WMTS. `node .\TD5\tests\cartographie-p0-reel.mjs --paris` : code 0, 24 tuiles HTTP 200 et états stabilisés `styleLoaded/tilesLoaded/imageryLoaded=true`; zéro erreur navigateur. `--pisa` : code 0, zéro tuile IGN demandée et OSM visible. Logs et captures détaillés dans `../logs/raw/` et `../VALIDATION.md`.

**Limite restante.** Une tuile parisienne apparaît d’une résolution différente malgré HTTP 200; son contenu et sa cause exacte ne sont pas établis. La vérification confirme le chargement, pas une qualité uniforme des images IGN. À Pise, la couche IGN ne fournit pas d’imagerie : seule la vue vectorielle globale est garantie. Les contrôles sont en Chromium; aucun S25 physique n’a été utilisé. Les changements ne sont pas publiés.

**Anomalie secondaire.** La page monuments demandait `/favicon.ico` et recevait 404. Le favicon SVG local a été ajouté; contrôle local HTTP 200 et aucune erreur de page/console.

Les scripts P0 et les sorties séparées sont conservés dans `../logs/raw/` mais ignorés par Git; le test d’intégration couvre le contrôleur applicatif. Les tests réels ne prouvent pas la disponibilité permanente d’IGN. Aucun S25 physique n’a été utilisé; les changements ne sont pas publiés.
