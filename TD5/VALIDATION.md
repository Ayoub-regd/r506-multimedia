# Validation — AR Navigator TD5

Date de cette validation : 11 décembre 2026 (Europe/Paris). Base avant les correctifs de cette série : `1c78ce654ac9fbb429d1275166d04c581bae91db`. Les résultats bruts sont conservés localement sous `logs/raw/`; ces logs sont ignorés par Git et exclus de l’archive de partage.

## Tests automatisés réellement exécutés

Commande finale : `npm.cmd --prefix TD5/tests test` — opération `TD5-20261211-SUITE-09`, 16:56:36–16:57:16, code de sortie **0**.

- **Unitaires Node.js : 9/9 réussis.** GeoJSON longitude/latitude, validation de coordonnées, caps cardinaux, passage 359°/0°, cap capteur et cap Safari, orientation du téléphone, progression à un croisement, retour confirmé, fluctuations GPS, grands sauts, expiration des confirmations après 15 secondes, horodatages inversés/invalides, distance entre la fin du tracé et la destination et signe de rotation Babylon.
- `node --check` a passé les six fichiers JavaScript contrôlés; `git diff --check` final a terminé sans erreur.
- **Playwright Chromium 158.0.8127.108 : 10 groupes réussis**, aucune erreur JavaScript non gérée. Le parcours vérifie l’ouverture du guide, les contrôles responsive à 320, 360, 390, 430, 730, 731, 768 et 1280 px, la carte, le GPS simulé et son arrêt/redémarrage, la sélection de destinations, les appels IGN d’adresses et de POI, un itinéraire OSRM simulé, l’arrivée, le retour arrière, le recalcul, les erreurs réseau/HTTP/JSON, les réponses obsolètes, le mode démonstration et la copie des logs expurgés.
- **Voix simulée dans Playwright :** transcription française fictive, envoi au géocodeur, choix humain parmi plusieurs résultats, index POI, transcription absente des logs, permission refusée, arrêt/redémarrage, fermeture à l’entrée en simulation, API absente et saisie clavier de secours. Ce test n’utilise aucun vrai microphone ni service de reconnaissance.
- **AR simulée :** refus de permissions, caméra construite à partir d’un flux canvas simulé, arrêt des pistes, destruction du moteur, Babylon.js chargé, et secours 2D lorsque Babylon ou WebGL est indisponible. Ce ne sont pas des essais matériels.
- **Fin de trajet non routée :** le test simule un itinéraire s’arrêtant à 40 m de sa destination; l’interface affiche l’avertissement et ne déclare pas l’arrivée.

Les tuiles, résultats IGN, réponses OSRM, coordonnées GPS, capteurs, permissions et flux caméra sont interceptés ou simulés dans la suite automatisée. Les scripts de bibliothèques nécessaires au navigateur ont été chargés pendant les parcours.

## Vérifications d’API réelles

Une poignée de requêtes publiques a été lancée manuellement le 11 décembre 2026; ce ne sont pas des tests répétés à chaque fix GPS.

- **IGN :** une recherche par défaut `Tour Eiffel` et une recherche `Tour Eiffel Paris` renvoyaient des noms de rues, sans POI du monument. La documentation IGN indique un index des lieux nommés; la requête `index=poi` a réellement renvoyé le POI **Tour Eiffel — Paris — monument**. C’est pourquoi l’application interroge maintenant une fois l’index d’adresses et une fois l’index POI par action, puis fusionne et déduplique jusqu’à cinq résultats. Le test simulé vérifie qu’une erreur HTTP 503 de l’index POI laisse les résultats d’adresse disponibles.
- **Routage :** la requête réelle `routed-foot/route/v1/driving` a répondu HTTP 200, code `Ok`, 3 337 m, 2 673 s, 59 étapes; toutes les étapes de la réponse avaient `mode=walking`. La documentation/configuration OSRM associe le chemin `routed-foot` au profil `foot`. Il ne s’agit pas d’une requête au serveur automobile.
- **Limite :** une réussite ponctuelle prouve que les services répondaient à cet instant; elle ne garantit ni disponibilité continue ni accès futur. L’application continue à afficher les erreurs et conserve les fonctions qui ne dépendent pas du service en panne.

Les sorties réelles détaillées et horodatées sont sous `logs/raw/` et référencées dans `docs/JOURNAL.md`. Des extraits vérifiés et expurgés des chemins locaux sont fournis dans `docs/preuves/`; les journaux bruts ne sont pas inclus dans l’archive Drive. Les opérations SUITE-07 et SUITE-08 ont échoué sur des timestamps dupliqués par la simulation native Playwright, respectivement au scénario de progression et au scénario de fin de route. Les deux contextes de test utilisent désormais un horodatage simulé strictement croissant; SUITE-09 a validé le parcours complet.

## Affichage et publication observés

- Playwright a contrôlé l’absence de débordement horizontal aux huit largeurs indiquées. Des captures locales ont aussi été prises à 390 × 844 (mobile) et 1280 px (ordinateur), puis inspectées visuellement; la carte, le panneau de recherche, le guide et le guidage sont lisibles.
- L’index public `https://ayoub-regd.github.io/r506-multimedia/` et la page `https://ayoub-regd.github.io/r506-multimedia/TD5/` ont répondu HTTP 200. Les liens du TD5 figurent déjà dans l’index et le README racine.
- Après le push autorisé, vérifier que les deux URL publiques répondent et que le HTML/JavaScript servi contient le bouton vocal, le garde d’identité de session et la limite de confirmation GPS de 15 000 ms. Les résultats HTTP et marqueurs effectivement observés sont consignés dans le rapport de publication joint à l’archive Drive finale.

## Limites et essais encore nécessaires

- Utiliser GitHub Pages en HTTPS sur un Android récent avec Chrome et un iPhone avec Safari : autorisations réelles GPS/caméra/capteurs, sélection de la caméra arrière, orientation portrait/paysage, stabilité du compas et libération de la caméra.
- Parcourir réellement un itinéraire à pied, vérifier le comportement du GPS en rues parallèles ou en perte de signal, puis arrêter et redémarrer les modes.
- Tester la commande vocale avec l’API native d’un appareil. Selon le navigateur, l’audio peut être envoyé à son service distant; l’interface l’indique. Les résultats vocaux dépendent aussi du géocodeur IGN.
- Aucun modèle détaillé de monument ni ancrage visuel 3D n’est inclus. La flèche AR est une indication directionnelle qui n’est pas fixée dans le monde réel. Voir `docs/SOURCES.md` pour l’étude des options et les contraintes de licence/WebXR.
- Le suivi de progression est une estimation GPS. La durée OSRM est estimée; l’itinéraire dépend des données OSM et doit être vérifié sur place. Si OSRM ne rejoint pas précisément le point demandé, l’application signale le segment final non routé.

## Rejouer les tests

Dans PowerShell :

```powershell
Set-Location .\TD5\tests
npm ci
npm test
```

`npm test` exécute d’abord les tests unitaires puis lance le serveur de test et Playwright. Le lanceur ferme son serveur à la fin. Pour les seuls calculs : `node --test navigation.test.mjs` depuis ce même dossier.

## État Git

La série est destinée à `main`; les changements de code et tests sont limités à `TD5/`. La vérification du SHA local, de `origin/main` et de la propreté Git intervient après le commit et le push autorisés; le résultat final est inclus dans le rapport de publication de l’archive Drive.
