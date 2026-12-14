# Journal de développement et de validation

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

**Erreur de reçu et récupération.** L’appel Drive a créé le nouveau fichier, puis le script d’orchestration a échoué pendant la sérialisation locale avec `ReferenceError: TextEncoder is not defined`. L’erreur est postérieure au téléversement; aucun second téléversement n’a été déclenché. Une lecture du dossier a retrouvé exactement un nouvel élément, et les métadonnées de celui-ci ainsi que de l’archive antérieure ont été relues. La taille et le SHA-256 du premier ZIP local concordaient avec Drive. L’ID et l’URL du nouvel élément sont dans `docs/ETAT_PROJET.md`; le reçu structuré est conservé dans `logs/raw/drive-archive14-cloture-upload-readback-01.json`.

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

**Échecs d’essai et reprises.** La racine `/` du serveur temporaire a renvoyé 404; ouvrir `/index.html` a contourné le défaut de routage de ce serveur de test. Une assertion trop stricte attendait « Jardin Albert 1er », alors que le résultat IGN était libellé comme adresse; l’inspection de la liste a permis de sélectionner le résultat réellement fourni, sans changer l’application. La tentative de géolocalisation par surcharge DevTools n’a pas produit de fix avant timeout; le scénario a alors utilisé le fournisseur géographique de Playwright. Le navigateur a refusé les vrais événements DeviceOrientation; le contrôle de rotation a donc injecté des événements synthétiques, avec plus de 150 ms entre mises à jour pour respecter le rythme d’actualisation. Une première capture AR sans position n’affichait pas de flèche car aucune cible n’était définie; le scénario directionnel a ensuite fourni GPS simulé et destination. Une première tentative d’itinéraire a expiré pendant l’attente du résultat IGN et n’a envoyé aucune requête OSRM; le parcours complet ultérieur a réussi. Des erreurs de commande/formatage de test et un nom de capture déjà utilisé ont été corrigés avant validation; aucun de ces cas ne démontre une erreur de l’application. Les sorties détaillées de ces commandes inline n’ont pas été exportées dans `logs/raw`; les valeurs observées, entrées et preuves visuelles sont consignées ici et dans `VALIDATION.md`.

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
