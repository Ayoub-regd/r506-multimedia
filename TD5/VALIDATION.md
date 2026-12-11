# Journal de validation — AR Navigator

Date locale des essais : 11 décembre 2026, Europe/Paris. Base Git : `d44ff56`. Les fichiers du TD5 restent en copie de travail.

## Services réels depuis Chromium 158.0.8127.108

Les requêtes sont parties d’une page locale. Les coordonnées de départ étaient publiques et injectées par Playwright dans la géolocalisation du navigateur.

| Vérification | Résultat observé |
|---|---|
| Leaflet et fond OpenStreetMap | Carte chargée et tuiles réelles affichées. |
| IGN, recherche « place massena nice » | HTTP 200, 3 entités. |
| OSRM/FOSSGIS, appel direct `routed-foot` sur deux points publics de Nice | HTTP 200, code `Ok`, 448,4 m et 360,5 s. Six étapes avec `mode: walking`. |
| Parcours UI « Place Garibaldi Nice » | IGN HTTP 200, 2 résultats sélectionnables. Sélection de « Place Garibaldi 06300 Nice », puis FOSSGIS HTTP 200. Étapes `walking`, 982 m et 787,9 s. L’interface a indiqué « 982 m · Durée estimée 13 min ». |
| Babylon.js 8.32.0 | CDN HTTP 200. Initialisation du moteur et flèche affichée en simulation. |

Les réponses réelles IGN et FOSSGIS ont été lues par le JavaScript de la page, ce qui vérifie que les requêtes interorigines étaient acceptées pendant ces essais.

## Contrôles automatisés

- Node.js 24.16.0, `node --test TD5/tests/navigation.test.mjs` : **5 tests réussis**. Coordonnées GeoJSON, distance et directions cardinales, coupure 359°/0°, caps absolus dans les quatre directions, appareil tenu en portrait ou paysage et incliné, progression et écart au tracé. Les cas du capteur absolu suivent les exemples de calcul du W3C.
- Playwright 1.66.0 installé par `npm ci`, commande `npm test` exécutée avec Chromium 158.0.8127.108 : **5 tests mathématiques et 7 groupes Playwright réussis**, aucune erreur JavaScript non gérée. Le guide est visible au chargement, repliable et rouvrable. Absence de débordement à 320, 360, 390, 430, 730, 731, 768 et 1280 px; appuis tactiles en 390 × 844, GPS simulé et redémarrage, orientation injectée, résultats IGN et calcul OSRM interceptés, arrivée et recalcul, réponses `NoRoute`, HTTP 429, JSON invalide, annulation et panne réseau, démonstration et copie expurgée, refus GPS/orientation/caméra, exception synchrone de `watchPosition`, fermeture du flux simulé et libération de Babylon, secours 2D lorsque le script ou WebGL est indisponible.
- Reproductibilité vérifiée après installation propre avec `npm ci --prefix TD5/tests --no-audit --no-fund`, puis nouvelle exécution complète de `npm --prefix TD5/tests test` : succès. `npm --prefix TD5/tests audit --audit-level=moderate` : **0 vulnérabilité signalée** au moment du contrôle.
- `npm test` démarre son serveur HTTP de test local sur un port libre sous `/r506-multimedia/TD5/` et le ferme en fin d’exécution. La suite confirme que l’application et ses modules se chargent correctement sous le sous-chemin de publication GitHub Pages.
- Syntaxe des fichiers `app.js`, `ar.js`, `navigation.mjs`, `tests/lancer.mjs` et `tests/parcours.mjs` vérifiée avec `node --check`. `git diff --check` exécuté pour les modifications Git suivies. Vérification du statut Git pour le périmètre des nouveaux fichiers.

## Écarts rencontrés et résolution

- Les requêtes directes lancées via le terminal ont échoué avec `curl (7)`. Le navigateur a pu effectuer les requêtes réelles et lire les réponses.
- Le premier contrôle navigateur a hérité d’une interception bloquant Leaflet, posée lors du test de panne de P1. Les scénarios ont été isolés dans de nouveaux contextes Playwright.
- Le test de recalcul était lancé exactement à la destination. L’application a correctement signalé « Départ et destination confondus ». Le test replace le GPS au départ avant d’injecter la réponse `NoRoute`.
- Une attente de cinq secondes ne suffisait pas pour rejouer le tracé de démonstration. La suite attend maintenant jusqu’à 15 secondes sur ce scénario, sans modifier la vitesse de simulation.
- La consultation de l’API Device Orientation du W3C et du dépôt public OSRM a confirmé les événements de cap absolu et le profil piéton séparé. Le problème de compatibilité Safari iOS et `webkitCompassHeading` est également signalé dans le dépôt W3C.
- Un premier lancement propre de `npm test` échouait si le serveur manuel n’était pas actif. Le lanceur crée maintenant le serveur de test et le ferme automatiquement. La suite complète a réussi ensuite.
- Une exception synchrone de `watchPosition` pouvait interrompre le clic sur « Démarrer le GPS » avant la mise à jour de l’interface. L’application affiche désormais un état explicite et journalise le refus ou l’échec; un scénario Playwright vérifie ce chemin.
- L’ajout du guide a rendu deux sélecteurs `summary` ambigus dans les tests. Les sélecteurs ciblent maintenant explicitement le guide ou le panneau Diagnostic; la suite complète a réussi ensuite.

## Vérifications physiques restantes

- Android Chrome et iPhone Safari en HTTPS. Vérifier l’autorisation des capteurs et de la caméra arrière, la rotation de la flèche vers des repères connus en portrait et paysage et l’affichage en cas de perturbation du compas.
- Parcourir réellement un itinéraire, confirmer la réactivité du GPS, la cohérence du guidage et la détection indicative de l’arrivée. Répéter après arrêt et redémarrage.
- Vérifier sur l’appareil que l’indicateur de la caméra s’éteint à la fermeture ou en quittant la page. Les tests Web ont contrôlé l’état d’un flux simulé.
- Refaire un essai sur GitHub Pages après publication autorisée. Les fichiers racine, commits, pushes et réglages de publication restent hors des modifications de cette session.

## État du dépôt distant

Le 11 décembre 2026, l’API publique GitHub indiquait que `main` se terminait au commit `d44ff56e6b945dc6cea4274b99252fee94f73db4`, identique au HEAD local. Le dossier `TD5` n’existait pas dans le dépôt distant. Le HTML de l’index distant présentait les liens TD1 à TD4 seulement. L’application n’était donc pas publiée depuis cette branche au moment du contrôle.
