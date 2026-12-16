# Journal de développement et de validation

## Recherche de projets et composants réutilisables — 15 décembre 2026

**Objectif et hypothèse.** Vérifier s’il existe un projet déjà fait qui réduirait réellement les problèmes d’ergonomie mobile, de routage piéton et d’AR, au lieu de continuer à complexifier TD5. Une page GitHub annoncée comme « mobile-first » ou une bibliothèque AR ne prouve pas à elle seule une fiabilité sur le téléphone de l’étudiant.

**Recherche effectuée.** Requêtes web exactes : `site:github.com "walking navigation" Leaflet JavaScript geolocation OSRM web app`; `site:github.com "pedestrian navigation" "Leaflet" mobile web app`; `site:github.com "turn-by-turn" "routing.openstreetmap.de/routed-foot" Leaflet`; `Leaflet Routing Machine documentation OSRM router profile pedestrian custom endpoint`; `GitHub mobile web AR navigation Babylon.js geolocation compass project`.

**Résultats vérifiables.**

- [TutaMaps](https://github.com/kalaiyx/Tutamaps) est un prototype Leaflet/OSM de navigation piétonne ciblé sur Coimbatore. GitHub affiche une licence MIT, 11 commits et 1 étoile lors de la consultation. Son README décrit plusieurs services et fonctions heuristiques propres au hackathon; cela en fait une référence d’interface, pas une base dont la fiabilité est établie pour Nice ou pour ce TD.
- [TrekkingApp](https://github.com/jlgarciatucci/trekkingapp) fournit un planificateur Leaflet/OSM orienté marche, avec BRouter et OSRM foot en repli, ainsi qu’une interface mobile annoncée. Son périmètre comprend aussi profils de randonnée, profil d’altitude et export; le reprendre ferait entrer du code et des options au-delà du besoin minimal de TD5.
- [Leaflet Routing Machine](https://www.liedman.net/leaflet-routing-machine/api/) possède un panneau de route et un adaptateur OSRM configurables. Sa documentation donne `driving` comme profil par défaut; l’URL de service et le comportement de calcul automatique sont configurables. Cela ne supprime donc pas le choix du serveur piéton et introduirait un panneau d’étapes supplémentaire, précisément gênant sur mobile. TD5 appelle déjà directement routed-foot et n’a besoin que de sa géométrie, distance et durée.
- [AR.js](https://github.com/AR-js-org/AR.js) documente une AR par marqueur et une AR basée sur GPS/capteurs; le dépôt indique l’usage d’A-Frame, Three.js et ARToolKit. L’ancien dépôt GeoAR.js indique que cette fonction a été fusionnée dans AR.js. Ce n’est pas un remplacement minimal du moteur Babylon déjà présent, ni une garantie de stabilité du cap sur un téléphone donné.

**Décision.** Aucun de ces projets n’est importé et aucun code tiers n’est copié. La migration ne réduirait pas les causes concrètes de la page mobile chargée et risquerait de réintroduire des étapes visibles, des services supplémentaires ou des dépendances AR. La version TD5 simplifiée conserve recherche IGN, Leaflet au premier plan sur téléphone, GPS et route FOSSGIS; MapLibre reste testable sur grand écran. Les étapes sont repliées sous la carte. La boussole et la vue AR restent explicitement « en préparation » et n’ouvrent aucun capteur, caméra ou moteur 3D. Cette recherche comparative ne prouve pas que ces projets sont exempts de défauts; elle conclut seulement qu’aucun n’est un remplacement suffisamment simple et adapté aux contraintes de ce TD.

**Sorties et limites de preuve.** Les pages GitHub et la documentation LRM ont été ouvertes avec l’outil de recherche web; elles ont renvoyé les README/API cités ci-dessus. L’outil ne fournit pas de stdout, stderr ni code de processus. Les dépôts n’ont pas été clonés, installés ou testés sur téléphone; aucune compatibilité complète ni qualité d’usage n’est affirmée. Aucun appel n’a été adressé aux services publics de géocodage ou de routage dans cette étude.

**Reconstruction de l’archive après mise à jour documentaire.** Première commande : `powershell.exe -NoProfile -File TD5\logs\raw\build-archive16-revision.ps1`, sortie standard vide, code `1`. stderr : `[System.IO.Path] ne contient pas de méthode nommée « GetRelativePath »`. La version de Windows PowerShell appelée était 5.1; le script avait été validé avec PowerShell 7, qui expose cette méthode. La tentative a laissé un dossier de staging partiel dans `TD5\logs\raw\`, ignoré par Git et exclu du paquet; aucun effacement n’a été tenté. Correction retenue : lancer le script isolé de reconstruction avec `pwsh.exe` 7.6.9 et des chemins de staging distincts. Les traces exactes de stdout/stderr/code restent dans `logs/raw/archive16-revision-build.*`.

La reconstruction isolée avec `pwsh.exe -NoProfile -File TD5\logs\raw\build-archive16-final2.ps1` a ensuite réussi. Sortie : `PACKAGE_SOURCE_FILES=118`, `MANIFEST_ENTRIES_VERIFIED=118`, `ZIP_FILE_ENTRIES=119`, `FORBIDDEN_ENTRIES=0`, `SHA256_MISMATCHES=0`, `ARCHIVE_BYTES=19619872`, `ARCHIVE_SHA256=bf7ad1f653ffb7492b9acea597557da8bc62555acf5574ac574d0f198c0387fb`, code `0`, stderr vide. Cette archive locale intermédiaire est `16 - TD5 - Stabilisation mobile - 15 decembre 2026 FINAL3.zip`. Le présent journal consigne ce résultat; l’archive courante est reconstruite ensuite afin d’inclure cette ligne. Les sorties exactes sont `logs/raw/archive16-final2-build.stdout.txt`, `.stderr.txt` et `.exit.txt`.

## Actualisation de la grille de contrôle — 15 décembre 2026

**Motif.** La réduction du périmètre désactive la caméra AR et la boussole, écarte les mesures avancées de performance, et ramène la recette responsive aux trois formats déjà exécutés. Le bilan T01–T23 du 13 décembre était daté et certaines lignes ne reflétaient plus cet état.

**Mise à jour.** `../VALIDATION.md` conserve la grille historique puis ajoute les statuts courants des tâches affectées. T18 est `NON APPLICABLE` pour une AR active; l’absence de demande de permissions et de chargement Babylon.js depuis l’interface est vérifiée. T19 est `NON APPLICABLE` conformément au périmètre réduit. T20 porte le statut `REUSSI AVEC RÉSERVE`, car les trois vues ont été mesurées en Chromium simulé sans essai physique. T06, T14, T16, T21, T22 et T23 sont également actualisées avec preuves et limites. Les autres tâches gardent leur statut historique et ne sont pas déclarées réexécutées.

**Scan du paquet 16 avant cette actualisation documentaire.** Commande exacte : `pwsh.exe -NoProfile -File TD5\logs\raw\scan-archive16.ps1 -ArchivePath 'TD5\logs\raw\16 - TD5 - Stabilisation mobile - 15 decembre 2026 FINAL4.zip'`. stdout : `ZIP_ENTRIES=119`, `TEXT_FILES_SCANNED=52`, `FORBIDDEN_ENTRIES=0`, `SENSITIVE_PATTERN_FILES=0`. stderr vide, code `0`. Le scan porte sur clés usuelles, chemins utilisateur Windows et courriels; aucun résultat de correspondance n’est imprimé. Les traces exactes sont `logs/raw/archive16-final4-scan.stdout.txt`, `.stderr.txt`, `.exit.txt`. La grille ajoutée après le scan ne contient que statuts et résultats de validation déjà observés; la reconstruction du paquet est relancée après son insertion.

**Faux positif pendant le re-scan.** La commande `pwsh.exe -NoProfile -File TD5\logs\raw\scan-archive16.ps1 -ArchivePath 'TD5\logs\raw\16 - TD5 - Stabilisation mobile - 15 decembre 2026 FINAL5.zip'` a retourné `ZIP_ENTRIES=119`, `TEXT_FILES_SCANNED=52`, `FORBIDDEN_ENTRIES=0`, `SENSITIVE_PATTERN_FILES=1`, stderr vide, code `1`. Le seul résultat provenait de la documentation qui reproduisait littéralement la forme du motif de chemin Windows recherché. Ce n’était pas un chemin utilisateur présent dans le projet. La formulation a été remplacée par une description générique; le paquet est reconstruit avant un nouveau scan. Sorties : `logs/raw/archive16-final5-scan.stdout.txt`, `.stderr.txt`, `.exit.txt`.

**Reconstruction et synchronisation réussies.** `pwsh.exe -NoProfile -File TD5\logs\raw\build-archive16-final5.ps1` a créé `FINAL6.zip`; stdout : `PACKAGE_SOURCE_FILES=118`, `MANIFEST_ENTRIES_VERIFIED=118`, `ZIP_FILE_ENTRIES=119`, `FORBIDDEN_ENTRIES=0`, `SHA256_MISMATCHES=0`, `ARCHIVE_BYTES=19622628`, `ARCHIVE_SHA256=9a7574d10af8e2e393de8d8e5174a8a4cdab469f0d42eabc93d89213c2a40e37`; stderr vide, code `0`. Le scan final avec `scan-archive16.ps1` compte 52 textes et aucun motif sensible/interdit, code `0`. L’archive a remplacé le contenu du même fichier Drive; les métadonnées ont confirmé la taille et le SHA-256. Index et contexte 17 ont été mis à jour puis relus; les deux contiennent la nouvelle empreinte et la recherche comparative. Aucune modification Git hors TD5, aucun commit ni push. Les sorties de commande sont sous `logs/raw/archive16-final5-build.*` et `archive16-final6-scan.*`.

## Correction ergonomique mobile — 15 décembre 2026

**Objectif.** Répondre aux captures et au retour indiquant que la page publiée est trop chargée sur téléphone, masque la carte sous ses étapes et expose une boussole/AR difficiles à utiliser.

**Constats et choix.** La version Pages montrée par les captures ne correspondait pas au travail local récent. Dans l’interface locale, le guide long et les sections vides occupaient le premier écran; les vues MapLibre et l’AR ajoutaient des dépendances peu utiles au parcours mobile. Le projet reste adapté au TD : on garde recherche, GPS, carte et route piétonne; on simplifie l’écran mobile, choisit Leaflet par défaut sur écran tactile ou connexion limitée, et laisse MapLibre accessible sur ordinateur ou explicitement. La boussole/AR restent conservées dans le code mais sont annoncées « En préparation » et désactivées pour ne pas solliciter leurs ressources.

**Modifications.** `index.html` compacte l’aide, simplifie la recherche et replie les options/panneaux secondaires. `app.js` masque les options GPS et panneaux tant qu’ils ne sont pas utiles. `navigator.css` améliore les tailles tactiles, réduit la hauteur de carte en paysage court et garde les actions principales visibles. `carte.mjs` choisit Leaflet selon l’écran et les préférences réseau; `?carte=maplibre` conserve un chemin de vérification MapLibre. Les recettes ont été ajustées pour tester le choix mobile et les états repliés.

**Recette ciblée.** Commandes lancées depuis la racine du dépôt; sorties brutes locales sous `TD5/logs/raw/mobile-ux-20261215-*` (ignorées par Git). Les requêtes IGN, routed-foot et tuiles de l’essentiel sont interceptées avec des données simulées.

| Commande exacte | Entrée et stdout observés | stderr / code |
|---|---|---|
| `npm.cmd --prefix TD5/tests run test:essentiel` | Viewport 390×844, GPS/IGN/OSRM simulés, interactions par clic : aide, recherche, sélection, calcul, démarrage/arrêt GPS, recentrage, départ GPS, simulation. `tests 19`, `pass 19`, `fail 0`; parcours Chromium vérifie une seule requête d’itinéraire, détails repliés et AR/capteurs inactifs. La sortie complète est `logs/raw/mobile-ux-20261215-essentiel.stdout.txt`. | stderr vide; `logs/raw/mobile-ux-20261215-essentiel.exit.txt` = `0`. |
| `node .\TD5\tests\responsive-visuel.mjs` | Viewports 320×568, 390×844, 844×390; stdout : respectivement `documentWidth=320/390/844`, `engine=Leaflet`, `coreActionsVisible=true`, `emptyRoutePanelsHidden=true`, `smallTargets=[]`; hauteurs visibles de carte 216/321/128 px. Captures finales `docs/preuves/TD5-RESPONSIVE-*-20261214230619.png`. La carte utilise des tuiles SVG fictives. | stderr vide; code `0`, fichier `logs/raw/mobile-ux-20261215-responsive.exit.txt`. |
| `node .\TD5\tests\lancer.mjs --stabilisation` | Chromium 158.0.8127.108; stdout confirme départ manuel, étape et destination, route à trois points; halo et route conservés au zoom dans quatre vues; aucun appel de routage à la bascule de vue; simulation et restauration du cadrage vérifiées. Sortie complète `logs/raw/mobile-ux-20261215-maplibre.stdout.txt`. | stderr vide; code `0`, fichier `logs/raw/mobile-ux-20261215-maplibre.exit.txt`. |
| `git diff --check` | Aucun problème d’espacement signalé. | stderr vide; code `0`. |

**Erreurs et corrections.** Une première recette responsive cherchait la classe Leaflet comme élément enfant alors que la bibliothèque pose `leaflet-container` directement sur `#carte`; le sélecteur du test a été corrigé. Les mesures ont aussi révélé que, en paysage court, les actions principales sortaient du premier écran; la règle CSS paysage a été ajustée et la recette relancée. Le libellé du sélecteur Destination était tronqué sur petit écran; largeur et placeholder ont été adaptés. Les trois recettes finales passent. Aucun appel n’a été envoyé aux services publics pendant les scénarios simulés.

**Limites.** Tests Chromium en émulation de viewport, pas sur un téléphone réel. Les captures responsive valident la disposition et les cibles tactiles, pas la qualité ou la disponibilité des tuiles. Aucune modification publiée : le site Pages reste sur la révision déjà en ligne. Aucun commit/push.

## Contrôle comparatif GitHub Pages — 15 décembre 2026

**But.** Vérifier pourquoi les améliorations locales ne correspondent pas à l’interface sur le téléphone et établir l’état réellement publié avant toute demande de publication.

**Actions navigateur.** `mcp__playwright__browser_tabs({action:"new", url:"https://ayoub-regd.github.io/r506-multimedia/TD5/"})`; puis `mcp__playwright__browser_resize({width:390,height:844})`; enfin `mcp__playwright__browser_evaluate` pour remonter à `scrollY=0`, relever les boîtes DOM et les styles calculés. `mcp__playwright__browser_network_requests({static:true,all:true})` et `mcp__playwright__browser_console_messages({level:"error",all:true})` ont contrôlé les ressources et erreurs. Les outils MCP ont retourné des résultats réussis; aucune sortie de processus/stdout/stderr ni code de shell n’est fournie par ces appels.

**Résultats observés.** Page HTTP 200; `navigator.css` HTTP 200; style calculé `system-ui, sans-serif`; 0 erreur console et 6 avertissements. Le DOM public porte encore l’ancien formulaire/guide, l’option « Activer la boussole » et le bouton AR. À 390×844, hauteur du document 2 501 px, champ de recherche top=352 px, carte top=835 px, GPS top=1 420 px et calcul top=1 612 px. MapLibre est le moteur et charge son CSS/JS, le style OpenFreeMap et des ressources vectorielles. Ainsi, l’ancienne version pousse la carte et les actions principales hors du premier écran mobile; la feuille CSS n’est pas absente sur cette URL.

**Comparaison.** La recette locale finale au même viewport indique recherche top=58 px, carte top=113 px, hauteur visible de carte=321 px, moteur Leaflet et actions principales visibles. Les détails chiffrés et captures finales restent dans `../VALIDATION.md` et `docs/preuves/TD5-RESPONSIVE-*-20261214230619.png`.

**Conclusion / état.** Cause confirmée : la correction locale n’est pas dans la version GitHub Pages actuellement servie. L’ancienne page charge ses styles, mais son contenu mobile est excessivement long et utilise MapLibre au démarrage. Aucun commit ni push n’a été exécuté, conformément à la consigne d’autorisation explicite. Pour éviter toute ambiguïté, le lien Pages correct est `https://ayoub-regd.github.io/r506-multimedia/TD5/`.

## Paquet de transmission Drive 16 — 15 décembre 2026

**Objectif.** Mettre à jour le paquet de reprise pour que ChatGPT et l’étudiant disposent de l’état local exact, des preuves de validation et de l’écart avec la page publiée.

**Contrôle préalable.** `git ls-files --cached --others --exclude-standard -- TD5` puis filtrage des chemins `logs/`, `node_modules`, rapports Playwright, archives, logs, `.env` et fichiers temporaires. 118 fichiers source/preuve conservés. Une recherche de motifs de clés privées, tokens connus, affectations de secrets et paramètres de signature a scanné 51 fichiers texte : zéro fichier correspondant. La liste ne comprend aucun log brut, dépendance installée, ZIP imbriqué ni fichier temporaire.

**Construction et extraction.** Commande de construction exécutée depuis la racine : `& $script 1> $stdoutPath 2> $stderrPath`; le script PowerShell complet est conservé localement sous `TD5/logs/raw/build-archive16.ps1`. Les chemins de sortie contiennent les stdout/stderr et codes de chaque tentative.

| Tentative | Entrée / stdout observé | stderr / code | Cause et correction |
|---|---|---|---|
| 1 | Script `build-archive16.ps1`; stdout vide. | `ParserError` ligne 73 : `Unexpected token 'archive'`; code `1`. | Apostrophe typographique dans chaîne simple PowerShell. Libellé remplacé par une chaîne sans apostrophe. Traces `archive16-build-attempt1.*`. |
| 2 | 118 fichiers copiés; la vérification s’est arrêtée avant réussite. | `Échec manifeste : 118 lignes, 118 écarts.`; code `1`. | Préfixe de chemin `TD5/` ajouté deux fois aux entrées du manifeste. Calcul corrigé par rapport au staging. Traces `archive16-build-attempt2.*`. |
| Finale | `PACKAGE_SOURCE_FILES=118`; `MANIFEST_ENTRIES_VERIFIED=118`; `ZIP_FILE_ENTRIES=119`; `FORBIDDEN_ENTRIES=0`; `SHA256_MISMATCHES=0`; `ARCHIVE_BYTES=19614972`; SHA-256 exact dans stdout local et index Drive. | stderr vide; code `0`. Extraction neuve, 118 hashes comparés. | Manifeste recalculé puis confirmé après extraction. |

**Audit de chemin.** Une première expression regex PowerShell invalide a produit `Invalid pattern ... Not enough )'s`; cette sortie n’a pas été utilisée. Le filtre corrigé utilise des tests littéraux de chemins; résultat final : `PACKAGE_FILES=118`, `TEXT_FILES_SCANNED=51`, `SENSITIVE_PATTERN_FILES=0`, `LOG_FILES_INCLUDED=0`, `DEPENDENCY_FILES_INCLUDED=0`, `TEMP_OR_ARCHIVE_FILES_INCLUDED=0`, code `0`.

**Opération refusée.** Le nettoyage manuel récursif des dossiers de staging d’une tentative ratée a été refusé par la politique de création de processus (`CreateProcess ... Rejected by policy`). Aucun fichier n’a été supprimé ni protection contournée. Ces artefacts restent confinés à `TD5/logs/raw/`, ignoré par Git et exclu de l’archive. La construction finale a contrôlé le chemin de ses propres dossiers et les a nettoyés après validation.

**Drive.** Archive 16 déposée dans le dossier TD5, ID `1GqYw3xtKGyotQUDK_sBvNz0AALoxBseh`, https://drive.google.com/file/d/1GqYw3xtKGyotQUDK_sBvNz0AALoxBseh/view?usp=drivesdk. `success=true`; les métadonnées Drive donnent 19 614 972 octets et le même SHA-256 que le fichier local. Les documents GPT `00 - Index de reprise GPT.md` et `17 - Contexte de reprise ChatGPT - TD5.md` ont été mis à jour en place et relus. L’archive 14 et l’archive 15 restent intactes.

**Limite de publication.** Le ZIP décrit la version locale corrigée. GitHub Pages sert encore l’ancienne interface jusqu’à autorisation explicite de commit/push et vérification après propagation.

## Reprise finale de validation — 12 décembre 2026

Objectif : reprendre les contrôles commencés avant l’interruption de quota, sans rejouer les suites réussies, sans fonctionnalité ni commit. Révision observée : ea32744a1b79e45b4fb83de25266623586345eb7; main = origin/main. Les journaux complets de cette reprise sont sous ../logs/raw/confidence-*; le registre des commandes est dans COMMANDES.md.

Unitaires/fuzz (16/16), mutations (10/10), Playwright standard/avancé, test 3D réel, régression monument, transitions et matrice Chromium/Firefox/WebKit : tous code 0, stderr vide. Le parcours du site Pages est également code 0. Les clics/taps sont automatisés; les appareils et leurs permissions sont simulés. Voir VALIDATION.md pour les limites.

IGN et routed-foot ont reçu une requête chacun : HTTP 200 dans les deux cas; IGN donne trois entités, routed-foot renvoie Ok, 393,1 m, 382,9 s et sept étapes. Dix ressources GitHub Pages ont répondu HTTP 200 et correspondent aux octets locaux par SHA-256.

Deux erreurs auxiliaires ont été reproduites puis corrigées :

1. Le premier vérificateur de hash cherchait les fichiers à la racine du dépôt. index.html ne correspondait pas et les autres lectures retournaient ENOENT. Le correctif ajoute le répertoire TD5; les dix comparaisons passent. Aucun défaut applicatif.
2. Le premier extracteur de captures ne normalisait pas les séparateurs Windows des noms ZIP et s’arrêtait avant extraction sur Entrée absente. Le correctif compare les noms après normalisation, vérifie les 43 entrées contre le manifeste SHA-256 et restaure quatre captures déjà archivées. Aucun parcours visuel n’a été rejoué.

Le ZIP existant téléchargé depuis Drive conserve le SHA-256 précédemment enregistré : 45A47FD6C59B50C318BAA3D94CD48B470B0AE1675FD826F703DFBB07CFC54086. Sa somme et les 43 entrées du manifeste ont été revérifiées avant extraction. La reconstruction et le remplacement en place de l’archive 10 sont consignés dans COMMANDES.md. Les traces brutes restent locales et ignorées par Git.

Pas d’essai physique de GPS, caméra, orientation ou audio. Aucun commit/push pendant cette reprise.

Date des opérations : 11 décembre 2026 (Europe/Paris). Base Git au départ de la présente série : `823a552ae9392f78bb964a43bcdf69d0ddf0213c` sur `main`. Les sorties brutes sont conservées dans `../logs/raw/`, ignoré par Git et exclu de l’archive Drive. L’état de publication de la série est indiqué dans la dernière section, après les preuves correspondantes.

## Reproductions et corrections

| ID / heure locale | Résultat observé | Action et résultat suivant |
|---|---|---|
| `TD5-20261211-REPRO-A`, 14:46 | Échec Playwright : au retour vers le début du trajet, la distance restante restait à 70 m. | Ajout d’une sélection de segment cohérente au voisinage d’un croisement et d’une confirmation sur deux mesures GPS distinctes avant un retour important. Le parcours vérifie ensuite le retour confirmé. |
| `TD5-20261211-REPRO-B`, 14:47 | Un tracé se terminant à environ 40 m de sa destination affichait pourtant 0 m restant sur la géométrie routée. | Ajout d’un avertissement explicite « à vol d’oiseau »; le guidage n’affirme plus qu’un chemin piéton existe entre la fin OSRM et la destination. Le test Playwright vérifie cet écart et l’absence de fausse arrivée. |
| `TD5-20261211-UNIT-01`, 14:52 | Un test de distance échouait : la fixture calculait 2 291,83 m au lieu des 40 m attendus, à cause d’une conversion degrés/radians incorrecte dans le test. | Correction de la fixture; `TD5-20261211-UNIT-02` à 14:54 : 7 tests unitaires passés, code 0. Aucun défaut de calcul applicatif n’était mis en cause par cet échec. |
| `TD5-20261211-SUITE-01` et `SUITE-02`, 14:55 | Les anciens scénarios s’arrêtaient à l’attente attendue d’un second fix de retour, puis d’un second fix pour confirmer un grand saut GPS. | Mise à jour des scénarios pour envoyer des mesures distinctes et cohérentes. `TD5-20261211-SUITE-03`, 15:00–15:01 : suite complète pré-voix réussie. |
| `TD5-20261211-SUITE-04` / `SUITE-05`, 15:03–15:05 | La simulation vocale terminait aussi le scénario censé garder le micro en attente. L’attente Playwright expirait; le diagnostic montrait « Écoute terminée sans résultat ». | Cause identifiée dans le faux moteur de test : il envoyait `onend` dans le mode « attente ». Le simulateur a été corrigé pour laisser l’écoute ouverte. Le code réel a aussi reçu un nettoyage défensif lors d’un événement `error`. |
| `TD5-20261211-PLAYWRIGHT-07`, 15:07 | Sortie 0. Chromium 158.0.8127.108 : 10 groupes Playwright réussis, notamment voix, permission refusée, absence d’API, GPS, caméra simulée, route et WebGL indisponible. | Aucune erreur JavaScript non gérée. Le même lancement a vérifié que la transcription n’apparaît pas dans les logs. |
| `TD5-20261211-SCREENSHOT-01` / `SCREENSHOT-02`, 15:15 | Le premier script de capture ne résolvait pas Playwright depuis le dossier de logs. | Résolution du module par rapport au package de tests; captures mobile et ordinateur réussies sous Chromium, sans `pageerror`. |
| `TD5-20261211-SERVICE-01`, 15:09 | Une requête IGN réelle a reçu 3 propositions. Une requête réelle au chemin `routed-foot/.../driving` a répondu `Ok` : 3 337 m, 2 673 s, 1 segment de trajet et 59 étapes (moyenne calculée : 4,5 km/h). | Vérification à faible volume; ce résultat confirme la disponibilité ponctuelle, pas une garantie future. Le profil `foot` est également déclaré dans la configuration publique OSRM citée dans `SOURCES.md`. |
| `TD5-20261211-SERVICE-02` à `SERVICE-05`, 15:17–15:23 | Les recherches IGN par défaut « Tour Eiffel » et « Tour Eiffel Paris » retournaient des adresses de rues. La requête officielle `index=poi` a renvoyé le POI « Tour Eiffel », Paris, catégorie « monument ». Une sortie PowerShell initiale ne formatant pas les propriétés correctement a été répétée. La seconde lecture du routage confirme 59 étapes, toutes `walking`. | Ajout de la recherche conjointe adresses + POI, fusion dédupliquée et résultat partiel si une source échoue. Le test Playwright vérifie l’index POI, le choix manuel du monument et la conservation des résultats d’adresse si POI répond HTTP 503. |
| `TD5-20261211-SUITE-06`, 15:21 | Code 0 : 7 tests unitaires et 10 groupes Playwright réussis avec la recherche adresse/POI, les erreurs partielles et les tests précédents. | Résultat combiné après correction des tests et intégration de l’index POI. |
| `TD5-20261211-STATIC-01` / `STATIC-02`, 15:25 | Le premier contrôle `git diff --check` a signalé un caractère CR final dans la dernière ligne de `../VALIDATION.md`. | Fichier normalisé en LF. Le contrôle final passe; `node --check` passe sur les six fichiers JavaScript contrôlés et le statut Git ne contient que des chemins sous TD5. |

## État de la modification après SUITE-06 (historique, 15:25)

- Tous les changements de code sont confinés à `TD5/`; aucun TD1–TD4 n’a été modifié.
- Les liens TD5 de l’index racine et du README racine existaient déjà et n’ont pas été modifiés dans cette poursuite.
- À ce point du journal historique, la branche locale était `main`, au même SHA que `origin/main`; l’état de publication ultérieur est décrit dans la section des correctifs vocaux et GPS ci-dessous.
- L’observation GitHub Pages de cette étape concernait la version antérieure. Le contrôle final après le push est consigné dans le rapport de publication joint à l’archive Drive.
- Les tests Playwright sont simulés pour les coordonnées, itinéraires et permissions. Ils ne constituent pas une validation physique d’un smartphone.

## Logs détaillés

Les métadonnées des opérations et les fichiers stdout/stderr portent les IDs ci-dessus dans `../logs/raw/`. Ils sont conservés localement pour audit, ignorés par Git et exclus du ZIP Drive. Les extraits expurgés et résultats synthétiques sont documentés ici, dans `COMMANDES.md` et `../VALIDATION.md`.

## Poursuite de la documentation et préparation de l’archive

Les entrées ci-dessous sont ajoutées après les opérations correspondantes et indiquent les résultats réellement observés. Les lignes de commande complètes ne sont pas reconstituées lorsque seul un libellé de métadonnée a été conservé; voir `COMMANDES.md`.

| ID / heure locale | Opération | Résultat observé |
|---|---|---|
| `TD5-20261211-DOCS-01`, 15:33 | Création de `docs/` et déplacement des documents historiques `JOURNAL.md` et `SOURCES.md` depuis la racine TD5. | stdout : `JOURNAL.md`, `SOURCES.md`; stderr vide; code 0. Contenu conservé et liens internes mis à jour. |
| `TD5-20261211-DOCS-02`, 15:39 (seconde non capturée) | Ajout des documents demandés `COMMANDES.md`, `AUDIT.md`, `ETAT_PROJET.md` et d’extraits expurgés sous `preuves/`; mise à jour des références. | Application du patch réussie; aucun stdout/stderr shell applicable. Les documents distinguent les commandes exactes des libellés historiques et ne reconstituent pas les logs indisponibles. |

## Correctifs vocaux et GPS, une recette complète finale

| ID / heure locale | Opération | Résultat observé |
|---|---|---|
| `TD5-20261211-VOICE-REPRO-01`, 16:40:00–16:40:01 | `node TD5/logs/raw/reproduire-voix-obsolete.mjs`, code 1 attendu pour la reproduction. | Après l’erreur et le redémarrage, l’ancienne méthode `onend` a changé le bouton (« Arrêter l’écoute » vers « Recherche vocale »), `aria-pressed` (`true` vers `false`) et le statut actif. Garde d’identité ajoutée avant toute mutation d’interface; le test de régression appelle la fin tardive de l’ancienne instance.
| `TD5-20261211-GPS-REPRO-01`, 16:40:28 | `node --test TD5/tests/navigation.test.mjs`, code 1 attendu pour la reproduction. | Entrée : précédent=120 m, précision=10 m, estimation 100 m/écart latéral 2 m à t=1 000 ms, puis 99 m/écart 2 m à t=601 000 ms. Sortie capturée : `99 !== 120`; deux mesures séparées de 600 000 ms confirmaient le même retour. Ajout d’une expiration à 15 000 ms, d’une paire fraîche et du nettoyage en cas d’horloge/mesure invalide.
| `TD5-20261211-SUITE-07`, 16:51:14–16:51:22 | `npm.cmd --prefix TD5/tests test`, code 1. | 9 tests unitaires passaient. Un scénario Playwright attendait une progression confirmée, mais le second fix réutilisait le timestamp du fix précédent et était correctement traité comme doublon. Le mock de ce contexte a été remplacé par des timestamps simulés strictement croissants.
| `TD5-20261211-SUITE-08`, 16:54:18–16:55:11 | `npm.cmd --prefix TD5/tests test`, code 1. | 9 tests unitaires passaient. Le contexte Playwright séparé de fin de route conservait la géolocalisation native; son timestamp dupliqué empêchait le second fix de confirmer la fin calculée. Le contexte a reçu le même mock déterministe.
| `TD5-20261211-SUITE-09`, 16:56:36–16:57:16 | `npm.cmd --prefix TD5/tests test`, code 0. | 9/9 tests unitaires et 10 groupes Playwright Chromium 158.0.8127.108 réussis; aucune erreur JavaScript non gérée. Le stdout exact sans données personnelles et le statut stderr vide sont conservés dans `preuves/TD5-20261211-SUITE-09.txt`.

La durée maximale de 15 000 ms est un seuil applicatif explicite, aligné en ordre de grandeur avec le timeout GPS de 15 s déjà configuré. Ce n’est pas une cadence promise de `watchPosition()`. Le navigateur horodate les mesures à l’acquisition; une confirmation arrivée hors délai repart d’une nouvelle paire.

Les contrôles HTTP de GitHub Pages et le transfert de l’archive Drive sont consignés dans un relevé de publication séparé, ajouté à l’archive après vérification effective. Les journaux bruts restent ignorés par Git et ne sont pas inclus dans le ZIP.

Les essais de publication de l’ancienne série sont historiques et ne prouvent pas que les nouveaux ajouts sont déployés. La nouvelle archive est créée séparément après les contrôles d’exclusion, d’extraction et de SHA-256; le fichier ZIP ne contient pas son propre reçu Drive.

## Audit et enrichissement local — 11 décembre 2026

Les sources ouvertes pour l’étude sont répertoriées avec leurs conclusions dans `SOURCES.md` : pages officielles Babylon.js, TensorFlow.js, ml5.js, IGN/data.gouv.fr, OpenStreetMap et iTowns; fiche, manifeste et licence du modèle Grab3D. Aucune charge de tests n’a été envoyée à IGN, routed-foot ou OSM durant cette étape.

| ID / commande exécutée | stdout | stderr / code | Résultat et justification |
|---|---|---|---|
| `TD5-20261211-ADV-01` — `node TD5/tests/lancer.mjs --avance` avec sorties redirigées vers `continuation-avance-01.*` | `[TEST] Navigateur chromium 158.0.8127.108.` | Assertion caméra, code 1; stderr enregistré dans `continuation-avance-01.stderr.txt`. | Le banc attribuait `tracks[0]` à la première demande. La demande 1 était différée et sa piste était créée après la piste de la demande 2; assertion inversée, pas défaut produit. Test modifié pour comparer `track.request`. |
| `TD5-20261211-ADV-02` — `node TD5/tests/lancer.mjs --avance` | 8 lignes `[TEST]`, stderr vide | Code 0; `continuation-avance-02.stdout.txt`. | Vérification de l’index de piste par demande. Ce run a précédé le test de reconnexion sur piste terminée. |
| `TD5-20261211-AR-01` — `node TD5/tests/lancer.mjs --avance` | 8 groupes, y compris paysage, flux obsolète arrêté, fermeture pendant chargement et GLB réel | Code 0; `continuation-avance-03.stdout.txt`; stderr vide. | Après la fin d’une piste, le test masquait puis réaffichait la page et vérifiait une nouvelle caméra sans boucle Babylon supplémentaire. Le code vide maintenant la référence du flux et détache la vidéo. |
| `TD5-20261211-SUITE-10` — `npm.cmd --prefix TD5/tests test` | 15/15 unitaires puis début Playwright | Timeout 15 s dans `parcours.mjs`, code 1; `finale-suite-01.*`. | L’ancien test envoyait un fix daté de 60 s avant la position courante et attendait que cette mesure remplace la position. Le garde d’horodatage l’ignore correctement. Test revu pour vérifier l’état inchangé et simuler séparément l’écoulement du temps. |
| `TD5-20261211-SUITE-11` — `npm.cmd --prefix TD5/tests test` | 15/15 unitaires | TypeError `assert.equal is not a function`, code 1; `finale-suite-02.*`. | Le helper de cette suite est une fonction booléenne; l’appel de méthode était erroné dans le test ajouté. Appel corrigé sans réduire l’assertion. |
| `TD5-20261211-SUITE-12` — `npm.cmd --prefix TD5/tests test` | 15 unitaires, 10 groupes parcours, 8 groupes avancés; code final **0** | stderr vide; `finale-suite-03.stdout.txt` et `finale-suite-03.stderr.txt`. | Recette complète après corrections : fix GPS ancien préservé, horloge avancée pour la mesure réellement ancienne, démo arrêtée en arrière-plan, camera ended reconnectée, WebGL cycle, requêtes retardées et catalogue 3D borné. Aucun `pageerror`. |
| `TD5-20261211-MATRIX-01` — `node TD5/tests/lancer.mjs --matrice` | Chromium 158, Firefox 162, WebKit Playwright 27.2; sorties dans `finale-matrice-01.stdout.txt` | Code 0; stderr vide. | Les trois parcours d’interface passent. Une observation WebKit a rapporté la carte non initialisée, sans statut de réponse CDN capturé; aucune cause n’est attribuée. |
| `TD5-20261211-WEBKIT-02` — `node TD5/tests/lancer.mjs --matrice --webkit` | Ressources `leaflet.css`, `leaflet.js`, `marker-shadow.png`, `marker-icon.png` : HTTP 200; Leaflet initialisé | Code 0; stderr vide; `finale-webkit-reprise-02.stdout.txt`. | Diagnostic ciblé; WebKit simulé, pas appareil iOS. Le flux caméra et SpeechRecognition restent absents dans ce moteur Playwright, avec repli application. |

Le contrôle de charge 3D de 50 réaffichages est conservé dans `performance-monument-50cycles.stdout.txt`. Le littéral complet de son ancienne commande PowerShell n’a pas été conservé dans le journal d’origine; il n’est pas reconstitué ici. Résultat mesuré : un transfert du modèle, 50 sélections cache 43–76 ms (médiane 55), heap JS après GC +916 780 octets aux points comparés; GPU exclu. Avant le cache, `performance-monument-04.stdout.txt` indique 4 transferts GLB et 7 526 564 octets visibles. Le banc et les limites sont décrits dans `../VALIDATION.md`.

Le scan initial de secrets a aussi fait correspondre son motif littéral conservé dans `COMMANDES.md`; c’est un faux positif documentaire connu. Le contrôle final exclut ce fichier de motif, inspecte séparément les sources candidates et recherche les chemins utilisateurs sans les inclure dans les logs.

## Préparation de la publication de la série actuelle

Les extraits expurgés de `finale-suite-03` et `finale-matrice-01` sont dans `preuves/`; leurs stdout sources, stderr vides et codes de sortie sont vérifiés dans `../logs/raw/`. Ils attestent des validations locales simulées. Les anciens contrôles HTTP du site ne sont que des preuves historiques et ne sont pas utilisés pour affirmer que le code de cette série est publié. Les réponses Pages de `monuments.html`, `monuments.js` et du modèle GLB seront ajoutées après le push autorisé.

Le staging a d’abord échoué à `git diff --cached --check` (code 2) : les 14 lignes du fichier de licence CC0 nouvellement ajouté contenaient des fins CRLF interprétées comme espaces finaux. Le seul fichier de licence a été normalisé en LF, sans modification de son texte. `git add -- TD5/assets/eiffel-tower-LICENSE.txt` retourne 0 et le contrôle stagé répété retourne 0 (`STAGED_DIFF_CHECK=PASS`). L’asset GLB est inchangé.

La première tentative de création du commit via `Start-Process -ArgumentList @('commit','-m',...)` a retourné 1 : le lancement Windows a séparé le texte du message et Git a répondu par des erreurs `pathspec`; aucun commit n’a été créé. La commande directe avec l’argument `-m` correctement cité est utilisée pour la reprise; son résultat sera ajouté après exécution.

## Publication confirmée sur GitHub Pages

Le commit applicatif `098948fc3a4e76e182cb9a32741961cff0daaf34` a été créé avec le message demandé et poussé sur `origin/main` (code 0). La branche distante a été relue avec `git ls-remote`; son SHA correspond au commit local. Les fichiers `monuments.html`, `monuments.js` et `assets/eiffel-tower-light.glb` ont été téléchargés par HTTPS depuis Pages avec un paramètre de cache lié au SHA. Tous répondent HTTP 200 et leurs SHA-256 correspondent aux octets locaux; le GLB fait 1 593 236 octets et sa signature est `glTF`. Les résultats complets et commandes sont dans `COMMANDES.md`; sorties brutes locales dans `../logs/raw/release-10-pages-check.*`.

Cette preuve postérieure au push établit la présence des nouveaux fichiers. Les vérifications HTTP des versions précédentes restent historiques et ne sont pas réutilisées comme preuve de cette publication.

## Campagne ciblée de reprise — 11 décembre 2026

Base examinée : `5aa76fcd0212624ed8d0a94772ee5be893858b8a`. Cette reprise ne refait pas l’audit général et ne publie pas les correctifs locaux.

| Événement | Résultat vérifié et explication |
|---|---|
| Recette de Pages | `node TD5/tests/lancer.mjs 'https://ayoub-regd.github.io/r506-multimedia/TD5/'` : code 0. La version publique s’ouvre réellement, mais les réponses d’API et de périphériques sont simulées/interceptées. Les traces exactes conservées localement sont `targeted-pages-functional.*`. |
| Défaut de reprise du modèle | Reproduction : charger la Tour Eiffel, rechercher le Colisée (aucun modèle au catalogue), masquer puis réafficher la page; l’état annonçait à tort le chargement et démarrait une boucle vide. Cause : le callback de visibilité se fondait sur l’ancien conteneur Babylon conservé en cache. Correction locale dans `monuments.js` : indicateur de modèle effectivement ajouté à la scène, réinitialisé à la libération; reprise conditionnée par cet indicateur. Régression `monuments-cibles.mjs` : aucun faux succès ni boucle après Colisée; un modèle réellement chargé reprend correctement. Deux demandes GLB retardées et choix rapides : seule la sélection courante demeure active, une boucle. |
| Valeurs extrêmes de cap | Le fuzz initial a reproduit `NaN` pour `angleRelatif(Number.MAX_VALUE, -Number.MAX_VALUE)` : la soustraction débordait avant la normalisation. Correction locale dans `navigation.mjs` : normaliser les deux entrées avant soustraction; assertion ajoutée à `navigation.test.mjs`. La campagne reproductible finale passe 13/13 tests pour 10 000 valeurs produites avec la graine `0x5eed5eed`, dont 3 000 géométries dégénérées. |
| Mutation testing | Dix altérations ciblées furent introduites uniquement dans des copies temporaires. Chaque défaut a provoqué au moins un échec d’assertion; le lanceur global a terminé à 0 et le score est 10/10. Aucun mutant n’a été gardé. |
| Données et affichage hostile | Le parcours final couvre structures IGN/OSRM incohérentes, coordonnées invalides, réponses retardées, réseau/HTTP en erreur, libellé HTML injecté rendu comme texte, et anonymisation des journaux. Code 0; données de réseau fournies par les fixtures Playwright, pas par des charges publiques. |
| Sorties de page | Le parcours ciblé vérifie bouton précédent/suivant entre la navigation et les monuments, arrêt du watcher GPS et de la piste caméra, destruction du moteur, zéro boucle et absence de reprise automatique. Code 0; périphériques simulés. |
| Clavier et rendu | Tab et Entrée atteignent la recherche et le résultat; l’anneau de focus 3 px est visible. Captures bureau/mobile (1365×900 et 390×844), sans débordement horizontal ni exception. Deux premiers essais ont révélé un 404 du serveur temporaire Windows avant le chargement; racine normalisée par `path.resolve()`, passage final code 0. Les captures sont dans l’archive Drive 10. |

Toutes les sorties détaillées et codes sont référencés dans `COMMANDES.md`; sorties brutes locales sous `../logs/raw/`, exclues de l’archive. Git reste sur la base de campagne et aucun commit/push n’a été effectué. Les détails d’archive et son lien sont inscrits dans `ETAT_PROJET.md` après vérification Drive.

## Conservation de l’archive 10 dans Drive

Le dossier Drive contenait déjà l’archive 10. Afin d’éviter un doublon ambigu, son fichier existant a été remplacé en place par l’archive de la campagne ciblée, en conservant son nom et son identifiant `1Y6VcrYBH7h6y2GWWg1C7IrdOmhQ0J5gh`. Le paquet comprend les sources TD5, tests et documents actuels, un manifeste SHA-256 et quatre captures; il exclut `logs/raw/`, `node_modules`, secrets détectables et chemins de compte local. Une extraction neuve a été vérifiée : 43 fichiers de contenu retrouvaient tous le SHA-256 du manifeste; les quatre PNG sont inclus dans ce compte.

L’outil `google_drive_update_file` a accepté le ZIP en `application/zip`; `get_file_metadata` confirme ensuite le même ID, le nom attendu, la taille et l’empreinte SHA-256 distante égales aux valeurs locales. `list_folder_page` retrouve le même fichier dans le dossier. L’URL durable est inscrite dans `ETAT_PROJET.md`; le hash final est communiqué dans le bilan, hors de l’archive pour éviter une empreinte autoréférentielle. Les sorties de construction et métadonnées sont conservées dans `../logs/raw/targeted-build-archive10.*` et `targeted-drive-archive10-result.json`.

## Consolidation des tests — 11 décembre 2026

Le runner réutilisable `tests/mutation-runner.mjs` copie uniquement `navigation.mjs` et ses tests unitaires/fuzz dans des variantes sous le dossier temporaire système. Il n’emploie aucun chemin de compte Windows et refuse de supprimer un dossier situé hors du préfixe temporaire qu’il a créé. Le classificateur est exercé avec trois cas : assertion Node réellement échouée, exception `TypeError` et erreur de lancement. Seule la première catégorie compte comme mutation détectée; une mutation non compilable, un échec de spawn ou une exception est une erreur du test et fait échouer le runner.

`npm.cmd --prefix TD5/tests test` a été exécuté une fois. Le stdout confirme 16/16 tests unitaires/fuzz, les dix assertions mutées, les suites Playwright standard/avancée, GLB/Babylon réel, régression 3D ciblée et transitions; stderr vide et code 0. Le résumé affichait par erreur `0/10` à cause d’une faute d’identifiant dans le calcul agrégé. Les dix lignes individuelles étaient `echec-assertion`; correction du champ et ajout d’une assertion qui interdit désormais un score inférieur à 10/10. Puis seule la commande `node TD5/tests/mutation-runner.mjs` a été exécutée à nouveau : probes assertion/TypeError/spawn corrects, 10/10 détectées, code 0. Le parcours consolidé complet n’a pas été rejoué.

Les détails, entrées et extraits stdout/stderr/code sont dans `COMMANDES.md`; sorties intégrales sont conservées sous `../logs/raw/final-consolidee.*` et `final-mutations-corrected.*`. La recette a seulement des API et périphériques simulés; la dépendance Babylon/CDN et le GLB local constituent le test 3D. La publication autorisée et sa comparaison SHA-256 sont archivées après vérification, sans confondre résultat simulé et résultat d’appareil réel.

## Correctifs ciblés caméra — 12 décembre 2026

Base au départ : `ea32744a1b79e45b4fb83de25266623586345eb7`; Node.js `v24.16.0`. L’audit indépendant fourni (`audit-camera-td5.mjs`, SHA-256 `37a507da12d2493dd857b67837c6fa1d4685838853b639dd091aced92e126345`) a été extrait sans modification dans un dossier temporaire. Son exécution avant correctif sur `TD5/ar.js` termine code 1, stderr vide, `DEFECTS=2`.

Reproductions avant correctif :

- Après échec de Babylon.js puis masquage de page : `hidden=true`, `trackStopped=false`, `videoAttached=true`. `libererRendu()` retirait aussi `visibilitychange`, événement appartenant à la session caméra; le fallback 2D laissait donc caméra et vidéo actives en arrière-plan.
- Après résolution tardive du premier `video.play()` : le flux 2 était attaché et actif avant la résolution, puis `newAttached=false`, `sessionFlux=false`; la fermeture laissait `newStopped=false`. Les deux appels partagent le même objet session, donc `session === courante` seul ne prouvait pas que l’ancien flux possédait encore `courante.flux` ou `video.srcObject`.

Correctif minimal dans `ar.js` : `libererRendu()` ne gère plus l’écouteur de visibilité. `fermer()` retire cet écouteur au niveau de la session caméra. Après une lecture vidéo obsolète, le code arrête son flux local mais ne vide les références que si `courante.flux === flux` ou `video.srcObject === flux`. Le gestionnaire `ended` vérifie également l’identité du flux avant de modifier la session. Ainsi, ni un rendu 3D indisponible ni une ancienne opération caméra ne libère les ressources possédées par la session courante.

Deux régressions permanentes sont ajoutées dans `tests/camera.test.mjs` : fallback 2D suivi d’un masquage de page; promesse `video.play()` différée résolue après remplacement du flux. Le fichier est inclus dans la recette consolidée et `test:avance`.

Résultats après correctif, dans l’ordre :

1. `node --test TD5/tests/camera.test.mjs` : 2/2 réussis, stderr vide, code 0 (`camera-regression-targeted.*`).
2. Script indépendant original, inchangé : fallback masqué donne `trackStopped=true`, `videoAttached=false`; après `video.play()` tardif le flux courant reste attaché et actif; après fermeture `newStopped=true`; `DEFECTS=0`, stderr vide, code 0 (`camera-audit-fixed.*`).
3. Unique recette consolidée après correction, `npm.cmd --prefix TD5/tests test` : 18/18 tests Node réussis, mutations 10/10, parcours Playwright standard/avancé, tests monument et transitions passés, aucun `pageerror`; stderr vide, code 0 (`camera-consolidated.*`).

Les tests caméra utilisent des pistes et promesses simulées; ils ne constituent pas une vérification d’appareil. La preuve avant/après publiable est `docs/preuves/TD5-20261212-CAMERA-REGRESSION.txt`. Aucun commit/push n’a été réalisé à la fin de cette campagne de test. TD1 à TD4 sont inchangés. Les commandes, sorties, stderr et codes complets sont enregistrés sous `../logs/raw/` (ignoré par Git); des copies expurgées et le script d’audit original sont conservés dans l’archive 13.

## Reprise autonome de stabilisation — 13 décembre 2026

Référence vérifiée : branche `main`, `HEAD=origin/main=2f941b82cddb6c93522bdffc19e9ff8ea1057f1e`, arbre suivi propre avant le prototype. Deux stashes préexistants ont été lus sans modification; aucun stash n’a été appliqué ni supprimé. Seul `TD5/tests/cartographie-p0-reel.mjs` a été créé à cette étape; TD1 à TD4 n’ont pas été modifiés.

La mission et l’annexe F du document Drive 14 ont été relues. La checklist Drive 15 (T01–T23) est appliquée comme grille de preuve. Décision provisoire P0 : tester une unique carte MapLibre et ne retenir ce moteur principal qu’après vérification navigateur des quatre styles; Leaflet reste le repli sans WebGL2. Le besoin visuel ajouté le 13 décembre est aussi retenu : conserver le tracé complet au zoom rapproché et après insertion d’un arrêt intermédiaire.

### P0 — prototypes et observations réelles

- `node TD5/tests/cartographie-p0-reel.mjs` — Node.js `v24.16.0`, Chromium/Chrome `158.0.8127.108`; code 0, stderr vide. Sorties exactes dans `../logs/raw/maplibre-p0.stdout.txt`, `maplibre-p0.stderr.txt`, `maplibre-p0.exit.txt`.
- Le prototype réel a rendu les quatre vues dans une instance MapLibre GL JS `6.22.0` : plan, orthophoto IGN, hybride avec labels et plan incliné à 55°/rotation 25° avec extrusion. Chacune a conservé le même centre, le trajet de test et le marqueur. 24 réponses de tuiles IGN observées, toutes HTTP 200; aucune erreur console/navigation. En vue 3D, `building-3d` était visible et 469 bâtiments étaient interrogés dans le viewport. Les quatre captures de prototype sont sous `../logs/raw/p0-nice-*.png`.
- Le style réel OpenFreeMap Liberty a répondu HTTP 200; 111 couches, sources `openmaptiles` et `ne2_shaded`, couche `building-3d`. `GetCapabilities` Géoplateforme IGN : HTTP 200, 3 108 018 octets; `ORTHOIMAGERY.ORTHOPHOTOS`, format `image/jpeg`, matrice `PM_0_19`. Une tuile réelle à Nice a répondu HTTP 200, image/jpeg, 17 163 octets, en-tête CORS `*`; l’image enregistrée localement a été inspectée comme photographie aérienne, non comme vignette d’erreur.
- Une requête de route réelle FOSSGIS `routed-foot` à Nice a retourné HTTP 200, `code=Ok`, 1 162,8 m, 932,1 s, 60 sommets et huit étapes observées en mode `walking`. La géométrie complète n’est pas encore intégrée à la simulation à ce point de reprise.
- Les premières tentatives du banc P0 ont échoué sur des erreurs du banc : appel d’une fonction `supported()` absente de l’API ESM testée, puis attente `idle` non bornée alors que les changements de couches se rendaient. Aucun défaut de l’application n’en a été déduit. Le banc utilise désormais le constructeur réel pour détecter l’échec WebGL, une attente bornée et vérifie l’état des couches, les tuiles et les erreurs. Exécution de confirmation ci-dessus : code 0.

### État de reprise

Le choix MapLibre principal est soutenu pour les quatre fonds à Nice sur ordinateur; les vues Paris/mobile, le tracé OSRM réel à fort zoom, les arrêts multiples, le repli Leaflet, la planification sans GPS, la simulation et la page monument restent à faire et à tester. Les résultats P0 ne démontrent ni le routage affiché, ni la performance d’un téléphone. Aucune publication Git n’a été faite. Prochaine étape : adapter un propriétaire d’état cartographique unique aux deux moteurs, en préservant les formes de départ, d’étape, de destination et de trajet pendant les changements de fond.

## Stabilisation finale — tracé multi-étapes, tests et archive 14 — 13 décembre 2026

La demande ajoutée porte sur la visibilité du trajet entre UNPI 06, Jardin Albert 1er et l’étape suivante, y compris au zoom. Cette exigence est vérifiée avec trois points, un trait à halo, des marges mobiles asymétriques et quatre styles cartographiques. Les captures `docs/preuves/TD5-20261213-NICE-*` montrent la géométrie complète dans le cadre avant et après zoom. La démonstration utilise 115 sommets tirés d’une fixture de route piétonne publique; les services OSRM/IGN ne sont pas sollicités par les scénarios Playwright.

### Défauts et corrections constatés

- Un défaut applicatif confirmé empêchait la progression de la démonstration : le champ `segments` avait été remplacé par les instructions OSRM textuelles, alors que le calcul GPS attend des paires de points géographiques. Les consignes sont séparées sous `instructions`; `segments` garde la géométrie. Le test unitaire et la simulation finale couvrent le cas.
- Le guide ouvert au premier chargement ne nommait pas explicitement « Démarrer le GPS » et « Recentrer ». Ces explications sont ajoutées, avec la distinction entre position GPS comme départ et simple recentrage.
- Plusieurs échecs de recette venaient d’assertions devenues périmées : sélecteur d’anciennes icônes Leaflet (`.leaflet-marker-icon` au lieu des formes vectorielles `circleMarker`), anciens libellés, curseur manuel caché tant que le mode manuel n’était pas choisi, délai d’arrivée prévu pour un ancien trajet plus court, et attente d’un panneau vide alors que l’application restaure le trajet antérieur. Ces tests ont été corrigés pour vérifier les comportements présents. La simulation d’arrivée est accélérée uniquement par un hook `?test=1` qui fournit deux horodatages synthétiques cohérents; l’interface réelle n’expose pas ce contrôle.
- Le test d’annulation de réponse obsolète supposait qu’une seule seconde d’attente suffisait, alors qu’un recalcul automatique d’étape se déclenchait au même instant. Il attend désormais la requête/réponse de recalcul puis respecte le délai avant de tester le scénario suivant. Le parcours confirme que la route finale contient la dernière destination sélectionnée.

Les erreurs reproduites, sorties, stderr et codes sont conservés sans altération sous `logs/raw/` : `finale-stabilisation14.*`, `finale-stabilisation14-corrige.*`, `parcours-marqueur-diagnostic.*`, `parcours-marqueur-corrige*`, `parcours-obsolete-reponse-corrige*`, `parcours-final-cible*` et `recette-finale-archive14.*`. Les essais qui ont échoué sont documentés et ne sont pas présentés comme des validations réussies.

### Recette après corrections

Commande finale unique : `npm.cmd --prefix TD5/tests test`, code 0, stderr vide. Elle exécute 23/23 tests Node (unitaires, fuzz de 10 000 entrées, GPS, géométrie/route), 10/10 mutations, les parcours Chromium standard et avancé, le trajet à trois points et ses quatre vues/zoom, le modèle et la carte du monument, les courses différées et les transitions caméra/navigation. `PAGE_ERRORS=[]` dans le test monumental ciblé. Sorties exactes : `logs/raw/recette-finale-archive14.stdout.txt`, `recette-finale-archive14.stderr.txt`, `recette-finale-archive14.exit.txt`.

Le contrôle P0 réel de Paris avec MapLibre 6.22.0 a gardé le trait et le point final dans les quatre styles, chargé 23 réponses de tuiles IGN HTTP 200 et n’a signalé aucune erreur de navigateur. Réserve observée : à Paris, MapLibre rapportait `styleLoaded=false`, `tilesLoaded=false` et `imageryLoaded=false` pendant les vues satellite/hybride, malgré ces réponses 200; les captures montrent une tuile blanche. La cause n’est pas établie. La vue P0 Nice précédente avait les quatre états chargés (`styleLoaded=true`, `tilesLoaded=true`, `imageryLoaded=true`) et 24 tuiles IGN HTTP 200. Résultats Paris complets sous `logs/raw/maplibre-p0-paris-observe.*`; les captures avec cette réserve sont dans `docs/preuves/TD5-20261213-PARIS-P0-*`.

État vérifié : branche `main`, `HEAD=origin/main=2f941b82cddb6c93522bdffc19e9ff8ea1057f1e`; les changements locaux restent dans TD5, sans commit ni push. Le contrôle final confirme l’absence de modifications TD1–TD4, le diff propre, l’absence de secrets/chemins personnels dans le contenu archivé et le remplacement Drive vérifié par taille et SHA-256. Les appareils physiques restent nécessaires pour valider GPS, boussole, caméra arrière, reconnaissance et synthèse vocales, ainsi que rendu et tuiles sur téléphone.

Construction locale de l’archive 14 : `pwsh.exe -NoProfile -File TD5\logs\raw\build-archive14.ps1`. Le script prend les fichiers TD5 du worktree, la différence suivie depuis le commit de référence et les nouveaux fichiers TD5; il exclut `logs/raw`, dépendances, caches, environnements, journaux et archives imbriquées. L’extraction neuve a vérifié 62 empreintes, 63 fichiers extraits et zéro exclusion trouvée; `EXTRACTION_HASH_CHECK=PASS`, stderr vide, code 0. Une vérification du chemin relatif dans l’extraction a corrigé un faux positif potentiel avant ce passage. Commande et sorties conservées sous `logs/raw/archive14-final-build.*`.

Le ZIP initial a été accepté par Drive avec `success=true`; l’ID retourné est `14z_zHqdT9E8hzFvUWzLt8v5KBZJfO-r8`, sa taille était de 7 245 072 octets et son SHA-256 distant correspondait au fichier local. La liste du dossier cible l’a retrouvée. Le journal de commande ajoute ce reçu; le paquet est ensuite reconstruit et remplacé en place avec le même ID. La lecture finale des métadonnées et la liste du dossier confirment l’archive actualisée, son empreinte et sa taille. Le SHA-256 final est communiqué hors du ZIP pour éviter l’auto-référence. Le reçu structuré final est sous `logs/raw/drive-archive14-final.json`; les sorties brutes restent exclues de l’archive.

## Réduction du périmètre et vérification de clôture — 13 décembre 2026

**Objectif.** Stabiliser le livrable sans élargir le projet : conserver le calcul piéton et la géométrie visible, simplifier la présentation et qualifier les options fragiles.

**Hypothèse et décision.** La recette intégrale précédente avait déjà réussi; la répéter n’apporterait pas de preuve utile après les seuls changements de périmètre. Une recette Playwright courte devait contrôler que la démo ne se charge pas en mode normal, que recherche, géométrie, distance/durée et GPS restent utilisables, et que les ressources AR sont libérées. Les requêtes externes sont interceptées.

**Modifications.** Les consignes détaillées sont retirées de l’affichage du trajet. L’état expérimental des capteurs, AR, voix et fonds alternatifs est visible. La démo avancée est désactivée dans l’interface standard et son module est chargé uniquement à la demande du contexte de test. T14 et T19 sont `NON APPLICABLE` selon le périmètre courant; leurs anciennes preuves demeurent historiques. La réserve Paris satellite/hybride reste `BLOQUE` en T06.

**Commandes et résultats.** `npm.cmd --prefix TD5/tests test:essentiel` a échoué avant lancement car npm ne reconnaît pas un nom de script sans `run` (code 1, stderr vide). La correction exacte `npm.cmd --prefix TD5/tests run test:essentiel` a ensuite passé 19/19 tests Node, le parcours mobile Chromium et les transitions ciblées, stderr vide, code 0. Les deux sorties brutes séparées sont sous `logs/raw/simplification-essentielle-01.*` et `simplification-essentielle-02.*`; l’extrait expurgé est dans `docs/preuves/TD5-20261213-RECETTE-FINALE.txt`.

**Limites.** Le test route IGN/OSRM, GPS et caméra simulés; il ne prouve rien sur un smartphone physique. La route à plusieurs points et les quatre vues/zoom restent étayés par la recette antérieure, non répétée.

**Préparation de l’archive.** L’ancienne archive locale existante a été vérifiée au chemin exact, pour 7 247 245 octets et le SHA-256 `E349FEB2AF5CA5992ED6C2CAE1A2061B45753BBB52936DFA4194B49A76BDBD58`. La tentative de la supprimer pour permettre le constructeur a été bloquée par la politique avant exécution; aucun fichier n’a changé. Repli retenu : conserver cet artefact et modifier le constructeur ignoré `logs/raw/build-archive14.ps1` pour produire un ZIP local au nom distinct « version simplifiée ». Le remplacement Drive est séparé et conserve l’ID 14.

La première reconstruction distincte a copié 59 fichiers TD5; l’extraction fraîche comptait 64 fichiers, vérifiait 63 empreintes et ne trouvait aucun fichier exclu. `archive14-final-audit.ps1` a ensuite passé : 22 fichiers suivis modifiés, 17 nouveaux fichiers TD5, zéro modification TD1–TD4, 53 textes inspectés, zéro correspondance sensible, SHA-256 local/Drive égal et une seule entrée archive14. La première mise à jour Drive a gardé le même ID et le même titre; sa relecture a confirmé 7 260 102 octets et SHA-256 `B44FA7D7B64CF8319B773F8C910811E0C0C97F47E336695076E7BC5CA82F66A7`. Elle est consignée comme version intermédiaire dans `docs/COMMANDES.md`. La version de clôture a été reconstruite après les dernières mises à jour documentaires; son reçu exact est conservé dans les logs bruts exclus de l’archive.

## Vérification finale du trajet et réduction de périmètre — 13 décembre 2026

**Demande vérifiée.** Le trajet de Nice doit montrer tout le chemin, y compris après insertion d’une étape intermédiaire et lorsque l’utilisateur zoome. Le risque était de n’afficher que les marqueurs ou de ne conserver que le dernier segment pendant le recalcul ou la bascule cartographique.

**Cause et solution retenue.** Le planificateur envoie au service routed-foot les coordonnées dans l’ordre départ → étapes → destination. La réponse `LineString` complète est conservée dans un unique état cartographique; les marqueurs d’étape sont une couche distincte. Un halo clair et sombre sous le trait principal améliore le contraste; le recadrage initial encadre la géométrie complète. Le zoom utilisateur ne remplace ni la source ni les coordonnées de route. Cette solution réutilise le rendu existant et ne crée pas d’algorithme de routage supplémentaire.

**Preuve automatisée.** La recette finale `npm.cmd --prefix TD5/tests run test:finalisation` a terminé avec 19/19 tests Node, ses scénarios Playwright et code 0, `stderr` vide. Elle vérifie une requête de trois points dans l’ordre, la route de cinq sommets dans le cadre, son maintien après zoom et dans les quatre vues, les trois marqueurs, puis l’absence d’appel routage lorsqu’on change de vue. La première exécution intégrée a échoué parce que le test cherchait encore le texte agrégé `2 indications`; après inspection, l’assertion compte les deux éléments `#etapes-itineraire li`, qui correspondent au nouveau rendu. La recette complète de confirmation passe. Les traces exactes sont référencées dans `docs/COMMANDES.md`.

**Preuve visuelle et limite.** `docs/preuves/TD5-20261213-NICE-ROUTE-ETAPE-ZOOM-MOBILE.png` montre le parcours en émulation mobile et la route en vue 3D. Le scénario de rendu intercepte la réponse OSRM; il établit la continuité d’affichage, pas l’exactitude d’une route à ces adresses. Une vérification séparée à faible volume a reçu une réponse routed-foot réelle `Ok`, profil `walking`, 60 sommets, 788,4 m et 639 s; une requête IGN a répondu HTTP 200 avec un résultat. Le P0 MapLibre mobile a reçu huit tuiles IGN HTTP 200 et zéro erreur navigateur; satellite/hybride ont toutefois des indicateurs de chargement incomplets et des bandes sans tuiles. Cette réserve reste visible dans la documentation et l’interface.

**Clôture et transmission.** La recette exhaustive et les mesures approfondies déjà présentes n’ont pas été répétées. La simulation reste disponible comme parcours pédagogique simple. Une nouvelle archive séparée est préparée avec les sources, les tests, le guide et les captures, un manifeste vérifié après extraction et sans `logs/raw`, dépendances ou fichiers temporaires. L’archive 14 préexistante dans Drive reste intacte.

**Erreur de reçu et récupération.** L’appel Drive a créé le nouveau fichier, puis le script d’orchestration a échoué pendant la sérialisation locale avec `ReferenceError: TextEncoder is not defined`. L’erreur est postérieure au téléversement; aucun second téléversement n’a été déclenché. Une lecture du dossier a retrouvé exactement un nouvel élément, et les métadonnées de celui-ci ainsi que de l’archive antérieure ont été relues. La taille et le SHA-256 du premier ZIP local concordaient avec Drive. L’ID et l’URL du nouvel élément sont dans `ETAT_PROJET.md`; le reçu structuré est conservé dans `logs/raw/drive-archive14-cloture-upload-readback-01.json`.

Le document final a ensuite été complété avec le lien Drive. Le contenu du nouvel élément a été remplacé par le ZIP reconstruit avec cette documentation, en gardant son ID; l’archive préexistante n’a pas été touchée. La lecture finale confirme le même ID, une taille Drive égale au ZIP local, un SHA-256 égal, une seule entrée pour le nouvel élément et la présence de l’archive précédente. Le reçu final est conservé dans `logs/raw/drive-archive14-cloture-final.json`.

## Vérification ciblée de route avec étape — 13 décembre 2026

**Décision.** Le périmètre a été réduit à la stabilité et à la présentation du TD5. Aucune fonctionnalité ni aucun code applicatif n’ont été ajoutés dans cette reprise. Le seul contrôle supplémentaire porte sur la demande concrète : garder le trajet lisible quand une étape est ajoutée et après zoom.

**Résultat réel.** Une seule requête FOSSGIS `routed-foot` à trois jalons publics de Nice a retourné `HTTP 200`, `code=Ok`, profil `walking`, 1 700,8 m, 1 366,4 s, 23 consignes et 115 sommets. Le navigateur a affiché d’abord le trajet à deux points, puis l’ajout de Jardin Albert 1er a déclenché le calcul complet départ → Jardin → Musée. Toute la route et les trois points tiennent initialement dans le cadre. Après zoom, le tracé reste dessiné et la géométrie complète reste chargée, mais seule la partie du trajet située dans le viewport est visible. L’IGN du parcours navigateur est simulé à partir des coordonnées déjà obtenues; la réponse OSRM injectée est la réponse réelle enregistrée. Chromium bureau n’est pas un téléphone physique.

**Débogage.** Trois échecs du script de preuve ont été observés et corrigés : clé de géocodage de test non normalisée pour l’accent de « Musée »; comparaison erronée des coordonnées demandées aux points OSRM accrochés; attente d’un champ d’une fonction asynchrone sans l’attendre. Les diagnostics, extraits stdout/stderr, codes et corrections sont dans `docs/COMMANDES.md`. La dernière exécution ciblée passe, code 0, sans `pageerror`; aucun correctif de l’application n’était justifié.

**Livraison.** L’archive a été reconstruite après contrôle des fichiers TD5, du manifeste à l’extraction, des entrées interdites et du scan sensible. Son contenu a été actualisé sur le même élément Drive que la campagne, et les métadonnées relues confirment l’égalité de taille et d’empreinte avec le ZIP local. L’archive antérieure n’a pas été remplacée. Le reçu exact se trouve dans `logs/raw/drive-archive14-route-etape-final.json`, exclu du paquet. Aucun commit ni push n’a été réalisé; les détails Git sont contrôlés en clôture.

## Contrôle visuel des fonctions essentielles — 13 décembre 2026

**Objectif et cadre.** Rejouer les manipulations visibles utiles au TD5 après la réduction de périmètre, sans reprendre la campagne automatisée déjà validée. Application locale servie sur `http://127.0.0.1:8765/index.html`; interactions Chromium via Playwright. GPS, orientation et caméra sont simulés. Les sources publiques IGN et routed-foot ne sont sollicitées que par la recherche et le calcul d’itinéraire réels, une fois chacun dans le parcours correspondant.

**Entrées et résultats.** GPS de test `43.697, 7.270`, précision `12 m`: démarrage/arrêt reflétés par les statuts, aucun `pageerror`, code du scénario réussi `0`. Recherche IGN `Jardin Albert 1er, 2-16 Av. de Verdun, 06000 Nice`: deux réponses HTTP 200; choix du résultat effectivement reçu `16 Avenue de Verdun 06000 Nice · Nice`, marqueur visible. Itinéraire depuis `UNPI 06 Nice, 21 Rue Alberti, 06000 Nice` vers cette destination: routed-foot HTTP 200, `code=Ok`, 772 m, 624 s, 34 sommets, 8 indications; tracé Leaflet visible et résumé à 10 min. Ce dernier parcours n’utilise pas de fix GPS réel.

**AR et ressources.** En viewport portrait 390 × 844, caméra factice et Babylon.js actifs, puis fermeture confirmée par `video.srcObject === null` et piste terminée. Avec GPS et événements d’orientation injectés, la cible donne un cap direct de 253°; le cap synthétique du téléphone passe de 0° à 270° et l’angle de la flèche change. En paysage 844 × 390, le dialogue tient dans la fenêtre et le bouton Fermer reste accessible; la piste est libérée. Les copies de diagnostic affichent `Logs copiés.`; les coordonnées et adresses du scénario n’apparaissent pas dans le texte copié. Captures relues: `docs/preuves/TD5-20261213-GPS-SIMULE-START-STOP.png`, `...GEOCODAGE-LISTE.png`, `...GEOCODAGE-DESTINATION-SELECTION.png`, `...TEST-PIETON-UNPI-JARDIN.png`, `...AR-CAMERA-FICTIVE-MOBILE.png`, `...AR-FLECHE-CAP-SIMULE.png`, `...DIAGNOSTIC-COPIE-LOCALE.png`, `...AR-PAYSAGE-FICTIF.png`.

**Échecs d’essai et reprises.** La racine `/` du serveur temporaire a renvoyé 404; ouvrir `/index.html` a contourné le défaut de routage de ce serveur de test. Une assertion trop stricte attendait « Jardin Albert 1er », alors que le résultat IGN était libellé comme adresse; l’inspection de la liste a permis de sélectionner le résultat réellement fourni, sans changer l’application. La tentative de géolocalisation par surcharge DevTools n’a pas produit de fix avant timeout; le scénario a alors utilisé le fournisseur géographique de Playwright. Le navigateur a refusé les vrais événements DeviceOrientation; le contrôle de rotation a donc injecté des événements synthétiques, avec plus de 150 ms entre mises à jour pour respecter le rythme d’actualisation. Une première capture AR sans position n’affichait pas de flèche car aucune cible n’était définie; le scénario directionnel a ensuite fourni GPS simulé et destination. Une première tentative d’itinéraire a expiré pendant l’attente du résultat IGN et n’a envoyé aucune requête OSRM; le parcours complet ultérieur a réussi. Des erreurs de commande/formatage de test et un nom de capture déjà utilisé ont été corrigés avant validation; aucun de ces cas ne démontre une erreur de l’application. Les sorties détaillées de ces commandes inline n’ont pas été exportées dans `logs/raw`; les valeurs observées, entrées et preuves visuelles sont consignées ici et dans `../VALIDATION.md`.

**Limites restantes.** Aucun smartphone n’était disponible. Les autorisations GPS/caméra/micro, l’orientation matérielle, le cadrage arrière, le paysage physique, l’audio et la reconnaissance vocale ne sont donc pas qualifiés comme essais physiques réussis. Dans ce contexte de test, MapLibre/WebGL2 a été indisponible; le plan Leaflet de repli reste affiché. Les autres contrôles MapLibre documentés antérieurement ne sont pas répétés ici. Aucun code applicatif n’a été modifié durant cette recette, aucun commit ni push n’a été effectué.

## Recette visuelle de la recherche vocale — 13 décembre 2026

**Objectif.** Vérifier séparément le bouton expérimental de recherche vocale, le choix explicite d’un résultat, l’arrêt/redémarrage et l’isolation des callbacks d’une ancienne session. Aucun micro réel ni service public n’est sollicité : `SpeechRecognition`, IGN et les tuiles sont simulés dans Playwright.

**Commande exacte et entrée.** `npm.cmd --prefix TD5/tests run test:voix`. Le clic démarre l’écoute simulée; le résultat injecté est `Tour Eiffel`. IGN simulé retourne `Tour Eiffel · Paris · monument` et `Avenue Gustave Eiffel, Paris`; l’utilisateur clique le premier. Un cycle distinct démarre, arrête puis redémarre la reconnaissance et émet tardivement `onend` depuis l’ancienne session. Le script ajoute un horodatage aux captures pour pouvoir être relancé sans écraser les preuves antérieures.

**Observation visuelle et correction de banc.** Le premier passage a réussi ses assertions, mais sa capture montrait l’état d’erreur du fond Leaflet, car le mock OSM renvoyait HTTP 204 sans image. Cette erreur appartenait au test. Le mock a été remplacé par la tuile SVG fictive déjà utilisée dans `tests/parcours.mjs`; le scénario unique a été rejoué. Les captures finales montrent la liste de résultats puis le point choisi; l’avertissement WebGL2 restant indique le repli attendu du contexte headless. Les deux captures initiales sont conservées sous les noms `...RESULTATS-HTTP204.png` et `...CHOIX-HTTP204.png` pour distinguer l’instrumentation initiale.

**Résultats finaux.** Le texte remplit la recherche; deux résultats apparaissent sans choix automatique; le clic ajoute Tour Eiffel au trajet. Le texte transcrit est absent des logs. Après arrêt/redémarrage, la fin tardive de l’ancienne session ne modifie ni le bouton actif ni le statut. stdout : trois lignes `[TEST]` de réussite et les deux noms de capture; stderr vide; code `0`; zéro `pageerror`. Sorties brutes exclues de Git dans `logs/raw/recette-vocale-final.*`. Captures relues : `docs/preuves/TD5-VOIX-RECHERCHE-SIMULEE-RESULTATS-20261213192604.png` et `docs/preuves/TD5-VOIX-RECHERCHE-SIMULEE-CHOIX-20261213192604.png`.

**Limite.** Ce test vérifie l’intégration UI et la gestion asynchrone sous API simulée; il ne prouve ni permission de microphone ni qualité de reconnaissance réelle sur un téléphone.

## Recette visuelle des annonces de navigation — 13 décembre 2026

**Objectif et entrées.** Contrôler le bouton accessible des annonces, la synthèse après calcul et l’arrêt audio lors de la désactivation. Commande : `node .\TD5\tests\recette-annonces-visuelle.mjs`. Le test clique l’activation, choisit `Départ test` et `Arrivée test`; les deux réponses IGN, le routage OSRM et les tuiles sont interceptés. La route fictive mesure 134 m et dure 105 s. `SpeechSynthesis` et `SpeechSynthesisUtterance` sont simulés; aucun son n’est produit.

**Échecs puis corrections.** Premier essai : stdout vide; stderr `page.waitForFunction: Timeout 30000ms exceeded`, code `1`. L’attente ciblait la phrase de journalisation « itinéraire affiché », qui n’est pas le texte de statut dans l’interface. Le statut réel est `Itinéraire piéton · OSRM/FOSSGIS`; le test attend désormais ce texte. Deuxième essai : le trajet s’affichait mais la liste des paroles restait vide, assertion code `1`. L’affectation directe à `window.speechSynthesis` ne remplaçait pas la propriété exposée par Chromium; le mock utilise maintenant `Object.defineProperty`, comme le test existant `tests/avances.mjs`. Ces erreurs venaient du test, aucun changement de code applicatif n’a été nécessaire.

**Résultat confirmé.** Le bouton passe à `aria-pressed=true`, le trajet piéton simulé est affiché et une seule phrase `Itinéraire piéton calculé.` est envoyée au synthétiseur simulé avec `lang=fr-FR`. La désactivation remet `aria-pressed=false` et annule la lecture. stdout contient trois lignes `[TEST]` de succès et le nom de la capture; stderr vide; code `0`; zéro `pageerror`. Capture relue : `docs/preuves/TD5-ANNONCES-SIMULEES-20261213193305.png`. Sorties brutes locales dans `logs/raw/recette-annonces-visuelle.*`.

**Limite.** Le navigateur n’a pas émis de son réel; le volume, la voix choisie, les interruptions et la permission audio d’un téléphone restent non vérifiés physiquement.

**Contrôle unitaire ciblé.** Commande `node --test TD5/tests/annonces.test.mjs`; les trois tests passent (3/3, 188,128 ms, stderr vide, code `0`). Les cas couvrent silence initial, 500 états GPS répétés sans nouvelle annonce, callbacks obsolètes, annulation et navigateur sans API. Sorties conservées dans `logs/raw/annonces-node-test.*`.

## Adaptation mobile et contrôle responsive — 13 décembre 2026

**Objectif.** Vérifier visuellement que la recherche, la carte et les commandes restent utilisables au téléphone en portrait et en paysage, sans prétendre remplacer un contrôle sur appareil physique.

**Constats avant correction.** Dans les captures 320×568, 390×844 et 844×390, le guide était ouvert par défaut et repoussait la recherche respectivement à `searchTop=2358`, `1969` et `1085` px. À 320 px, l’en-tête était serré et la cible de la case de journalisation ne mesurait que 13 px. Aucune largeur horizontale excessive n’était observée.

**Choix et correction.** Le guide démarre replié; son contenu reste accessible au toucher. Le lien du prototype monument et le mode sont redistribués sous 360 px; les libellés repliables et la ligne de journalisation ont une cible de 44 px, et la case mesure 20 px. La recette ciblée montre toutefois qu’en paysage court la carte restait hors fenêtre. Pour cette orientation seulement, les marges sont réduites et la carte est placée avant les autres contrôles de son panneau. Cela privilégie la carte en navigation paysage; la recherche y reste accessible par un petit défilement.

**Validation.** Commande exacte `node .\TD5\tests\responsive-visuel.mjs`; le script démarre un serveur local éphémère, remplace les tuiles par des SVG vides et mesure les viewports 320×568, 390×844 et 844×390. Première exécution après le changement paysage : l’application n’avait ni débordement ni erreur, mais l’assertion exigeait aussi que la recherche soit dans la première fenêtre en paysage, alors que le choix UX place la carte en premier. stdout indiquait `searchTop=434`, `mapTop=184`, `visibleMapHeight=160` en paysage; stderr : assertion `Le guide masque la recherche au chargement sur un viewport téléphone`; code `1`. L’assertion a été restreinte aux deux formats portrait et une assertion paysage exige maintenant au moins 120 px de carte visible.

La seconde exécution passe. stdout exact :

```text
[TEST] 320x568: viewport=320x568, documentWidth=320, guideOpen=false, guideHeight=95, searchTop=370, mapTop=897, map=264x244, visibleMapHeight=0, smallTargets=[].
[TEST] 390x844: viewport=390x844, documentWidth=390, guideOpen=false, guideHeight=95, searchTop=353, mapTop=792, map=333x363, visibleMapHeight=52, smallTargets=[].
[TEST] 844x390: viewport=844x390, documentWidth=844, guideOpen=false, guideHeight=78, searchTop=434, mapTop=184, map=468x160, visibleMapHeight=160, smallTargets=[].
[TEST] Captures : TD5-RESPONSIVE-320x568-20261213195553.png, TD5-RESPONSIVE-390x844-20261213195553.png, TD5-RESPONSIVE-844x390-20261213195553.png.
```

stderr vide, code `0`, aucune erreur JavaScript. Les trois captures ont été relues. La recherche est dans la première fenêtre en portrait; la carte peut demander un défilement en portrait (52 px visibles à 390×844 et aucune à 320×568), mais reste dans le flux normal et la page ne déborde pas horizontalement. En paysage, 160 px de carte sont visibles et la recherche suit après défilement. Les traces exactes des deux essais sont dans `logs/raw/responsive-visuel-tentative1.*` et `logs/raw/responsive-visuel-final.*`; les captures sont dans `docs/preuves/`.

**Limite.** Chromium émule les tailles et interactions tactiles; il ne simule ni les barres variables de Safari/Chrome mobile, ni les permissions/capteurs d’un téléphone réel. Vérifier physiquement le défilement, l’affichage plein écran, la caméra et l’orientation reste nécessaire.

## Parcours interactif des commandes — 13 décembre 2026

**Objectif et méthode.** Refaire les actions principales en cliquant dans l’application locale `http://127.0.0.1:8765/index.html`, avec services IGN et routed-foot réels à faible volume. Le navigateur intégré ne fournit pas de position, d’orientation, de caméra ni de microphone physiques; aucun accès à ces appareils n’a été autorisé.

**Actions et résultats visibles.** Guide ouvrir/fermer; recherche vide rejetée par le champ requis; recherche IGN de deux adresses fournies par l’utilisateur, puis sélection des résultats; calcul piéton affichant 772 m et 10 min. Ajout d’une étape intermédiaire, sélection de son résultat IGN et recalcul à 1,5 km/20 min; retrait de l’étape et retour à 772 m/10 min. Zoom avant/arrière, orientation nord, sélection du plan, satellite, hybride et vue 3D : tracé conservé; les images satellite/hybride ont demandé un délai de chargement. Sélection manuelle sur la carte, recalcul, contrôle du message lorsqu’un itinéraire finit à 18 m de la destination. GPS démarré puis arrêté sans position réelle reçue. Boussole activée puis arrêtée sans cap réel. Reconnaissance vocale démarrée et arrêtée sans transcription. Annonces activées puis désactivées. Dialogue AR ouvert puis fermé : le navigateur attendait une autorisation caméra et aucun flux vidéo n’était attaché. Diagnostic ouvert, logs copiés et vérifiés sans coordonnées, adresse saisie ni URL brute; journalisation arrêtée puis réactivée.

**Simulation et anomalie corrigée.** Avec une route, les contrôles pause/reprise, vitesse ×10, rejouer, cap manuel et quitter ont fonctionné. Une seconde vérification avec une destination Tour Eiffel importée, mais sans route, a montré qu’après la simulation locale de Nice la destination était restaurée alors que le cadrage restait sur Nice. Cause : le centre et le zoom initiaux n’étaient pas mémorisés dans le cas sans trajet. `app.js` mémorise désormais l’état de la carte et le restaure uniquement si aucun itinéraire n’existait avant la simulation. Commande Playwright avec clics sur démarrer/quitter et assertions de coordonnées : `node .\TD5\tests\lancer.mjs --stabilisation`, code `0`; stdout :

```text
[TEST] Navigateur chromium 158.0.8127.108.
[TEST] MapLibre réel : départ manuel sans GPS, étape intermédiaire, destination et itinéraire recalculé en trois points.
[TEST] Le tracé à halo reste visible après zoom et dans les quatre vues; changer de vue n’ajoute aucune requête de routage.
[TEST] La simulation suit la géométrie OSRM préalablement calculée; MapLibre et les fonds sont chargés réellement.
[TEST] La simulation de secours restaure le cadrage d’une destination importée sans itinéraire.
```

**Prototype monument.** Recherche Tour Eiffel dans le catalogue local, choix du résultat, chargement du modèle 3D, rotation gauche/droite et zoom/dézoom; lien de retour vers la navigation importait le nom et les coordonnées dans l’interface. La simulation sans trajet utilisait clairement l’exemple local de Nice, jamais un itinéraire vers Paris.

**Responsive.** Confirmation actuelle par `node .\TD5\tests\responsive-visuel.mjs`, code `0`; stdout :

```text
[TEST] 320x568: viewport=320x568, documentWidth=320, guideOpen=false, guideHeight=95, searchTop=370, mapTop=897, map=264x244, visibleMapHeight=0, smallTargets=[].
[TEST] 390x844: viewport=390x844, documentWidth=390, guideOpen=false, guideHeight=95, searchTop=353, mapTop=792, map=333x363, visibleMapHeight=52, smallTargets=[].
[TEST] 844x390: viewport=844x390, documentWidth=844, guideOpen=false, guideHeight=78, searchTop=434, mapTop=184, map=468x160, visibleMapHeight=160, smallTargets=[].
[TEST] Captures : TD5-RESPONSIVE-320x568-20261213202407.png, TD5-RESPONSIVE-390x844-20261213202407.png, TD5-RESPONSIVE-844x390-20261213202407.png.
```

La largeur documentaire correspond au viewport, aucune cible tactile active ne passe sous 44 px. En portrait, la carte nécessite un défilement (0 px visibles au chargement à 320×568 et 52 px à 390×844); en paysage court, 160 px sont visibles. L’émulation Chromium ne remplace pas un smartphone.

**Preuves et limites.** Les commandes de test retournent le texte de sortie et le code, sans flux stderr séparé dans cette interface d’exécution; aucune ligne d’erreur n’est apparue pour ces deux commandes. Ce parcours visuel n’est pas un test de téléphone physique. GPS/capteurs, caméra arrière, microphone, audio réellement audible et comportement navigateur mobile restent à contrôler sur appareil.

**Contrôle complémentaire des commandes GPS.** Première commande `node .\TD5\tests\lancer.mjs --essentiel` : code `1`, timeout de 5 s à l’attente de `GPS actif` lors d’un second démarrage. Le scénario avait arrêté puis redémarré le GPS sans déplacer la position géolocalisée simulée; Chromium n’a donc fourni aucun nouveau fix au nouveau watcher. Correction du seul test : déplacer le fix simulé vers 43.7002, 7.2662 avant ce démarrage. Relance ciblée : code `0`; stdout :

```text
[TEST] Navigateur chromium 158.0.8127.108.
[TEST] Interface mobile standard : simulation disponible, fixture locale chargée seulement en repli, carte Leaflet limitée au plan.
[TEST] Recherche IGN simulée et nom hostile affiché sans injection HTML.
[TEST] Réponse OSRM piéton simulée : géométrie, consigne, distance et durée visibles; une seule requête.
[TEST] Géolocalisation Chromium : arrêt/redémarrage, recentrage et sélection comme départ vérifiés; un seul recalcul après le changement.
[TEST] Simulation sur la géométrie OSRM, restauration du plan et absence de redémarrage capteur vérifiées.
```

Le test clique sur « Recentrer » puis « Utiliser le GPS comme départ », compare le centre de la carte au fix et vérifie le recalcul simulé unique. Le mock de géolocalisation et le serveur routed-foot sont interceptés; ce résultat ne valide pas un capteur matériel. Le lanceur n’expose pas stdout/stderr séparément; le code retour ci-dessus est celui rapporté après exécution.

## Défaut de publication de la feuille CSS — 14 décembre 2026

**Symptôme et reproduction.** La capture du téléphone montre le HTML sans mise en forme. L’URL publique de `style.css` répond HTTP 200 mais renvoie 0 octet. La copie locale et le blob Git contiennent 7 220 octets; `raw.githubusercontent.com` sert 7 220 octets. `monuments.css` est servi avec 3 367 octets. Un paramètre de cache ne corrige pas la réponse vide, donc un cache local du téléphone n’explique pas seul le défaut.

**Commandes, sorties et codes.**

```text
Invoke-WebRequest -Uri 'https://ayoub-regd.github.io/r506-multimedia/TD5/style.css' -TimeoutSec 20
stdout: HTTP=200; Content-Type=text/css; charset=utf-8; LENGTH=0; RAW=0; ETag="6b1f28e0-0"
stderr: vide
code: 0

Get-Item TD5\style.css; git cat-file -s HEAD:TD5/style.css; Invoke-WebRequest -Uri 'https://raw.githubusercontent.com/ayoub-regd/r506-multimedia/main/TD5/style.css'
stdout: local=7220 octets; blob HEAD=7220 octets; blob=f099aac35825b1951ea86fc1910b2ffff4a7cc2a; Raw GitHub HTTP=200, 7220 octets
stderr: vide
code: 0
```

Dans Chromium, la feuille `style.css` était chargée avec 0 règle; le corps utilisait Times New Roman, un fond transparent et la marge par défaut de 8 px. Il n’y avait pas d’erreur JavaScript. Le déploiement Pages du commit `fd271ed68413eb145d92c1311d4a8c281bb023d5` était marqué `success` (run 49178271989), mais cela n’a pas détecté la feuille vide.

**Correction appliquée et vérifiée.** Le fichier est renommé `navigator.css`; le lien HTML et le README sont mis à jour. Commit `3c5f6a39e93e366d008f7e2afca6910df0366a17`; publication Pages `success` (run 49352586656). `Invoke-WebRequest` sur la page renvoie HTTP 200, 10 713 octets et le lien vers `navigator.css`; sur le CSS, HTTP 200, 7 220 octets, `text/css; charset=utf-8`; son SHA-256 est identique au fichier local. Code 0 pour les deux requêtes. En Chromium à 390×844 : 80 règles CSS, police system-ui, fond `rgb(234, 243, 241)`, document 375 px de large, carte MapLibre et canvas présents après 4 s; zéro erreur JavaScript. Six avertissements MapLibre relatifs à des valeurs `null` du style de fond restent non bloquants. Aucun fichier TD1 à TD4 n’est modifié.

## Réduction du texte et du désordre mobile — 14 décembre 2026

**Objectif.** Répondre aux retours utilisateur : le texte d’aide repousse la carte sous l’écran, la liste complète des consignes gêne la lecture du trajet, la boussole est pénible et la vue AR est jugée inutilisable.

**Constats et hypothèses.** Mesure préexistante `responsive-visuel.mjs` à 390×844 : `searchTop=353`, `mapTop=792`, `visibleMapHeight=52`; la carte n’apparaissait presque pas au chargement. Les captures montrent aussi plusieurs paragraphes avant la carte et les étapes ouvertes. Les tests précédents prouvaient des comportements simulés du capteur et de la caméra, pas leur ergonomie réelle sur téléphone. L’hypothèse retenue est que la hiérarchie des commandes et l’espace occupé sont les défauts immédiats; copier l’ensemble des fonctions de Google Maps ou ajouter une bibliothèque ne résoudrait pas ces constats.

**Choix et changements.** La recherche et la carte passent avant GPS et résumé; les explications longues sont retirées de l’écran initial et remplacées par une aide courte repliée. Points du trajet et consignes sont dans deux volets fermés par défaut. Les contrôles tactiles visent au moins 44 px. La recherche passe sous le sélecteur de point sur les petits écrans pour éviter un champ trop étroit. AR et boussole affichent « en préparation », avec boutons désactivés et raison courte; les gestionnaires d’ouverture et de permission ne sont plus attachés. Le code `ar.js` et les tests mathématiques restent dans le dépôt; la recette confirme zéro appel caméra, zéro demande de permission d’orientation et zéro chargement Babylon.js depuis l’interface. Les sources cartographiques et le routage ne sont pas remaniés.

**Erreur et correction de test.** Première commande `npm.cmd --prefix TD5/tests run test:essentiel` : les 19 tests Node et le parcours de recherche/routage/GPS ont passé; le test de transition s’est arrêté après 30 s, code `1`. stderr : `locator.waitFor: Timeout 30000ms exceeded`, attente de `#annonces-vocales` visible. Le bouton se trouvait correctement dans « Options », replié. Le test attend désormais `state: "attached"`, puis vérifie explicitement les commandes AR/boussole désactivées et l’absence d’activation des API. Aucune correction de l’application n’était requise pour cet échec.

**Vérifications finales.**

```text
npm.cmd --prefix TD5/tests run test:essentiel
Entrées : viewport 390×844; Chromium, réponses IGN/routed-foot/OSM fictives interceptées; clics recherche, sélection, trajet, GPS, recentrage, départ GPS, simulation, arrêt et retour de page.
stdout : 19 tests, 19 pass, 0 fail; parcours route 900 m/12 min et GPS; parcours transitions confirme AR/boussole désactivés et aucune demande de ressources.
stderr : vide.
code : 0.
Le test interactif clique sur « Rechercher », puis sélectionne un résultat; il ouvre et referme également l’aide. Traces complètes de la dernière recette : ../logs/raw/ux-ergonomie-20261214-02.stdout.txt, .stderr.txt, .exit.txt (ignorées par Git).

node .\TD5\tests\lancer.mjs --transitions-ciblees
stdout : [TEST] Navigateur chromium 158.0.8127.108.
[TEST] Suivi GPS simulé arrêté lors des navigations et après arrêt manuel; AR/boussole désactivés sans appel caméra, permission capteur ni chargement Babylon.js.
stderr : vide; code : 0.

node .\TD5\tests\responsive-visuel.mjs
Entrées : 320×568, 390×844, 844×390; tuiles remplacées par SVG vides.
stdout : 320x568 documentWidth=320, searchTop=178, mapTop=240, visibleMapHeight=295, smallTargets=[];
390x844 documentWidth=390, searchTop=178, mapTop=240, visibleMapHeight=439, smallTargets=[];
844x390 documentWidth=844, searchTop=139, mapTop=201, visibleMapHeight=189, smallTargets=[].
stderr : vide; code : 0.
Captures : docs/preuves/TD5-RESPONSIVE-*-20261214223127.png.
```

Les mesures prouvent l’absence de débordement horizontal et la visibilité de la carte en émulation. Elles ne prouvent pas le rendu des tuiles réelles ni les fonctions GPS/caméra sur téléphone. Aucun commit ni push n’a été fait; le site publié n’a pas reçu ces changements.

**Contrôles de clôture locaux.**

```text
node --check TD5\app.js
node --check TD5\tests\essentielle.mjs
node --check TD5\tests\transitions-ciblees.mjs
stdout : vide pour les trois commandes.
stderr : vide pour les trois commandes.
code : 0 pour chacune.

git diff --check
git diff --name-only -- TD1 TD2 TD3 TD4
git rev-parse HEAD
git rev-parse origin/main
stdout : aucune erreur d’espacement; aucun fichier TD1 à TD4 modifié; HEAD et origin/main = 1670d024c3bf57ebf1872f53263d890d72987eab.
stderr : vide.
code : 0.

git status --short
stdout : 10 fichiers modifiés sous TD5, trois captures responsive finales non suivies, `.codex-attachments/` non suivi déjà présent.
stderr : vide.
code : 0. Aucun fichier indexé; aucun commit ni push.
```

Les trois captures `20261214222908` créées avant le dernier ajustement de champ ont été supprimées; les captures finales `20261214223127` ont été conservées. `.codex-attachments/` n’a pas été ouvert ni modifié.

## Reprise du contrôle de publication — 15 décembre 2026

L’objectif était de vérifier que la copie locale simplifiée et l’archive Drive correspondaient à la page réellement publiée. L’hypothèse était que Pages servait encore le commit de base, car aucun commit ni push n’avait eu lieu depuis les modifications mobiles.

La première lecture de l’état Git a échoué parce que le chemin du répertoire de travail avait été mal recopié. Git a indiqué qu’il n’était pas dans un dépôt, et les lectures du ZIP n’ont pas trouvé leur chemin. Code `1`, aucun fichier modifié. La vérification a été reprise depuis le dépôt avec `pwsh.exe -NoProfile -File TD5\logs\raw\verify-publication-state-20261215.ps1`. Code `0`, stderr vide. Elle confirme `HEAD=origin/main=1670d024c3bf57ebf1872f53263d890d72987eab`, `git diff --check` sans erreur et aucun diff TD1 à TD4.

La requête `Invoke-WebRequest` vers `https://ayoub-regd.github.io/r506-multimedia/TD5/` répond `HTTP=200`. La page publique fait `10921` octets et son SHA-256 est `9a36d1334cd24c3c5d0dd0440e5e247af531981165b9c6256932ac6248dcdaf4`. Elle contient toujours l’ancien texte long et n’affiche pas le statut local « AR · en préparation ». Le fichier `TD5/index.html` local fait `8638` octets et son SHA-256 est `87d59a50ef934a964932f9c53205402ab8a45714270dd8091609773c3e9068fc`. La différence confirme que la simplification n’est pas encore publiée.

La lecture actuelle des métadonnées Drive confirme que l’archive 16 reste présente sous le même ID. Elle fait `19623140` octets et son SHA-256 est `af010d09067eb93f880b80c5002cd38d7e634f6c628814fba9cc088864dec35b`. Le code applicatif n’ayant pas changé depuis les validations déjà documentées, aucune recette n’a été répétée. Les sorties de cette vérification sont conservées dans `logs/raw/publication-state-20261215.*`.

La publication attend toujours une autorisation explicite de commit et de push, conformément à la consigne de l’utilisateur. Aucun commit ni push n’a été fait.

Après cette lecture, les preuves de publication ont été ajoutées aux documents existants. `pwsh.exe -NoProfile -File TD5\logs\raw\build-archive16-final8.ps1` a extrait et contrôlé 118 fichiers, vérifié les 118 empreintes du manifeste, produit 119 entrées ZIP, sans entrée interdite ni écart de hash. Le paquet intermédiaire FINAL8 fait `19624901` octets et porte le SHA-256 `cc3afeac020f67efb8df8415a0bf30a8bec7c760221b81a35865c524ffa311a0`. Le scan a examiné 52 fichiers texte sans motif sensible ni entrée interdite, code `0`.

La première mise à jour Drive de FINAL8 a été rejetée avant transfert car le chemin Windows avait été mal recopié. Aucun contenu distant n’a été remplacé par cet essai. La reprise a réussi sur le même ID Drive et la relecture des métadonnées a confirmé la taille et le SHA-256 du paquet local. Ces reçus sont dans `logs/raw/archive16-final8-build.*` et `archive16-final8-scan.*`. FINAL8 est remplacée par le paquet reconstruit après ajout de cette trace. Les métadonnées de la dernière archive sont conservées dans l’index Drive plutôt que dans le ZIP qui les mesure.

## Mise à jour des documents Drive et paquet final — 15 décembre 2026

La variante intermédiaire FINAL9 a été reconstruite et scannée avant la mise à jour des documents Markdown dans Drive. La commande de construction a vérifié 118 fichiers source et 118 empreintes, pour 119 entrées ZIP, sans entrée interdite ni écart. Résultat `19625708` octets et SHA-256 `48dde312b398fa9675c61e95bcb7f10d4187d68e2dba79b35b0921f0c0668450`, code `0`. Le scan a examiné 52 fichiers texte et trouvé zéro motif sensible ou entrée interdite, code `0`. Le même ID Drive a été remplacé, puis ses métadonnées ont confirmé la taille et l’empreinte.

La tentative d’édition native avec `google_drive_batch_update_document` a échoué sur chacun des deux documents. Google a répondu `HTTP 400`, statut `FAILED_PRECONDITION`, car les fichiers sont des documents Markdown et non des documents Google Docs natifs. Aucune modification n’a été faite par ces deux requêtes. Le repli a consisté à remplacer les fichiers Markdown directement via `google_drive_update_file`, à partir des copies locales sous `logs/raw/`, puis à relire les documents avec `google_drive_fetch`. Les deux contenus relus affichent l’empreinte et la taille FINAL9. La première invocation de remplacement du contexte n’a pas fourni de résultat structuré exploitable; l’appel corrigé a répondu `success=true`.

Les journaux bruts de construction et de scan restent dans `logs/raw/` et sont exclus du paquet. FINAL9 devient intermédiaire puisque l’index et le contexte ont été actualisés après sa construction. Le paquet final est donc reconstruit avec cette section, puis synchronisé sur le même ID Drive. L’empreinte de l’archive finale reste enregistrée dans les documents Drive externes.

## Vérification ciblée de MapLibre et des tooltips Leaflet — 15 décembre 2026

L’audit a confirmé deux défauts dans `carte.mjs`. Quand `creerControleurMapLibre` rejetait avant d’avoir renvoyé son contrôleur, le `catch` externe n’avait aucune référence sur le contrôleur pour appeler `remove()`. L’instance MapLibre avait pourtant déjà été créée. Les noms externes des étapes passaient comme chaînes à `bindTooltip`, que Leaflet 1.9.4 interprète comme HTML.

La correction libère l’instance directement dans la fonction qui la possède, lors d’une erreur synchronisée pendant l’ajout des contrôles ou d’un rejet pendant l’initialisation asynchrone. La suppression est tentée avant que l’erreur remonte au repli Leaflet; une erreur de nettoyage ne masque pas l’erreur initiale. Les tooltips construisent maintenant un élément `span` dont le contenu est défini avec `textContent`.

Sources officielles : https://maplibre.org/maplibre-gl-js/docs/API/classes/Map/ pour `Map.remove()` et la libération de ses ressources; https://leafletjs.com/reference-1.9.4.html#layer-bindtooltip pour l’interprétation HTML des chaînes et l’emploi d’un `HTMLElement` contenant du texte sûr.

Le premier essai `node .\TD5\tests\carte-securite.mjs` s’est arrêté au contrôle de tooltip. La fixture était une destination, dont l’étiquette est volontairement « Arrivée »; elle ne testait donc pas `point.nom`. L’assertion a échoué avec code `1`. La fixture a été corrigée en étape nommée, sans modifier la logique de production pour cette erreur de test.

La dernière exécution de `node .\TD5\tests\carte-securite.mjs` a réussi, code `0`, stderr vide. Un faux événement d’erreur MapLibre est déclenché après création de la carte et avant l’événement `load`. Le test vérifie que `remove()` est appelé exactement une fois avant le chargement du faux Leaflet, puis que le repli fonctionne. Il transmet à un tooltip un nom contenant des balises et des gestionnaires d’événement. Le texte reste dans un nœud texte, aucun élément correspondant n’est créé et aucun code ne s’exécute. Le scénario utilise des mocks locaux sans requête vers IGN, routed-foot ou OSM. Les sorties exactes sont `logs/raw/carte-securite-20261215-final.stdout.txt`, `.stderr.txt` et `.exit.txt`.

Le test ne peut pas appeler `remove()` si le constructeur `new Map(...)` lance avant de retourner une instance. Dans ce cas, le code ne reçoit aucune référence à l’objet; le cas testé est l’erreur d’initialisation après création, avant le repli demandé.

Une seule reconstruction de l’archive 16 suit ces corrections applicatives. Son reçu SHA-256 et sa taille sont conservés dans l’index et le contexte Drive, à l’extérieur du ZIP.

## Vérification de FINAL11 et cohérence des documents — 15 décembre 2026

La reconstruction annoncée ci-dessus a produit FINAL11. `pwsh.exe -NoProfile -File TD5\logs\raw\build-archive16-final11.ps1` a vérifié 119 sources et 119 empreintes de manifeste, 120 entrées ZIP, zéro entrée interdite et zéro écart. Taille `19631565` octets, SHA-256 `d0b838df38fd3a7f2cb487adff1368a7de1fce5cff0ad4945190eb0c6e3ef1d5`. Code `0`, stderr vide. Le scan correspondant a examiné 53 fichiers texte et trouvé zéro entrée interdite et zéro motif sensible. Les stdout, stderr et codes de sortie sont sous `logs/raw/archive16-final11-build.*` et `archive16-final11-scan.*`.

L’archive a été synchronisée sous le même ID Drive. La lecture actuelle de ses métadonnées confirme le nom FINAL, le type ZIP, `19631565` octets et le MD5 `4eb5feee5b63423ad2fee141941778ed`. Les lectures des deux documents Markdown de reprise confirment les 119 sources, les 119 empreintes, les 53 textes scannés, le SHA-256 et la taille. Drive ne fournit pas de code de processus pour ces appels.

La relecture documentaire locale a révélé que T09 indiquait encore 52 textes et que la publication antérieure était nommée « série actuelle ». README, VALIDATION, ETAT_PROJET, COMMANDES et JOURNAL ont été clarifiés pour distinguer l’historique de l’état courant. `git diff --check` a donné le code `0` sans sortie. Aucun test applicatif n’a été relancé et aucune archive n’a été reconstruite pour ces seules modifications documentaires.

## Publication de la version mobile simplifiée — 15 décembre 2026

**Objectif.** Mettre en ligne la version locale destinée à l’évaluation, confirmer son déploiement, vérifier les octets servis et exercer le parcours sur le site public. L’autorisation explicite de commit/push a été reçue dans le message utilisateur du 15 décembre.

**État de départ et périmètre.** Branche `main`; `HEAD=origin/main=1670d024c3bf57ebf1872f53263d890d72987eab`. Le diff suivi ne portait que sur TD5. Les 19 fichiers indexés étaient les sources, tests, documents TD5 et trois captures responsive finales. Le dossier `.codex-attachments`, les journaux bruts et les trois captures générées avant le dernier ajustement sont restés hors du commit. Le scan de 16 fichiers texte n’a trouvé aucune correspondance aux motifs de secrets vérifiés. Pour ne pas publier l’adresse e-mail locale, le commit utilise l’adresse GitHub noreply `114032462+Ayoub-regd@users.noreply.github.com`; la configuration Git persistante n’a pas été modifiée.

**Commandes et résultats.** `git ls-remote origin refs/heads/main` a renvoyé `1670d024c3bf57ebf1872f53263d890d72987eab`, code `0`. Après l’indexation explicite des 19 chemins TD5, `git diff --cached --check` a passé, code `0`, avec `OUT_OF_SCOPE_OR_FORBIDDEN=0`. `git commit -m "TD5 : adapter l’interface mobile et sécuriser la carte"` a créé `634b1f946b88011131f66a8a91f003224c35dac1`, code `0`, parent `1670d024c3bf57ebf1872f53263d890d72987eab`. `git push origin main` a affiché `1670d02..634b1f9 main -> main`, code `0`.

**Hypothèse et vérification.** Un workflow vert seul ne prouve pas que le HTML public contient la révision souhaitée. Le run `49519168600` a effectivement terminé en `completed/success` pour le SHA `634b1f946b88011131f66a8a91f003224c35dac1`. La comparaison sans cache des réponses Raw du commit avec GitHub Pages donne quatre réponses HTTP 200 et quatre couples de SHA-256 identiques : `index.html` 8 638 octets (`87d59a50ef934a964932f9c53205402ab8a45714270dd8091609773c3e9068fc`), `navigator.css` 8 746 octets (`eb6b2917a3a86daa9d81e3cbdeaaa68fdc9f6c49a3fb7ff0552d0b830a288d14`), `app.js` 53 369 octets (`5bbfa5f31aa5eecb0e61e457b8521b25032799b7d94eef74899b61f4fdec4bb1`) et `carte.mjs` 18 044 octets (`1bb3ad60e352536f269340b00f7938f4ecca71c2fb8f7fb4b51735741c43f769`). `ASSETS=4 MISMATCHES=0`, code `0`, stderr vide. Reçus : `logs/raw/publication-assets-20261215.*`.

**Parcours public.** Commande exacte : `node .\TD5\tests\lancer.mjs https://ayoub-regd.github.io/r506-multimedia/TD5/ --essentiel`. Chromium `159.0.8154.59`, sortie code `0`, stderr vide. Le site GitHub Pages a été chargé à viewport mobile; les tests ont exercé l’interface compacte, la recherche avec résultat sélectionné, le routage avec réponse OSRM simulée, le GPS simulé avec arrêt/redémarrage, puis la simulation du trajet. Aucune charge répétée n’a été envoyée à IGN ou routed-foot. Sorties : `logs/raw/publication-pages-mobile-20261215.*`.

**Erreurs de lancement et correction.** Deux appels initiaux ont échoué avant l’exécution du test parce que le chemin du répertoire de travail contenait une faute de transcription. L’outil a renvoyé `OpenError: Could not find a part of the path`; aucun stdout du programme de test n’a été produit et aucune application n’a été lancée. Depuis le chemin Windows exact du dépôt, la commande inchangée a réussi. Ces deux erreurs concernent le lancement PowerShell, pas le produit.

**Limites et décision.** Les captures responsive locales utilisent des tuiles fictives. Playwright sur Pages reste une émulation; aucun smartphone physique n’a été testé. La boussole et l’AR sont désactivées et ne sont pas présentées comme validées. FINAL11 n’a pas été reconstruite, conformément à la consigne.

## Vérification physique S25 et état des boutons — 15 décembre 2026

**Objectif.** Répondre au constat utilisateur selon lequel la boussole et la caméra n’étaient plus accessibles, et contrôler ces fonctions sur le téléphone relié par USB.

**Constat de publication.** `HEAD` et `origin/main` restent `a7fdd4586677773603a7c715daf6b9c4dfac35ad`. La page Pages renvoie HTTP 200, mais son HTML de 8 638 octets appartient au commit applicatif `634b1f946b88011131f66a8a91f003224c35dac1`. Cette révision désactive caméra et boussole. Le cache mobile n’est pas la cause. Les modules sont conservés dans le dépôt et les contrôles sont reliés dans la copie locale non publiée.

**Essais physiques observés.** Sur le S25 sous Chrome Android, le site public a affiché carte, bouton GPS et trajet préexistant. Le GPS a été arrêté puis démarré de nouveau. Des précisions de 3 à 19 m ont été affichées. « Place massena » a renvoyé plusieurs résultats, dont Nice et Antibes. La sélection de Nice a conservé la géométrie. Le trajet de 3,4 km / 46 min était déjà affiché avant cette recherche, donc aucun nouveau calcul OSRM n’est revendiqué. Dans la copie locale, la caméra arrière et Babylon.js ont indiqué « Caméra active · Flèche 3D active ». À la fermeture, la piste caméra a été arrêtée et l’indicateur Android a disparu. L’activation de l’orientation a reçu un événement capteur, puis le bouton a arrêté l’écoute. Aucune rotation physique contrôlée ni précision de cap directionnel n’est revendiquée.

**GPS local et blocage.** L’utilisateur a confirmé l’autorisation géolocalisation du test local. L’énumération USB indique un appareil en état `device`, sans conserver le numéro de série. Chrome Inspect signalait parfois des informations périmées et ses cibles ne correspondaient pas à la réponse CDP directe. La page locale n’a pas pu être réouverte de manière vérifiable, donc aucun fix localhost n’est enregistré. La demande de création du serveur temporaire par `Start-Process` a été refusée par la politique d’exécution avant le lancement (`CreateProcess ... Rejected ... blocked by policy`). Aucun contournement n’a été tenté.

**Commandes et résultats.** L’outil `adb devices`, exécuté par le chemin absolu `adb.exe (chemin temporaire local omis)`, a renvoyé un appareil `device`, code `0`. `adb forward tcp:9223 localabstract:chrome_devtools_remote` a réussi, code `0`. À la fin, `adb forward --remove tcp:9223` a réussi, code `0`; les listes `forward` et `reverse` étaient vides. Aucun serveur local ni écouteur sur 8765 n’a été laissé actif.

Deux lancements de recette ont échoué avant Playwright à cause d’une faute de transcription du répertoire de travail. Le premier a été rejeté avant création du processus avec `Nom de répertoire non valide`, erreur système 267. Le suivant a lancé npm dans un mauvais dossier et a renvoyé `ENOENT` pour `TD5/tests/package.json`, code `-4058`. Aucun code applicatif n’a tourné dans ces tentatives. La commande exacte `npm.cmd --prefix TD5/tests run test:essentiel` a ensuite été exécutée à la racine correcte. stdout final confirme 19 tests, 19 réussis et 0 échec. Chromium 159.0.8154.59 vérifie recherche et routage simulés, GPS navigateur, arrêt/redémarrage, activation puis arrêt de la boussole. stderr vide, code `0`. Reçus sous `../logs/raw/s25-final-essential-20261215.*`. La recette `node .\TD5\tests\lancer.mjs --avance` avait aussi répondu code `0` après les modifications d’interface, avec tests simulés GPS, changement de destination, simulation, AR/boussole et libération des ressources.

**État restant.** Le téléphone a confirmé l’ouverture puis la fermeture de la caméra et la réception d’un événement d’orientation. Cela ne valide pas le sens de rotation ou la justesse du guidage. Le GPS réel a été observé sur le site public, mais le test GPS localhost reste incomplet malgré l’autorisation accordée. Aucun commit, push ni nouvelle archive n’a été effectué. La version publique n’inclut pas les changements locaux.

## Réactivation et publication de la boussole/AR — 15 décembre 2026

**Objectif.** Mettre en ligne un TD5 testable depuis téléphone et ordinateur, avec les fonctions opérationnelles existantes. L’utilisateur venait de constater que les commandes caméra et boussole étaient absentes de la version Pages.

**Constats et choix.** Chrome Android sur le S25 avait déjà confirmé, sur la copie locale correspondante, l’ouverture/fermeture de la caméra arrière, le rendu Babylon.js, la libération de la piste à la fermeture et la réception d’un événement d’orientation. La rotation physique contrôlée et la précision directionnelle n’avaient pas été mesurées. Le code rend donc les boutons visibles dans « Options », les permissions restent déclenchées au clic et l’AR est annoncée expérimentale. Le plan Leaflet reste le choix tactile. Aucun trajet direct n’est présenté comme un itinéraire piéton.

**Validation locale.** Commande exacte : `npm.cmd --prefix TD5/tests run test:essentiel`. Entrées IGN/OSRM/GPS simulées; Chromium `159.0.8154.59`. stdout : 19 tests réussis, 0 échec, recherche avec choix, route avec distance/durée, GPS arrêt/redémarré, boussole démarrée et arrêtée; stderr vide; code `0`. `git diff --check` code `0`. Logs sous `logs/raw/release-candidate-essential-20261215.*`.

**Périmètre du commit.** `git diff --cached --name-only` a compté 14 chemins, tous `TD5/`. `OUTSIDE_TD5=0`, `PERSONAL_PATH_ADDITIONS=0`, `HIGH_CONFIDENCE_SECRET_MATCHES=0`, `RAW_LOGS_STAGED=0`. Les journaux bruts, `.codex-attachments/` et les captures responsive non indexées n’ont pas été ajoutés. Commit `f0c1c62c5bcbaef724c527c0de8fad67514a018e`, message `TD5 : réactiver la boussole et la vue AR`. Push réussi : `a7fdd45..f0c1c62 main -> main`, code `0`, stderr vide. Reçu `logs/raw/push-f0c1c62-20261215.*`.

**Publication prouvée.** URL `https://ayoub-regd.github.io/r506-multimedia/TD5/`. Douze réponses HTTPS sont HTTP 200 et leurs octets correspondent aux fichiers locaux par SHA-256, du `index.html` au modèle GLB et son texte de licence; zéro écart. La recette mobile publique `node .\TD5\tests\lancer.mjs 'https://ayoub-regd.github.io/r506-multimedia/TD5/' --essentiel` réussit avec code `0`, stderr vide. Elle simule les services et confirme Leaflet sur téléphone émulé, recherche/choix, réponse OSRM, GPS arrêté/redémarré et simulation. Le navigateur publié à 390×844 montre les boutons AR/boussole activés dans « Options ». La boussole a été cliquée puis arrêtée; l’état final affiché était inactif. Zéro erreur de page; six avertissements MapLibre restent sans effet constaté.

**Erreurs et reprises.** Deux lancements de la recette locale n’ont pas démarré, car le champ `workdir` de l’outil contenait une transcription incorrecte. PowerShell a renvoyé `OpenError: Could not find a part of the path` avant npm. Le premier wrapper a continué et a retourné 0 malgré l’erreur de redirection; le deuxième a arrêté avec 1. Aucun test n’a tourné dans ces deux cas. En omettant le champ de répertoire de travail et en utilisant le répertoire courant du dépôt, la même commande est passée avec 19/19. Lors de l’enregistrement des empreintes Pages, une enveloppe PowerShell a aussi retourné `1` malgré `MISMATCHES=0`, car la redirection empêchait de récupérer la valeur de retour d’une fonction; la décision a été corrigée en lisant la dernière ligne de sortie, puis la comparaison a repassé code `0`, 12/12. Une tentative d’ouvrir `chrome://inspect/#devices` a été refusée par la politique de l’outil, qui n’accepte que les URL HTTP/HTTPS; aucun moyen de contournement n’a été tenté.

**Limites restantes.** Le site courant n’a pas été rouvert sur le S25 après son déploiement. L’essai physique précédant la publication confirme caméra et réception d’un événement capteur, mais pas le sens de rotation de la flèche. Microphone, reconnaissance et synthèse vocale réels n’ont pas été validés. Les vues satellite/hybride et les monuments hors Tour Eiffel restent limités. Aucun autre service ni dépendance n’a été ajouté; aucune archive Drive n’a été reconstruite.

## Recherche mobile, modèles 3D et écran paysage — 15 décembre 2026

**Objectif et choix.** Rendre le microphone repérable à côté du champ, montrer la transcription vocale à l’utilisateur, rapprocher le fond de carte et enrichir modestement le prototype 3D sans créer de catalogue distant ni charger des assets au démarrage. Après vérification des fiches et licences, trois GLB annoncés CC0 1.0 ont été ajoutés localement : Colisée (1 564 772 octets), pyramide égyptienne générique (976 904 octets) et tour de Pise (1 658 504 octets). Ils ne sont pas des reproductions géographiques exactes. Le catalogue totalise quatre choix avec la Tour Eiffel. Les modèles se chargent à la demande; l’application principale et son GPS ne dépendent pas de Babylon.js.

**Interface.** Le microphone est un SVG inline adjacent au champ. La transcription est affichée dans le champ puis dans le statut des résultats; elle reste absente des logs. L’utilisateur choisit toujours un résultat IGN. Le sélecteur de carte est visible au bord supérieur de la carte, et Leaflet mobile indique que seul le plan est disponible. La recette responsive a révélé que les actions principales étaient hors écran en paysage 844×390. Une règle ciblée pour écran tactile en paysage court met la recherche et les commandes à gauche, la carte à droite.

**Échec initial du test monument.** `npm.cmd --prefix TD5/tests run test:monument-cible` a échoué, code `1`. Les premières sorties de recette montraient les sous-scénarios de boucle de rendu et de chargement retardé réussis, mais l’attente de carte/destination expirait et l’inspection de visibilité timeoutait. Analyse : (1) le test cherchait `.leaflet-container` comme descendant alors que Leaflet applique cette classe à l’élément `#carte-monument` lui-même; (2) le test lisait `state().centre` sans `await`, alors que `state()` est asynchrone; (3) l’assertion comparait le titre « Colisée » et le lien de destination au libellé de résultat « Colisée · Rome ». Ces échecs venaient du test, pas du code de la carte ou du modèle. Après correction, une nouvelle assertion de titre trop stricte a également été corrigée pour comparer le nom du monument, sans sa ville.

**Échec responsive réel.** `node .\TD5\tests\responsive-visuel.mjs` a réussi aux formats 320×568 et 390×844, mais a échoué à 844×390 : `coreActionsVisible=false`, erreur `Les commandes principales sortent du premier écran.`, code `1`. La capture avant correction montre la carte et les contrôles GPS sous la zone visible. Le layout paysage court a été modifié; la relance mesure la carte à 526×286, les commandes principales visibles, largeur de document 844 et aucune petite cible tactile.

**Résultats et reçus.** `npm.cmd --prefix TD5/tests run test:voix` : transcription « Tour Eiffel » simulée, deux résultats IGN, choix manuel, transcription absente des logs, arrêt/redémarrage et callback d’ancienne session ignoré; zéro `pageerror`, code `0`. `npm.cmd --prefix TD5/tests run test:monument-cible` : les trois GLB ajoutés chargés, repère/titre/lien mis à jour, transfert destination hostile ou invalide rejeté, aucune boucle résiduelle en absence de résultat, sélections retardées limitées à une boucle; Chromium 159.0.8154.59, zéro `pageerror`, code `0`. `npm.cmd --prefix TD5/tests run test:essentiel` : 19/19 tests Node, recherche/routage simulés, GPS et boussole arrêtés/redémarrés; code `0`. `node .\TD5\tests\responsive-visuel.mjs` : les trois formats passent, zéro débordement horizontal et boutons principaux visibles; code `0`. `git diff --check` et les trois `node --check` applicables passent, code `0` chacun.

Les sorties séparées des deux dernières recettes capturées sont dans `logs/raw/ux-monuments-cibles-correctif2-20261215.*` et `logs/raw/ux-essentiel-mise-a-jour-20261215.*`. Le reçu vocal déjà conservé est `logs/raw/ux-voix-relance2-20261215.*`. Les logs bruts sont ignorés par Git; captures visuelles réussies dans `docs/preuves/TD5-VOIX-RECHERCHE-SIMULEE-*-20261215194319.png` et `docs/preuves/TD5-RESPONSIVE-*-20261215195332.png`. Les échecs corrigés et les sorties observées sont détaillés dans `docs/COMMANDES.md` et `VALIDATION.md`.

**Statut.** Modifications locales à TD5 uniquement. Aucun commit, push, déploiement ou archive Drive. La reconnaissance vocale et les nouveaux modèles restent à vérifier sur la version locale du S25; le site publié n’a pas été modifié.

## Ergonomie de la recherche et des fonds de carte — 15 décembre 2026

**Objectif.** Mettre les commandes vocales dans la zone de recherche et rendre le choix du fond de carte immédiatement proche de la carte sur les petits écrans.

**Choix et justification.** Le bouton microphone est adjacent au champ et conserve une cible de 44 px au viewport 320 px. Le menu est posé en haut de la carte, hors des commandes de zoom. En Leaflet, zoom étant à gauche, le menu est à droite. En MapLibre mobile, zoom étant à droite, le menu se déplace à gauche. Le mode Leaflet offre Plan OSM, Satellite IGN et Relief IGN. La couche relief est sélectionnée d’après le nom officiel de sa métadonnée WMTS, « Relief du terrain (MNT BD ALTI®) ». Elle est superposée au plan OSM à 38 % d’opacité pour préserver les rues.

**Validation de la source.** Le `GetCapabilities` officiel a répondu HTTP 200 et exposé les couches plan, photographies aériennes et relief terrain. Deux tuiles publiques à Nice ont répondu HTTP 200 : satellite JPEG de 12 611 octets et relief JPEG de 4 482 octets. Les recettes Playwright interceptent les tuiles IGN; elles ne sollicitent pas répétitivement les serveurs publics.

**Échecs reproduits et corrigés.** (1) `npm.cmd --prefix TD5/tests run test:essentiel`, code `1`, l’assertion du texte attendait l’ancien libellé de couverture. Le libellé a été établi d’après les métadonnées puis le test corrigé. (2) `node .\TD5\tests\responsive-visuel.mjs`, code `1` pendant deux essais, le contrôle du menu utilisait `bottom` absent des mesures. La propriété a été ajoutée, puis le viewport 320×568, 390×844 et 844×390 a réussi. (3) `node .\TD5\tests\lancer.mjs --stabilisation`, code `1`, le sélecteur interceptait le clic sur le zoom MapLibre. Le placement s’inverse selon le moteur et la relance réussit sur les cinq modes. Sorties sous `logs/raw/ux-fonds-essentiel-20261215-*`, `ux-responsive-fonds-20261215-*` et `ux-maplibre-relief-20261215-*`.

**Résultats finaux.** `npm.cmd --prefix TD5/tests run test:essentiel` code `0`, 19/19 tests Node plus parcours Chromium et transitions. `node .\TD5\tests\lancer.mjs --stabilisation` code `0`, cinq vues MapLibre, tracé conservé et aucune requête OSRM déclenchée par le sélecteur. `node .\TD5\tests\responsive-visuel.mjs` code `0`; sélecteur et zoom ne se chevauchent pas, voix et recherche restent dans la même barre. Captures `TD5-RESPONSIVE-*-20261215202845.png`.

**Limites.** Simulation navigateur uniquement pour le GPS, la reconnaissance vocale et les interactions WMTS automatisées. Seules deux tuiles IGN ont été récupérées réellement. Les fonds IGN ne couvrent que la France métropolitaine; hors de cette zone, le plan OSM demeure le choix fiable. Ces changements restent locaux, sans publication, commit, push ou archive Drive.

## Carte agrandissable sur téléphone — 15 décembre 2026

**Objectif et changement.** Donner temporairement plus d’écran au plan sans perdre la disposition de recherche. Le bouton « Agrandir » cache l’en-tête et les panneaux secondaires. « Réduire » ou Échap restaure la page. La hauteur de la carte est de 88 % de la hauteur visible. `carte.mjs` expose `resize()` pour les deux moteurs, `app.js` actualise le libellé et `aria-expanded`, puis redessine la carte.

**Validation.** `node .\TD5\tests\responsive-visuel.mjs` utilise 320×568, 390×844 et 844×390. Les hauteurs compactes/agrandies/réduites mesurées sont respectivement 216/500/216, 321/743/321 et 286/343/286 px. Code `0`, stderr vide. `node .\TD5\tests\lancer.mjs --stabilisation` valide la même action dans MapLibre, la conservation de la géométrie, le retour à la hauteur précédente et l’absence de requête OSRM additionnelle. Cinq vues MapLibre et le parcours de simulation existant restent réussis. Code `0`, stderr vide.

**Échecs réels du test et corrections.** Le premier essai ne récupérait pas correctement une promesse d’état de carte imbriquée. Le deuxième comparait OSRM à `1`, bien qu’une étape déjà ajoutée ait porté le compteur à `2`. Le troisième lisait l’état de simulation avant la fin de la fonction asynchrone. Ces défauts concernaient les nouvelles assertions et l’attente du test. Ils ont été corrigés, puis la commande complète MapLibre a terminé en code `0`. Commandes, stdout, stderr et diagnostics sont dans `docs/COMMANDES.md` et `logs/raw/ux-carte-agrandie-*`.

**Limites.** Tests Playwright Chromium uniquement. Les tuiles cartographiques ne sont pas validées par cette capture et aucun contrôle physique sur S25 n’a eu lieu. Aucun fichier hors TD5, commit, push, déploiement ou archive Drive n’a été touché pour cette fonction.


## Guide pas à pas après retour d’utilisation — 15 décembre 2026

**Problème observé.** Un utilisateur comprenait que le bouton « Ma position » n’affichait qu’un point, puis ne savait pas comment obtenir le trajet. Le mécanisme était ambigu : ce bouton démarre bien le suivi GPS et recentre la carte, mais n’ajoute pas automatiquement la position au départ de la route. Il fallait déjà connaître le panneau « Options GPS ».

**Solution retenue.** Le bouton « Aide » devient « Guide pas à pas ». Le panneau repliable explique la destination, le choix manuel d’un départ, le calcul, les détails sous la carte et le bouton d’agrandissement. Il met en évidence que le point bleu n’est pas encore un itinéraire et décrit la séquence « Ma position » puis « Options GPS » puis « Utiliser ma position comme départ ». Le message de refus GPS explique de réactiver la localisation du site et du téléphone puis de réessayer. Le guide reste replié à l’ouverture pour préserver la place, mais son contenu est testable à l’écran et défilable sur petit mobile.

**Commandes et résultats.** `node .\TD5\tests\lancer.mjs --essentiel` : code `0`, stdout confirme le guide et le refus simulé, stderr vide. `node .\TD5\tests\responsive-visuel.mjs` : code `0`, guide entièrement dans l’écran sur 320×568, 390×844 et 844×390, sans débordement. Logs finaux `logs/raw/ux-guide-demarrage-essentiel-final.*` et `ux-guide-demarrage-responsive-final.*`.

**Résultat incomplet du parcours général.** `node .\TD5\tests\lancer.mjs` a franchi les assertions du guide et de l’erreur GPS, puis échoué en code `1` dans la vérification caméra parce que `#ouvrir-ar` était désactivé par l’environnement Playwright. Le refus et le statut GPS sont simulés; ce parcours ne prouve pas l’accès caméra physique. L’exécution finale et les corrections des attentes obsolètes se trouvent dans `logs/raw/ux-guide-demarrage-parcours-final.*` et `docs/COMMANDES.md`.

**Publication.** Changements locaux à TD5 uniquement. Aucun commit, push, transfert Drive ou déploiement Pages.

## Publication du site et vérification mobile — 15 décembre 2026

**Objectif.** Mettre à jour `origin/main` avec le travail TD5 accumulé, sans toucher à la racine ni aux TD1–TD4, puis vérifier que Pages sert réellement la version poussée.

**Préparation.** `git fetch origin` a réussi et `main` était synchronisée avec `origin/main` au commit `bb06e23074f68f765bfffa312f3a7ca895612aa2`. Le diff indexé ne contenait que TD5. Les fichiers `.codex-attachments`, les logs bruts ignorés et les captures répétées n’ont pas été ajoutés. Les trois modèles GLB supplémentaires disposent de fichiers de licence CC0. Un premier `git diff --cached --check` a renvoyé `2` sur les fins de ligne CRLF de ces licences; elles ont été normalisées, puis le contrôle a terminé en code `0`.

**Commit et push.** La commande exacte était `git commit -m "TD5 : améliorer la navigation mobile et enrichir les monuments 3D"`, code `0`. Résultat `6fadcd8e4e5e5078fb71af36588c6295afc008a6`. `git push origin main` a terminé en code `0` avec `bb06e23..6fadcd8 main -> main`. `git ls-remote origin refs/heads/main` a retourné le même SHA.

**Déploiement.** Le workflow Pages du SHA publié est terminé avec conclusion `success`. Une première lecture HTTP 200 faite pendant le workflow renvoyait encore l’ancien HTML de 9 163 octets, sans le nouveau libellé du guide. Après la fin du déploiement et une nouvelle lecture anti-cache, l’HTML faisait 11 344 octets et correspondait au fichier local. Les empreintes de six ressources textuelles et des quatre modèles GLB sont identiques; détails dans `docs/COMMANDES.md`. Cette différence initiale était un délai de propagation, pas une preuve de réussite par le seul code HTTP 200.

**Contrôle public.** Un parcours Playwright Chromium simulant un téléphone 390×844 a ouvert le site, déroulé le guide, vérifié l’instruction de départ GPS, contrôlé la visibilité du microphone et du choix cartographique, puis agrandi et réduit la carte. Sortie observée `HTTP 200`, toutes les assertions réussies, zéro erreur JavaScript, code `0`. Cela ne teste pas le S25 physique. Les essais physiques du GPS, de la caméra, des capteurs et de la reconnaissance vocale restent nécessaires.

**Réserve connue.** La recette générale locale reste arrêtée au scénario caméra parce que `#ouvrir-ar` est désactivé dans ce contexte Playwright. La recette essentielle et la responsive ont réussi, mais le contrôle public ci-dessus n’a pas prétendu valider caméra ou capteurs. Aucun fichier hors TD5 n’a été commité.

## 16 décembre 2026 — diagnostic des vues satellite et hybride IGN

**Objectif.** Corriger les vues montrées vides par l’utilisateur autour de la Tour de Pise, sans modifier TD1 à TD4 ni publier le changement.

**Éléments observés et hypothèses.** Les captures affichent la Tour de Pise en Italie. Les sources MapLibre raster du projet ont l’emprise `[-5.2, 41.3, 9.6, 51.1]`; la longitude du monument est d’environ 10.397° E. Selon la spécification MapLibre, `bounds` borne les tuiles demandées. En outre, `setMode()` cachait le fond vectoriel mondial en satellite et ne conservait que les couches `symbol` en hybride. Ces deux éléments expliquent les captures : aucune tuile IGN hors emprise et aucun fond vectoriel de repli.

**Choix et changements.** Pas de tentative d’étendre artificiellement l’emprise IGN en Italie. Une source publique française ne garantit pas des orthophotos en Italie. Les couches vectorielles MapLibre restent maintenant visibles sous l’imagerie; en hybride le raster est derrière la première couche d’étiquettes, en satellite il reste au-dessus du plan mais sous les repères et le trajet. Le repli Leaflet conserve également OSM sous les tuiles IGN. Le sélecteur et les messages indiquent la couverture France métropolitaine.

**Fichiers modifiés.** `TD5/carte.mjs`, `TD5/app.js`, `TD5/index.html`, `TD5/monuments.js` et `TD5/monuments.html`. Les documents `TD5/docs/SOURCES.md`, `TD5/VALIDATION.md` et `TD5/docs/COMMANDES.md` consignent sources et preuves; aucun fichier TD1–TD4 n’est modifié.

**Vérifications.** Documentation officielle consultée : spécification MapLibre des sources raster, guide WMTS et actualités IGN sur les emprises publiées; coordonnées croisées avec la fiche UNESCO de Piazza del Duomo. `npm.cmd --prefix TD5/tests run test:finalisation` a terminé en code 0 (19/19 tests unitaires). Après ajout de l’assertion sur le fond de repli, `node .\TD5\tests\lancer.mjs --stabilisation` a terminé en code 0; les cinq vues et le fond vectoriel visible en satellite/hybride sont testés, WMTS simulé. Après le correctif favicon, `node .\TD5\tests\lancer.mjs --essentiel` a terminé en code 0. Un contrôle navigateur temporaire a observé à Pise 0 requête IGN, fond vectoriel et repère visibles, zéro erreur page; à Paris, 12 réponses WMTS HTTP 200 et imagerie visible en satellite/hybride, zéro erreur page. Les scripts temporaires n’ont pas été conservés et leurs sorties séparées/code de sortie ne sont pas revendiqués; captures dans les chemins temporaires consignés dans `VALIDATION.md`. Le contrôle du favicon a vu HTTP 200 et aucune erreur HTTP/console/page, code 0. L’ancienne réserve Paris sur `tilesLoaded/imageryLoaded` n’a pas été remesurée et reste ouverte. Aucun smartphone réel, commit ni push n’a été effectué.

## 16 décembre 2026 — validation finale ciblée des fonds IGN

**Motif de la reprise.** La première exécution de `node .\TD5\tests\lancer.mjs --monument-cible --maplibre` utilisait le viewport mobile par défaut. Le choix automatique du moteur sélectionnait donc Leaflet et le nouveau contrôle MapLibre retournait `NON_APPLICABLE`; code 0, mais la régression visée n’était pas exercée. Le test a été renforcé avec une page dédiée en 1440×950 et le paramètre explicite `carte=maplibre`, sans modifier le comportement utilisateur.

**Test d’intégration après correction du banc.** Commande exacte : `node .\TD5\tests\lancer.mjs --monument-cible --maplibre`. Entrée : sélection « Tour de Pise » dans la page monuments, puis choix Satellite et Hybride. Sortie : `FONDS_IGN_HORS_EMPRISE=PASS carte MapLibre et repère conservés à Pise en satellite/hybride; 0 requête IGN.` Les autres lignes indiquent le chargement du catalogue, `PAGE_ERRORS=[]`, et un rendu GLB actif unique. `stderr` vide, code de sortie `0`. Reçu brut : `logs/raw/ign-fallback-monument-maplibre.stdout.txt`, `.stderr.txt`, `.exit.txt` et `.command.txt`.

**Contrôle direct P0, services réels à faible volume.** `node .\TD5\tests\cartographie-p0-reel.mjs --paris` : les quatre vues stabilisent `styleLoaded`, `tilesLoaded` et `imageryLoaded` à `true`; 24 réponses WMTS sont HTTP 200; zéro erreur navigateur; code `0`. `node .\TD5\tests\cartographie-p0-reel.mjs --pisa` : zéro requête IGN, fond vectoriel, route et repère visibles; zéro erreur navigateur; code `0`. Les stdout, stderr et codes sont enregistrés séparément sous `logs/raw/maplibre-ign-idle-paris.*` et `maplibre-ign-idle-pisa.*`. Les captures satellites/hybrides correspondantes sont également dans `logs/raw/` et exclues de Git.

**Recette générale antérieure à ce cas de régression.** `npm.cmd --prefix TD5/tests run test:finalisation` : 19/19 tests Node, parcours navigateur complet défini par cette recette, `PAGE_ERRORS=[]`, stderr vide, code `0`. Sorties `logs/raw/maplibre-idle-test-finalisation.*`. Elle avait déjà couvert le contrôleur MapLibre et les cinq modes avec WMTS simulé; le test ciblé ci-dessus ajoute la couverture géographique Pise sur la vraie page monuments sans répéter la suite.

**Constat restant.** L’ancienne mesure immédiate `tilesLoaded=false` à Paris n’est plus reproduite après l’attente de stabilité : le test direct attend les tuiles et transitions avant de lire l’état. Une tuile parisienne a une résolution ou une apparence distincte malgré HTTP 200; aucun diagnostic de contenu de tuile ne permet d’attribuer sa cause. À Pise, les photographies IGN ne sont pas disponibles; le plan vectoriel est la solution attendue.

## Contrôle de la version publique après correction locale — 16 décembre 2026

**Objectif.** Vérifier qu’un HTTP 200 correspond bien à la correction cartographique, et non à une ancienne page encore accessible.

**Commande exacte.** `Invoke-WebRequest` vers `https://ayoub-regd.github.io/r506-multimedia/TD5/carte.mjs?audit=20261216-final`, puis lecture de l’index et recherche des marqueurs locaux dans les deux réponses.

**Entrées et sorties.** Une comparaison des octets a donné HTTP 200; ressource distante : 20 258 octets, SHA-256 `514299cf800bc0c46befbe17638deff94342920a752050fa9d033ca4f041c237`; fichier local : 22 248 octets, SHA-256 `3d1b83e458fa5b05d8e3d68920990757c16843bf01e0e1796bf76e52c76ae7b2`; `ExactMatch=False`. L’index public avait répondu HTTP 200 et mesurait 11 344 octets lors du contrôle précédent.

**Interprétation et statut.** GitHub Pages répond, mais sert le code antérieur à la correction locale. Aucun commit ni push n’a été effectué. Code de sortie `0`; aucune sortie d’erreur observée.

Les fichiers `ign-public-compare-20261216.stdout.txt`, `.stderr.txt` et `.exit.txt` gardent le reçu brut; ils restent locaux et ignorés par Git.

## Commit et publication du correctif — 16 décembre 2026

**Action autorisée.** La demande antérieure de mettre le dépôt GitHub à jour couvre cette correction. Prépublication : diff limité à TD5, recherche de motifs secrets/chemins privés sans correspondance; `.codex-attachments`, captures et logs bruts non ajoutés. Le favicon nécessaire, sous `TD5/assets/`, est inclus.

**Commande et résultat Git.** `git commit -m "TD5 : corriger les fonds IGN hors couverture"` a créé `e1c322fb34b69d03f55b80188775e5e0b494261a` (16 fichiers). `git push origin main` a renvoyé `8bd38a9..e1c322f main -> main`; stderr vide, code `0`. `git status --short --untracked-files=no` est vide; `HEAD` et `origin/main` valent le SHA publié.

**Déploiement.** Le workflow GitHub Pages nº 42, run `49699048776`, SHA `e1c322fb34b69d03f55b80188775e5e0b494261a`, est `completed/success`. Le contrôle public des sept ressources (HTML/CSS/JS/pages/favicon) donne HTTP 200 et correspondance SHA-256 exacte avec les fichiers locaux. Les tailles, empreintes et reçus bruts sont consignés dans `VALIDATION.md` et `COMMANDES.md`.

**Contrôle utilisateur mobile simulé.** `node .\TD5\tests\lancer.mjs 'https://ayoub-regd.github.io/r506-multimedia/TD5/' --essentiel` : code `0`, Chromium 159.0.8154.59, stderr vide. Recherche vocale, sélecteur cartographique près du plan, guide, recherche/routage simulés, GPS simulé et simulation locale vérifiés. Ce contrôle n’est pas un essai physique du S25. Reçu brut dans `logs/raw/pages-mobile-e1c322f-20261216.*`.

## Erreur de chemin dans un contrôle documentaire — 16 décembre 2026

Une première lecture de statut a été lancée depuis un chemin de travail mal saisi. `Get-Content`, `git` et `rg` ont alors signalé respectivement des fichiers introuvables et l’absence de dépôt Git; aucune commande n’a écrit dans le dépôt. Le code de sortie de la première lecture PowerShell n’a pas été conservé; les invocations `git`/`rg` ont échoué avec le code `1`. Les mêmes vérifications, relancées depuis la racine correcte, ont réussi; `git diff --check` a renvoyé le code `0`. Aucun test applicatif n’a été relancé, car seul le journal a changé.
