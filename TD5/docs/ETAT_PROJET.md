# État du projet

## Actualisation locale — fonds de carte et requête favicon — 16 décembre 2026

Les captures de la Tour de Pise montraient les vues satellite et hybride presque vides. Cause reproduite dans la configuration : Pise est hors de l’emprise déclarée pour l’orthophoto IGN, et le code masquait en même temps le fond vectoriel global. Les deux vues conservent maintenant le fond vectoriel sous l’imagerie; Leaflet conserve aussi le plan OSM sous l’imagerie IGN. Le fond mondial reste lisible hors couverture, sans promettre des photos IGN en Italie.

Après correction, la recette Playwright de stabilisation vérifie les cinq vues, les marqueurs et le trajet; son WMTS est simulé. Une observation locale réelle a chargé douze tuiles IGN HTTP 200 à Paris. À Pise, aucune requête IGN n’a été faite, comme attendu hors couverture; le plan vectoriel et le repère restaient visibles. L’ancien état de chargement incomplet signalé à Paris n’a pas été mesuré de nouveau avec la même instrumentation, il reste donc une réserve. Le favicon manquant de la page monuments a été ajouté et son contrôle local a répondu HTTP 200 sans erreur.

Le contrôle HTTP de la page publiée a répondu 200, mais son `carte.mjs` diffère exactement du fichier local : distant 20 258 octets, SHA-256 `514299cf800bc0c46befbe17638deff94342920a752050fa9d033ca4f041c237`; local 22 248 octets, SHA-256 `3d1b83e458fa5b05d8e3d68920990757c16843bf01e0e1796bf76e52c76ae7b2`. GitHub Pages sert la ressource antérieure; le correctif n’est pas encore accessible aux visiteurs. Les changements sont locaux, non commités et non poussés. Aucun essai S25 n’a été fait pour cette correction. Détails : `VALIDATION.md`, `docs/COMMANDES.md` et `docs/JOURNAL.md`.

## État de publication et essai S25 — 15 décembre 2026

URL publique : https://ayoub-regd.github.io/r506-multimedia/TD5/. Le commit `f0c1c62c5bcbaef724c527c0de8fad67514a018e` a été poussé sur `origin/main`. GitHub Pages répond HTTP 200; douze fichiers (HTML, CSS, modules JavaScript, pages et modèle 3D) ont le même SHA-256 local et distant. La recette mobile publique Playwright passe avec code 0. Dans « Options », les commandes de boussole et de caméra apparaissent et sont activées en contexte HTTPS. Détails et empreintes dans `VALIDATION.md` et `docs/COMMANDES.md`.

La recette locale finale `npm.cmd --prefix TD5/tests run test:essentiel` confirme 19/19 tests Node, la recherche et le routage simulés, le GPS navigateur, l’arrêt/redémarrage et la boussole activée puis arrêtée. La recette Playwright du site public vérifie en émulation mobile la recherche, le trajet simulé, le GPS et la simulation; elle n’envoie pas de charge répétée aux services IGN/OSRM. Le contrôle visuel desktop 390×844 a trouvé zéro erreur console, six avertissements de style MapLibre et des contrôles AR/boussole visibles dans « Options ».

Essai antérieur sur Galaxy S25 sous Chrome Android : caméra arrière et Babylon.js actifs après autorisation, puis flux arrêté à la fermeture; le capteur d’orientation a envoyé un événement. L’interface GPS du site public a affiché 3 à 19 m de précision lors d’un démarrage puis d’un arrêt/redémarrage. Cette vérification physique précède la publication du commit courant. La variation de cap pendant une rotation contrôlée et la précision de la flèche vers l’itinéraire restent à confirmer sur le S25 avec la version publiée. La reconnaissance vocale, les annonces audio, les vues cartographiques expérimentales et le prototype monumental ont aussi des limites documentées.

## Simplification ergonomique mobile — 15 décembre 2026

Après le retour utilisateur sur l’interface téléphone, la version publiée réduit l’écran d’accueil : aide courte et repliée, recherche et carte prioritaires, options GPS secondaires, panneaux vides d’itinéraire masqués et consignes repliées. Sur écran tactile, petit écran ou connexion limitée, Leaflet en plan est le fond par défaut; MapLibre reste disponible sur ordinateur et par `?carte=maplibre`.

Dans la version publiée à cette étape, la boussole et la réalité augmentée étaient désactivées avec l’état « En préparation ». Le commit `f0c1c62c5bcbaef724c527c0de8fad67514a018e` les réactive comme fonctions expérimentales après un clic explicite. GPS, recherche IGN, sélection de destination, calcul piéton FOSSGIS et géométrie de route restent le parcours principal. Les détails d’étapes ne prennent plus l’écran au démarrage.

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

## Confort de recherche et catalogue 3D — 15 décembre 2026

Les changements locaux ajoutent trois GLB CC0 au prototype indépendant (Colisée, pyramide égyptienne stylisée et Tour de Pise), placent le microphone dans la barre de recherche avec transcription visible et rapprochent le choix du fond de carte de la carte. Les fichiers totalisent 4 200 180 octets supplémentaires; chaque modèle se charge uniquement après sélection. La disposition paysage courte garde les actions GPS principales visibles à côté de la carte.

