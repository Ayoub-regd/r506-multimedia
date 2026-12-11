# Journal de développement et de validation

Date des opérations : 11 décembre 2026 (Europe/Paris). Base Git au départ : `1c78ce654ac9fbb429d1275166d04c581bae91db`. Les sorties brutes sont conservées dans `../logs/raw/`, ignoré par Git et exclu de l’archive Drive afin de ne pas diffuser les chemins locaux. Des extraits vérifiés et expurgés sont archivés sous `preuves/`.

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

La création/extraction du ZIP sera vérifiée avant transfert. Le transfert Drive et sa présence seront vérifiables dans le dossier partagé; le fichier ZIP ne prétendra pas journaliser son propre téléversement.
