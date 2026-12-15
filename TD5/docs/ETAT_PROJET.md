# État du projet

## État de publication et essai S25 — 15 décembre 2026

URL publique : https://ayoub-regd.github.io/r506-multimedia/TD5/. GitHub Pages répond HTTP 200 et sert le HTML de 8 638 octets de l’application simplifiée du commit applicatif `634b1f946b88011131f66a8a91f003224c35dac1`. Le HEAD et `origin/main` sont au commit documentaire `a7fdd4586677773603a7c715daf6b9c4dfac35ad`. La page publique affiche encore « En préparation » et désactive la caméra et la boussole. Ce n’est pas une version cache qui aurait raté une mise à jour; ces commandes étaient volontairement désactivées dans le commit applicatif publié.

Dans la copie locale non publiée, `TD5/index.html` et `TD5/app.js` rendent maintenant les contrôles visibles et les relient aux modules existants. La boussole démarre et s’arrête au clic. L’AR demande la caméra après le clic. Sur un Samsung Galaxy S25 sous Chrome Android, la caméra arrière et le rendu Babylon.js ont affiché « Caméra active · Flèche 3D active ». Après fermeture, l’indicateur de caméra Android a disparu. Le capteur d’orientation a renvoyé un événement et le statut est devenu actif. La variation de cap pendant une rotation physique et la direction vers un itinéraire local restent à vérifier. L’autorisation GPS localhost a été confirmée par l’utilisateur, mais aucun fix local n’a été observé, car le lancement du serveur local a été bloqué par la politique d’exécution.

Sur la page publique du S25, la carte et un trajet existant étaient visibles. Le GPS a été démarré, arrêté et redémarré. L’interface a montré des précisions de 3 à 19 m au cours des captures. La recherche « Place massena » a présenté plusieurs résultats, dont Place Masséna à Nice et à Antibes; la sélection de Nice a laissé la géométrie visible. Le trajet de 3,4 km et 46 min était déjà affiché avant cette recherche; cette séquence ne prouve donc pas qu’une nouvelle requête OSRM a été déclenchée par la sélection.

`npm.cmd --prefix TD5/tests run test:essentiel` réussit avec 19/19 tests Node, le parcours Chromium essentiel et la transition boussole. `node .\TD5\tests\lancer.mjs --avance` réussit aussi. Le détail des commandes, sorties, erreurs corrigées et limites physiques est dans `VALIDATION.md`, `docs/COMMANDES.md` et `docs/JOURNAL.md`. Les modifications locales ne sont pas publiées, aucun commit ni push n’a été fait après le commit documentaire. FINAL11 n’a pas été reconstruite.

## Simplification ergonomique mobile — 15 décembre 2026

Après le retour utilisateur sur l’interface téléphone, la version publiée réduit l’écran d’accueil : aide courte et repliée, recherche et carte prioritaires, options GPS secondaires, panneaux vides d’itinéraire masqués et consignes repliées. Sur écran tactile, petit écran ou connexion limitée, Leaflet en plan est le fond par défaut; MapLibre reste disponible sur ordinateur et par `?carte=maplibre`.

La boussole et la réalité augmentée sont désactivées dans l’interface avec l’état « En préparation ». Leurs modules restent dans le dépôt, mais ne demandent ni caméra, ni capteur, ni chargement Babylon.js. GPS, recherche IGN, sélection de destination, calcul piéton FOSSGIS et géométrie de route restent disponibles. Les détails d’étapes ne prennent plus l’écran au démarrage.

Une comparaison de projets GitHub et de Leaflet Routing Machine n’a trouvé aucun remplacement prêt à intégrer qui soit plus simple et adapté à ce TD. Aucun code tiers ni dépendance n’a été ajouté; les raisons et sources sont consignées dans `docs/JOURNAL.md`.

Validation Playwright locale : 19 tests unitaires, parcours essentiel, transitions GPS/AR, trois formats (320×568, 390×844, 844×390) et régression MapLibre/quatre vues passent; sorties et limites dans `VALIDATION.md` et `docs/COMMANDES.md`. Les tuiles de la recette responsive sont fictives : ces mesures valident la mise en page, pas le chargement des fonds réels. Aucun smartphone physique n’a été testé.

Le contrôle prépublication du 15 décembre avait trouvé l’ancienne interface sur Pages à 390×844 (recherche à y=352, carte à y=835) alors que la révision locale plaçait la recherche à y=58 et la carte à y=113. Ce constat est historique; la nouvelle version a depuis été publiée et contrôlée, comme indiqué au début de ce document.