Validations ciblées : `test:voix` passe avec transcription simulée, sélection manuelle de résultat, callback vocal obsolète ignoré et zéro erreur JS; `test:monument-cible` passe après corrections du test, les trois nouveaux GLB chargent et seul un rendu reste actif; `test:essentiel` passe avec 19/19 tests Node et parcours navigateur; `responsive-visuel.mjs` passe en 320×568, 390×844 et 844×390. Aucun test physique de cette version locale, commit, push ni nouvelle archive Drive n’a été réalisé. Les fichiers du site GitHub Pages n’incluent donc pas ces changements.

Limites : catalogue de quatre modèles, pas de recherche mondiale; la pyramide est générique et tous les modèles restent illustratifs, non géoréférencés. La compatibilité vocale dépend du navigateur et les scénarios automatisés simulent la reconnaissance.

## Fonds de carte et ergonomie mobile — 15 décembre 2026

Le menu Leaflet mobile propose désormais Plan OSM, Satellite IGN et Relief IGN. Il est superposé en haut de la carte, à droite des boutons de zoom. Avec MapLibre mobile, il se déplace à gauche pour ne pas bloquer le zoom qui se trouve à droite. Le microphone se trouve entre le champ de recherche et son bouton d’envoi. Les couches IGN sont nommées d’après leurs métadonnées WMTS et signalées comme couvrant la France métropolitaine.

Vérifications locales : métadonnées WMTS et deux tuiles à Nice en HTTP 200; `test:essentiel` 19/19; stabilisation MapLibre cinq modes; responsive 320×568, 390×844 et 844×390. Les tuiles WMTS sont simulées dans les recettes navigateur. Aucun test physique S25, commit, push ou mise à jour Pages. Les échecs de test et corrections sont consignés dans `VALIDATION.md`, `docs/COMMANDES.md` et `docs/JOURNAL.md`.

## Carte agrandissable — 15 décembre 2026

Un bouton superposé sur le plan permet de masquer l’en-tête, la recherche et les panneaux, afin d’utiliser environ 88 % de la hauteur visible pour la carte. « Réduire » ou Échap rétablit la disposition. Leaflet et MapLibre reçoivent chacun leur commande de redimensionnement.

Tests Chromium réussis : trois formats responsive Leaflet avec retour exact à la hauteur initiale et parcours MapLibre conservant le tracé sans nouvelle requête OSRM. Voir les sorties dans `docs/COMMANDES.md`. Les tuiles ne sont pas validées physiquement sur le S25. Les changements restent locaux à TD5, sans publication.


## Guide de prise en main — 15 décembre 2026

L’en-tête contient désormais un guide repliable en étapes simples. Il clarifie le point de confusion principal : « Ma position » affiche et suit le GPS, mais le départ doit ensuite être ajouté depuis « Options GPS » avec « Utiliser ma position comme départ ». Il explique aussi comment sélectionner manuellement un départ, choisir une destination, lancer le calcul, agrandir le plan et traiter un refus GPS.

`node .\TD5\tests\lancer.mjs --essentiel` et `node .\TD5\tests\responsive-visuel.mjs` passent en Chromium. Le guide est visible dans les formats 320×568, 390×844 et 844×390. Le parcours général `node .\TD5\tests\lancer.mjs` s’arrête à son scénario caméra parce que le bouton caméra est désactivé dans Playwright; les contrôles du guide et du refus GPS ont été franchis. Aucun essai physique de cette version sur S25, commit, push ou publication.
## État de publication — 15 décembre 2026

Les modifications applicatives sont sur `origin/main` au commit `6fadcd8e4e5e5078fb71af36588c6295afc008a6`. GitHub Actions a terminé `pages build and deployment` avec succès. La page mise à jour est accessible à https://ayoub-regd.github.io/r506-multimedia/TD5/.

Une vérification anti-cache a confirmé HTTP 200 et l’identité des fichiers HTML, CSS, JavaScript et des quatre modèles GLB servis avec la version locale. Le site public a aussi passé un contrôle Playwright Chromium simulé au format mobile 390×844, sans erreur JavaScript. Ce test n’est pas un essai sur téléphone.

À vérifier encore physiquement sur le Galaxy S25 : autorisation et précision GPS, capteur d’orientation, caméra arrière, libération du flux après fermeture, et reconnaissance vocale. La recette générale Playwright est documentée avec son blocage de bouton caméra; elle ne doit pas être présentée comme une réussite complète. Les détails et empreintes sont dans `VALIDATION.md` et `docs/COMMANDES.md`.

## État après le diagnostic IGN — 16 décembre 2026

La page monuments fonctionne avec la Tour de Pise en Satellite et Hybride MapLibre : hors de l’emprise IGN, le fond mondial reste lisible et le statut explique la couverture. Dans le cœur de la France testé à Paris, les tuiles demandées et le rendu stabilisé ont été observés; la qualité d’une tuile reste variable. Les sorties automatisées et les captures locales sont référencées dans `VALIDATION.md`, `docs/COMMANDES.md` et `docs/JOURNAL.md`.

Les modifications sont locales, limitées à TD5. Aucun commit, push, déploiement GitHub Pages ou nouvel envoi Drive n’a été réalisé; cette correction n’est donc pas encore dans la version publique. Le `HEAD` et `origin/main` observés sont au commit `8bd38a9944f8205b2f5b11658d48abcaa79e0deb`. Les tests de carte sont en Chromium; les essais physiques des capteurs et de la caméra restent distincts et ne sont pas couverts par ce correctif cartographique.
