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