L’archive de transfert courante est l’archive 16, déposée dans le dossier Drive privé TD5 : https://drive.google.com/file/d/1GqYw3xtKGyotQUDK_sBvNz0AALoxBseh/view?usp=drivesdk. L’index Drive conserve sa taille et son SHA-256 hors de l’archive afin d’éviter une empreinte autoréférentielle. Les archives 14 et 15 restent disponibles comme historique.

La version courante de cette archive est FINAL11. Elle contient 119 fichiers source, 119 empreintes de manifeste et 120 entrées ZIP. Après extraction, les 119 empreintes correspondaient. Le scan a examiné 53 fichiers texte sans entrée interdite ni correspondance aux motifs sensibles utilisés. Taille confirmée par Drive : 19 631 565 octets. SHA-256 : `d0b838df38fd3a7f2cb487adff1368a7de1fce5cff0ad4945190eb0c6e3ef1d5`. Les clarifications documentaires locales effectuées après sa création n’ont pas entraîné une reconstruction du ZIP.

Recontrôle prépublication du 15 décembre : la page répondait `HTTP 200`, mais son HTML de `10921` octets conservait l’ancien guide et n’affichait pas le statut local « AR · en préparation ». Son SHA-256 était `9a36d1334cd24c3c5d0dd0440e5e247af531981165b9c6256932ac6248dcdaf4`. Le HTML local de `8638` octets avait le SHA-256 `87d59a50ef934a964932f9c53205402ab8a45714270dd8091609773c3e9068fc`. L’archive 16 a ensuite été vérifiée et conservée sans reconstruction supplémentaire.

## Stabilisation fonctionnelle et cartographie — 13 décembre 2026

Le travail reste local, limité à TD5. Le calcul piéton conserve la géométrie OSRM, la distance, la durée et les étapes textuelles reçues. La simulation suit la route calculée; sans trajet, elle signale clairement l’exemple hors ligne de Nice. En sortie, le plan est restauré et le GPS/capteur ne redémarre pas seul. Le guide explique maintenant ces actions.

MapLibre 6.22.0 garde les quatre vues dans une instance avec route et points partagés; Leaflet reste le repli 2D. Le plan et la vue inclinée 3D ont été observés chargés. Satellite/hybride affichent les orthophotos IGN, mais leurs états de chargement restent incomplets sur les tests mobiles et une tuile blanche est observée à Paris. Ces vues restent expérimentales et sont signalées dans l’interface.

La page Tour Eiffel présente carte et modèle côte à côte sur ordinateur, empilés sur mobile. Le GLB reste une illustration isolée, sans ancrage spatial. Les mesures d’interface Playwright confirment 857 px pour la carte, 503 px pour le modèle à 1440 × 950 px, sans débordement horizontal.

Recette consolidée `npm.cmd --prefix TD5/tests run test:finalisation` : 19/19 tests Node, scénarios Playwright essentiels, transitions de ressources, MapLibre quatre vues/simulation et prototype monument mobile/bureau réussis, stderr vide, code 0. Un appel réel à IGN et un à routed-foot ont aussi répondu HTTP 200; les chiffres détaillés figurent dans `VALIDATION.md`. Les essais physiques GPS, boussole, caméra et audio restent à faire sur un smartphone.

L’archive antérieure ID `14z_zHqdT9E8hzFvUWzLt8v5KBZJfO-r8` est conservée et ne doit pas être remplacée. L’archive de clôture est un fichier distinct, ID `1yommHq_rGQapE7PCQujOuI3lrXXRtCF8`, disponible à https://drive.google.com/file/d/1yommHq_rGQapE7PCQujOuI3lrXXRtCF8/view?usp=drivesdk. La taille et l’empreinte SHA-256 de la version finale sont communiquées hors du ZIP dans le bilan.

## Version simplifiée précédente — historique

La livraison simplifiée du 13 décembre avait désactivé la simulation en usage normal et retiré la liste des indications; ces décisions sont remplacées par l’état décrit au début de ce document. Son archive Drive est conservée. Les logs de cette série restent sous `logs/raw/` et sont exclus de Git.

## État précédent avant simplification — 13 décembre 2026 (historique)

Référence de travail vérifiée au début : branche `main`, `HEAD=origin/main=2f941b82cddb6c93522bdffc19e9ff8ea1057f1e`. Cette campagne n’a créé aucun commit ni push. Les modifications restent dans `TD5/`; TD1–TD4 et les fichiers racine n’ont pas été modifiés.

Le trajet accepte un départ, jusqu’à trois étapes et une destination; l’ajout d’un point à un trajet existant déclenche un recalcul piéton. Les traits contrastés et le recadrage avec marges mobiles gardent le trajet visible au zoom. La démonstration Nice suit 115 sommets enregistrés et la carte conserve le trajet dans ses quatre vues. Le guide de démarrage explique les boutons « Démarrer le GPS » et « Recentrer ».

Recette finale `npm.cmd --prefix TD5/tests test` : code 0, stderr vide, 23/23 tests Node et fuzz, 10/10 mutations, parcours navigateur standard/avancé, cartographie, monument et transitions réussis. Une réserve non attribuée demeure au P0 Paris : MapLibre a reçu 23 réponses IGN HTTP 200 et affiché l’orthophoto, mais signalait encore les états de tuiles non chargées dans les vues satellite/hybride après 12 s; détail dans `VALIDATION.md` et `docs/preuves/TD5-20261213-CARTOGRAPHIE-IMAGES.txt`.

L’archive 14 de cette campagne est conservée dans le dossier Drive TD5. Son lien, son SHA-256 et sa taille sont communiqués dans le bilan externe afin de ne pas faire entrer son empreinte dans son propre contenu. Les vérifications GPS, boussole, caméra arrière, synthèse vocale et performances réelles restent à faire sur un smartphone physique. WebKit Playwright n’est pas Safari iOS.

## État vérifié à la clôture — 12 décembre 2026

Révision : ea32744a1b79e45b4fb83de25266623586345eb7; main et origin/main sont alignées. GitHub Pages sert dix ressources dont les SHA-256 correspondent aux fichiers locaux, et son parcours Playwright passe. Unitaires/fuzz : 16/16; mutations : 10/10; suites navigateur, 3D, transitions et matrice : code 0.

Deux appels publics ponctuels ont réussi (IGN et routed-foot). Ils ne garantissent pas la disponibilité permanente. Les tests de permissions, GPS, capteurs, voix et caméra sont des simulations Playwright; il reste à les essayer physiquement sur Android/iOS.

L’archive 10 déjà présente dans le dossier Drive est remplacée en place; identifiant conservé : 1Y6VcrYBH7h6y2GWWg1C7IrdOmhQ0J5gh. Le hash final du ZIP est communiqué hors de son contenu pour éviter une empreinte autoréférentielle. Les preuves et limites sont dans VALIDATION.md, les commandes/sorties/code dans docs/COMMANDES.md et la chronologie dans docs/JOURNAL.md.

**Base de cette série :** `823a552ae9392f78bb964a43bcdf69d0ddf0213c` sur `main`.

**Publication antérieure (preuve historique) :** les anciennes réponses HTTP 200 ne servent pas de preuve pour les nouveaux fichiers.

**Série actuelle publiée :** le commit `098948fc3a4e76e182cb9a32741961cff0daaf34` est poussé sur `origin/main`. GitHub Pages sert `monuments.html`, `monuments.js` et le GLB en HTTP 200; leurs empreintes SHA-256 distantes sont identiques aux fichiers du commit. Voir `VALIDATION.md` et `COMMANDES.md` pour les preuves détaillées.

**Travail de cette série :** protection des sessions vocales obsolètes, expiration des confirmations GPS, annonces de navigation opt-in, reprise et libération fiables du flux caméra, arrêt des minuteries en arrière-plan, prototype de la Tour Eiffel 3D isolé, tests avancés, audit et étude documentée de reconnaissance visuelle. Le périmètre de code est `TD5/`; TD1–TD4 et les fichiers racine restent inchangés.

**Validation :** recette finale locale réussie : 15 tests unitaires, 10 groupes de parcours Playwright et 8 groupes avancés. Matrice Chromium/Firefox/WebKit également exécutée; voir `../VALIDATION.md` pour les résultats, mesures et le diagnostic ciblé WebKit.

**Archives Drive :** les archives datées sont conservées dans le [dossier Drive TD5](https://drive.google.com/drive/folders/1GRDcru-4RHSE3CZDLpsY88P3ivOmrrCI). Ce document ne s’auto-référence pas; le nom, l’URL et le SHA-256 de la nouvelle archive sont communiqués séparément après vérification.

**Limites ouvertes :** vérifier GPS, capteurs, caméra arrière, reconnaissance vocale et annonces audio sur smartphones réels, ainsi que mémoire GPU, fluidité et chauffe. Le modèle 3D présent est uniquement la Tour Eiffel stylisée sous CC0, sans ancrage AR; la reconnaissance visuelle n’est qu’une étude.

## Campagne ciblée postérieure — 11 décembre 2026

La recette de la version GitHub Pages est passée (10 groupes); les réponses IGN/OSRM et les capteurs y étaient simulés. Dans le travail local basé sur `5aa76fcd0212624ed8d0a94772ee5be893858b8a`, deux défauts reproduits ont été corrigés : reprise de boucle sans modèle lors du retour sur l’onglet monuments, et dépassement numérique du calcul d’angle pour des caps finis extrêmes. Les tests de régression passent; fuzz 10 000 entrées : 13/13; mutations : 10/10 détectées. Les cas malformés/XSS/anonymisation, transitions arrière et parcours clavier/captures sont aussi validés. Voir `VALIDATION.md` et `docs/COMMANDES.md`.

Au terme de la campagne ciblée précédente, les correctifs étaient encore locaux et l’archive 10 contenait les preuves de cette campagne : [ouvrir l’archive 10](https://drive.google.com/file/d/1Y6VcrYBH7h6y2GWWg1C7IrdOmhQ0J5gh/view?usp=drivesdk). Le statut de livraison courant est documenté ci-dessous.

## Livraison consolidée

La commande `npm.cmd --prefix TD5/tests test` couvre unitaires, fuzz, mutations, parcours navigateur standard/avancé, test 3D complet et ciblé ainsi que transitions. Les résultats exacts et la correction du calcul de score du runner sont dans `docs/COMMANDES.md` et `docs/JOURNAL.md`. La vérification finale du commit publié, des réponses GitHub Pages et de leurs empreintes SHA-256 est conservée dans l’archive de livraison du dossier Drive TD5. Les coordonnées, APIs et périphériques de la recette sont simulés; seules les bibliothèques CDN et le modèle local sont chargés réellement.

## Correctifs caméra du 12 décembre 2026

Les deux anomalies caméra reproduites par l’audit indépendant sont corrigées dans `ar.js` : le cycle de vie du listener de visibilité est maintenant lié à la session caméra, et une lecture vidéo obsolète ne peut plus détacher le flux courant. Deux régressions permanentes couvrent ces cas. Le script indépendant inchangé donne `DEFECTS=0`, et la recette consolidée exécutée une fois après correction passe avec 18/18 tests et code 0. L’extrait avant/après publiable est dans `docs/preuves/TD5-20261212-CAMERA-REGRESSION.txt`; détails et limites figurent dans `docs/JOURNAL.md`, `docs/COMMANDES.md` et `VALIDATION.md`. L’archive 13 est dans le dossier Drive TD5.

## Archive 14 antérieure — 13 décembre 2026 (historique)

Une archive antérieure a été déposée et actualisée pendant une campagne précédente, sous l’ID `14z_zHqdT9E8hzFvUWzLt8v5KBZJfO-r8`. Elle reste conservée. La clôture actuelle produit une archive distincte, référencée au début de ce document après vérification Drive. Les résultats T01–T23 et les limites sont dans `VALIDATION.md`.

## État après simplification et preuve de route — 13 décembre 2026

La version locale conserve la recherche IGN, le GPS et sa précision, le calcul piéton FOSSGIS, la carte, l’orientation et la flèche AR. MapLibre garde les quatre vues avec réserve explicite sur le chargement satellite/hybride; Leaflet reste le repli. La simulation et l’aperçu 3D du monument restent des options séparées, clairement signalées. Aucun changement de code applicatif n’a été nécessaire pour cette vérification ciblée.

Un calcul public routed-foot à trois jalons UNPI 06 Nice → Jardin Albert 1er → Musée de la Photographie Charles Nègre a répondu `Ok` en profil piéton : 1 700,8 m, durée estimée 1 366,4 s, 23 consignes, 115 sommets. Dans Chromium, l’ajout de Jardin a déclenché le recalcul; toute la route tient dans le cadre initial. Après zoom, le tracé reste dessiné et la géométrie reste chargée, mais seule la partie située dans le viewport est visible. Les deux captures et la distinction entre réponses réelles et requêtes simulées sont dans `docs/preuves/TD5-20261213-CARTOGRAPHIE-IMAGES.txt`. Ce contrôle est un test de navigateur de bureau, pas un essai smartphone.

Le travail reste local, limité à TD5, sans commit ni push. Les essais physiques GPS, boussole, caméra arrière, orientation paysage et audio demeurent à effectuer sur téléphone. L’archive 14 de cette campagne conserve l’ID Drive `1yommHq_rGQapE7PCQujOuI3lrXXRtCF8`; son contenu est actualisé après la dernière preuve. Le reçu de taille et d’empreinte reste externe au ZIP dans `logs/raw/drive-archive14-route-etape-final.json`.
