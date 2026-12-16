# Validation — AR Navigator TD5

## Publication GitHub Pages vérifiée — 15 décembre 2026

Commit applicatif publié : `634b1f946b88011131f66a8a91f003224c35dac1` (`TD5 : adapter l’interface mobile et sécuriser la carte`). Le workflow [Pages run 49519168600](https://github.com/Ayoub-regd/r506-multimedia/actions/runs/49519168600) a terminé `completed/success`, code `0`.

Le HTML, le CSS et les modules chargés par l’application ont été comparés octet par octet entre le commit brut et GitHub Pages, cache désactivé. Les quatre réponses étaient HTTP 200 :

| Fichier | Octets | SHA-256 | Égal au commit |
|---|---:|---|---|
| `TD5/index.html` | 8 638 | `87d59a50ef934a964932f9c53205402ab8a45714270dd8091609773c3e9068fc` | oui |
| `TD5/navigator.css` | 8 746 | `eb6b2917a3a86daa9d81e3cbdeaaa68fdc9f6c49a3fb7ff0552d0b830a288d14` | oui |
| `TD5/app.js` | 53 369 | `5bbfa5f31aa5eecb0e61e457b8521b25032799b7d94eef74899b61f4fdec4bb1` | oui |
| `TD5/carte.mjs` | 18 044 | `1bb3ad60e352536f269340b00f7938f4ecca71c2fb8f7fb4b51735741c43f769` | oui |

Commande du parcours public : `node .\TD5\tests\lancer.mjs https://ayoub-regd.github.io/r506-multimedia/TD5/ --essentiel`. Résultat code `0`, stderr vide, Chromium `159.0.8154.59`. Il vérifie l’interface simplifiée sur le site publié, la recherche IGN simulée et la sélection d’un résultat, le calcul piéton OSRM simulé, le suivi GPS simulé avec arrêt/redémarrage, puis la simulation et le retour au plan. Aucun trafic de test n’a été envoyé aux services IGN ou routed-foot. Reçus : `logs/raw/publication-pages-mobile-20261215.*` et `logs/raw/publication-assets-20261215.*`.

La mise en page aux viewports 320×568, 390×844 et 844×390 a passé `node .\TD5\tests\responsive-visuel.mjs` localement avant publication; les tuiles de cette recette étaient des SVG fictifs. L’appareil physique, ses autorisations, les tuiles sur réseau mobile, le GPS matériel et les fonctions AR/boussole laissées désactivées ne sont pas déclarés testés.

## Stabilisation fonctionnelle et route à étapes — 13 décembre 2026

Le périmètre final garde le calcul piéton OSRM/FOSSGIS, sa géométrie, la distance et la durée. L’ajout d’un point intermédiaire recalcule le trajet complet; le trait contrasté doit rester visible après zoom et changement de vue. La simulation simple est disponible et reprend la géométrie calculée, ou annonce clairement l’exemple local de Nice lorsqu’aucune route n’existe.

- `npm.cmd --prefix TD5/tests run test:finalisation` — **19/19 tests Node réussis**, puis parcours Chromium 158.0.8127.108 couvrant l’interface essentielle, GPS simulé, recherche IGN simulée, routage simulé, transitions et ressources AR, route à trois points, zoom, quatre vues MapLibre et prototype monument. `stderr` vide, code 0. Résultat complet : `logs/raw/stabilisation-recette-finale-02.stdout.txt`, `.stderr.txt`, `.exit.txt`.
- Preuve du parcours demandé : `docs/preuves/TD5-20261213-NICE-ROUTE-ETAPE-ZOOM-MOBILE.png`. Le test envoie départ, étape et destination simulés dans cet ordre, vérifie les cinq sommets de la géométrie de route, contrôle que tous tiennent dans le cadre avant zoom, puis vérifie après zoom et dans les vues plan/satellite/hybride/3D que la route et les trois repères restent visibles. Le changement de vue ne déclenche pas de nouvelle requête de routage. Sortie explicite dans `stabilisation-recette-finale-02.stdout.txt`.
- Le trajet de cette capture est une réponse OSRM interceptée dans Playwright : elle prouve l’affichage multi-étapes, pas la disponibilité du service pour ces points précis. Une requête ponctuelle réelle à routed-foot et une à IGN ont répondu HTTP 200; détails dans `docs/COMMANDES.md`.
- Carte réelle MapLibre mobile : `node TD5/tests/cartographie-p0-reel.mjs --mobile`, code 0, huit réponses IGN HTTP 200 et zéro erreur navigateur. Plan et 3D terminent leur chargement; satellite/hybride gardent des bandes manquantes et leurs indicateurs de chargement restent incomplets. La réserve est circonscrite à ces fonds et explicitée dans l’interface.
- Les capteurs, GPS, permissions, caméra et réponses de test ne constituent pas une validation physique. Aucun smartphone réel n’a été utilisé.

## Reprise finale — 12 décembre 2026

Révision vérifiée : ea32744a1b79e45b4fb83de25266623586345eb7. main et origin/main pointent sur ce même SHA. Les TD1 à TD4 sont inchangés.

- Unitaires et fuzz : node --test TD5/tests/navigation.test.mjs TD5/tests/annonces.test.mjs TD5/tests/fuzz.test.mjs — 16/16 réussis, fuzz déterministe de 10 000 cas; code 0, stderr vide.
- Mutations : node TD5/tests/mutation-runner.mjs — 10/10 défauts injectés détectés par assertion; classificateur assertion/exception/erreur de lancement passé; code 0.
- Playwright standard et avancé : Chromium 158.0.8127.108, code 0 pour les deux. Les boutons sont actionnés par clic/tap du navigateur automatisé. GPS, capteurs, permissions, microphone et caméra sont simulés. Sélections successives, parcours, erreurs réseau, diagnostics/copie, annonces, AR et ressources sont couverts.
- 3D et transitions : Babylon.js 8.32.0 a chargé le GLB de 1 593 236 octets. Les 50 cycles et les régressions ciblées monuments/transitions ont passé, code 0. Mesures headless, sans valeur prédictive sur les FPS ou la mémoire GPU d’un téléphone.
- Compatibilité : Chromium 158.0.8127.108, Firefox 162.0 et WebKit Playwright 27.2 passent. WebKit simulé n’est pas Safari sur iPhone.
- Pages : la recette Playwright sur https://ayoub-regd.github.io/r506-multimedia/TD5/ passe. Dix ressources en ligne ont répondu HTTP 200 et correspondaient octet pour octet aux fichiers locaux de la révision contrôlée.
- Services réels, faible volume : une recherche IGN Tour Eiffel Paris a répondu HTTP 200 avec trois entités. Une requête routed-foot a répondu HTTP 200, code Ok, 393,1 m, 382,9 s et sept étapes. Une requête par service; aucune donnée personnelle ni charge répétée.
- npm.cmd --prefix TD5/tests audit --audit-level=moderate : zéro vulnérabilité connue au niveau demandé, code 0.
- Le contrôle node --check de 16 fichiers JS/MJS avait terminé à 0, mais son ancienne sortie ne contient que le code de retour; il n’est pas présenté comme une preuve stdout complète.

Le premier script de comparaison Pages a omis le préfixe local TD5/ : il a comparé le mauvais index.html et généré des ENOENT. C’était une erreur du banc. Le script corrigé lit TD5/<fichier>; les dix réponses HTTP et SHA-256 correspondent. Les deux sorties sont conservées sous logs/raw/confidence-pages-hashes.* et confidence-pages-hashes-fixed.*.

Limite : aucun appareil physique n’a été testé. Permissions Android/iOS, caméra arrière, boussole en paysage, audio réellement prononcé, réseau mobile et performances/échauffement doivent encore être vérifiés. Le modèle de monument est stylisé et sans ancrage spatial.

Date de cette validation : 11 décembre 2026 (Europe/Paris). Base de travail : `823a552ae9392f78bb964a43bcdf69d0ddf0213c` (`main`). Les résultats bruts sont conservés localement sous `logs/raw/`; ces logs sont ignorés par Git et exclus de l’archive de partage. Des extraits expurgés de la recette finale et de la matrice sont ajoutés dans `docs/preuves/`.

## Approfondissement local — recette finale

Commande exécutée : `npm.cmd --prefix TD5/tests test` (le script appelle aussi `node lancer.mjs` puis `node lancer.mjs --avance`) — code de sortie **0**. Sorties exactes : `logs/raw/finale-suite-03.stdout.txt` et `logs/raw/finale-suite-03.stderr.txt` (stderr vide).

- 15/15 tests unitaires réussis; le cas de charge effectue 500 projections sur un itinéraire de 1 000 segments en environ 21 ms dans Node.js 24.16.0 sur cet ordinateur.
- 10 groupes Playwright de la suite de parcours et 8 groupes de la suite avancée réussis dans Chrome/Chromium 158.0.8127.108. Les scénarios avancés couvrent 500 fixes, timestamps périmés et callbacks GPS remplacés, changement de destination pendant une requête lente, visibilités et minuteries, démo en arrière-plan, 4 cycles AR, paysage, perte/restauration WebGL, fin de piste et reconnexion caméra, demande caméra résolue tardivement, fermeture pendant le chargement, modèle GLB réel, absence d’exception JavaScript.
- Les réponses IGN, FOSSGIS et tuiles sont simulées/interceptées; aucun test de charge n’a été envoyé aux services publics.

Deux exécutions intermédiaires ont échoué pendant le réglage de la nouvelle assertion GPS : `finale-suite-01` expirait parce que l’ancien test attendait qu’un fix reçu 60 secondes dans le passé remplace la position récente; le code l’ignore correctement. Le test vérifie maintenant que l’état reste inchangé pour ce fix retardé, puis avance l’horloge simulée pour vérifier l’étiquette « Mesure ancienne ». `finale-suite-02` s’arrêtait par `TypeError` car l’assertion Playwright appelait `assert.equal` alors que le helper du fichier est une fonction booléenne; la syntaxe a été corrigée. La troisième exécution complète passe.

## Matrice navigateurs et compatibilité

`node TD5/tests/lancer.mjs --matrice` — code 0; stdout `logs/raw/finale-matrice-01.stdout.txt`, stderr vide. Versions : Chromium 158.0.8127.108, Firefox 162.0 et WebKit Playwright 27.2. Les trois parcours de recherche/routage simulés passent. Le parcours mesure en headless environ 3 061 ms/20 ressources Chromium, 332 ms/31 ressources Firefox et 178 ms/10 ressources WebKit lors de cette exécution; les octets mesurables par Resource Timing sont 70 939 pour chaque navigateur. Ces mesures localhost, caches et ressources cross-origin ne sont pas directement comparables à un chargement GitHub Pages ou téléphone.

Une exécution de matrice a signalé `carteInitialisee=false` pour WebKit, sans capturer les réponses CDN. Diagnostic ciblé `node TD5/tests/lancer.mjs --matrice --webkit` — code 0; stdout `logs/raw/finale-webkit-reprise-02.stdout.txt`, stderr vide : Leaflet CSS/JS et les deux icônes ont tous répondu HTTP 200, la carte a été initialisée. Le défaut de la première exécution n’a donc pas de cause confirmée; il n’est pas attribué à WebKit. Dans le test ciblé, WebKit Playwright ne fournit pas `mediaDevices/getUserMedia` ni `SpeechRecognition`, et `permissions.query` refuse ces noms. L’application conserve la carte, le formulaire textuel et les fonctions 2D. **WebKit Playwright n’est pas un iPhone ni une validation Safari iOS.**

## Mesures de rendu 3D, ressources et ergonomie

Le test réel `node TD5/tests/lancer.mjs --monument` a chargé le GLB avec Babylon.js 8.32.0 dans Chromium headless; les scénarios avancés l’ont aussi rechargé avec le vrai moteur. Fichier 3D : 1 593 236 octets, SHA-256 `CEE63BDA7EEC9A00E98FE00897C250491416522F8358E6919DFCD5F9FC8591F3`. Le modèle et les deux bibliothèques représentent 2 746 201 octets de transfert mesurables au premier chargement observé. Après optimisation de cache, 50 sélections locales ont pris 43–76 ms (médiane 55 ms) et n’ont effectué qu’une requête GLB. Avant le cache, le scénario de trois rechargements de page avait quatre transferts GLB et 7 526 564 octets visibles; ces protocoles de test diffèrent, donc seule la réduction du nombre de téléchargements par sélection répétée est attribuable au cache, pas une accélération absolue de chargement.

Sur Chromium headless, la cadence mesurée était de 166 callbacks `requestAnimationFrame`/s, soit 664 appels de dessin WebGL/s dans ce banc. Ce nombre n’est pas un FPS mobile. Après GC forcé, le heap JavaScript est passé de 14 167 164 à 15 083 944 octets entre les points « après libération » du test de 50 cycles (+916 780 octets). C’est un signal de surveillance, pas la preuve d’une fuite : JIT, cache et contexte moteur peuvent conserver de la mémoire, et la mémoire GPU n’est pas mesurée.

Le parcours d’ergonomie a mesuré 44 px de haut pour tous les boutons visibles et contrôles de zoom des navigateurs testés, sans bouton sans nom accessible. Les vues mobiles 390 × 844 et bureau 1 365 × 900 ne débordent pas horizontalement dans le test. Ratios calculés avec la formule relative de luminance WCAG depuis les couleurs CSS : texte `#102b33` sur `#eaf3f1` 13,13:1; accent `#006451` sur blanc 7,14:1; texte secondaire `#355a57` sur `#eaf3f1` 6,76:1; message `#594100` sur `#fff3d4` 8,72:1. Cela examine les combinaisons déclarées, pas chaque état de carte ou chaque rendu d’écran.

## Ajouts fonctionnels et limites

SpeechSynthesis est opt-in, désactivable, sans répétition sur un état GPS inchangé; l’annonce parle seulement du trajet calculé, de l’écart, de l’approche et de l’arrivée probable. La logique est testée avec un moteur vocal simulé. La voix réellement entendue, son volume et son comportement écran verrouillé restent à tester sur téléphone.

`monuments.html` est un prototype distinct de la navigation. Son catalogue contient uniquement une Tour Eiffel stylisée CC0, avec zoom/rotation. Aucune reconnaissance visuelle automatique, bibliothèque universelle ou insertion du modèle dans la caméra n’est livrée.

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
- **Preuve historique, déploiement antérieur :** l’index `https://ayoub-regd.github.io/r506-multimedia/` et la page `https://ayoub-regd.github.io/r506-multimedia/TD5/` avaient répondu HTTP 200 lors d’une recette précédente. Ces réponses ne prouvent pas que les fichiers ajoutés dans la présente série étaient servis.
- **Publication antérieure vérifiée :** le commit `098948fc3a4e76e182cb9a32741961cff0daaf34` avait été poussé sur `origin/main`. Après ce push, `monuments.html`, `monuments.js` et `assets/eiffel-tower-light.glb` avaient répondu HTTP 200 depuis GitHub Pages et leurs empreintes SHA-256 correspondaient aux fichiers locaux de ce commit. Le GLB faisait 1 593 236 octets. Cette preuve est historique et ne décrit pas la révision simplifiée actuelle. Les URL vérifiées et empreintes de cette campagne sont dans `docs/COMMANDES.md`.
- Les contrôles HTTP de cette section prouvent uniquement ce qui était servi lors de leur exécution. La vérification du 15 décembre ci-dessous constate que GitHub Pages sert encore l’interface publiée antérieurement.

## Limites et essais encore nécessaires

- Utiliser GitHub Pages en HTTPS sur un Android récent avec Chrome et un iPhone avec Safari : autorisations réelles GPS/caméra/capteurs, sélection de la caméra arrière, orientation portrait/paysage, stabilité du compas et libération de la caméra.
- Parcourir réellement un itinéraire à pied, vérifier le comportement du GPS en rues parallèles ou en perte de signal, puis arrêter et redémarrer les modes.
- Tester la commande vocale avec l’API native d’un appareil. Selon le navigateur, l’audio peut être envoyé à son service distant; l’interface l’indique. Les résultats vocaux dépendent aussi du géocodeur IGN.
- Un GLB stylisé de la Tour Eiffel est inclus dans un prototype distinct; il n’est pas ancré à sa position réelle ni connecté à la caméra de navigation. La flèche AR principale demeure une indication directionnelle sans ancrage dans le monde réel. Voir `docs/SOURCES.md`.
- Le suivi de progression est une estimation GPS. La durée OSRM est estimée; l’itinéraire dépend des données OSM et doit être vérifié sur place. Si OSRM ne rejoint pas précisément le point demandé, l’application signale le segment final non routé.

## Rejouer les tests

Dans PowerShell :

```powershell
Set-Location .\TD5\tests
npm ci
npm test
```

`npm test` exécute d’abord les tests unitaires puis lance le serveur de test et Playwright. Le lanceur ferme son serveur à la fin. Pour les seuls calculs : `node --test navigation.test.mjs` depuis ce même dossier.

## État Git lors de la campagne publiée antérieure

À cette étape, le commit `098948fc3a4e76e182cb9a32741961cff0daaf34` était sur `main` et poussé vers `origin/main`. Cet état est historique. Au 15 décembre, la révision simplifiée est uniquement dans l’arbre de travail local; l’état Git courant est décrit dans la revalidation mobile et aucune publication n’a été faite.

## Campagne ciblée depuis la base `5aa76fcd0212624ed8d0a94772ee5be893858b8a`

Cette campagne ne répète pas la recette générale. La recette Pages interroge la version publiée existante; les corrections testées ensuite sont locales et non publiées. Les requêtes IGN, OSRM, GPS, caméra et capteurs sont interceptées ou simulées dans Playwright; le chargement de la page GitHub Pages et des bibliothèques CDN constitue le volet distant. Aucune charge de test n’a été envoyée aux services IGN/OSRM.

| Contrôle ciblé | Résultat observé |
|---|---|
| Recette sur GitHub Pages | `node TD5/tests/lancer.mjs 'https://ayoub-regd.github.io/r506-multimedia/TD5/'` : code 0, 10 groupes fonctionnels. IGN, OSRM, GPS, permissions, caméra et orientation sont simulés/interceptés; le site publié est réellement chargé. |
| Cache monuments et GLB retardé | Une reproduction sur le site publié a confirmé le défaut : après la recherche sans modèle « Colisée », masquer puis réafficher l’onglet affichait à tort un succès et réactivait une boucle. La correction locale conditionne la reprise à la présence effective d’un modèle ajouté à la scène. `--monument-cible` passe : état sans résultat stable, 0 boucle; deux sélections pendant des téléchargements GLB différés se terminent avec le seul modèle courant et une boucle. Le test existant `--monument` passe également. |
| Fuzz mathématique et données | Graine `0x5eed5eed`, 10 000 entrées déterministes (6 000 valides, 4 000 rejetées), 3 000 géométries dégénérées; 13/13 tests passent. Le fuzz initial a reproduit `NaN` pour deux caps finis proches de `Number.MAX_VALUE`; la normalisation préalable de chaque angle et une assertion de régression corrigent le cas. |
| Mutations ciblées | 10 mutants temporaires couvrant angles, signe Babylon, bornes de coordonnées, axes GeoJSON, rayon terrestre, segments dégénérés, choix de branche et délai GPS. Les 10 sont tués par les tests (mutation score 10/10). Le runner supprime son arbre temporaire; aucun mutant n’est conservé. |
| Réponses malformées et affichage | Tests locaux : schémas IGN incorrects, coordonnées hors limites, OSRM malformé, réponse obsolète, erreurs HTTP/réseau, texte HTML hostile rendu inerte, et diagnostics expurgés des requêtes, adresses et coordonnées; code 0. |
| Transitions GPS/AR/monuments | Bouton précédent et suivant entre pages : watcher GPS arrêté, piste caméra arrêtée, moteur Babylon détruit, aucune boucle persistante; reprise explicite sans GPS ou caméra obsolète. `--transitions-ciblees` : code 0. Les appareils et flux sont simulés. |
| Clavier et captures | Tab/Entrée permet d’atteindre la recherche, le résultat et le prototype; anneau de focus visible (`3px solid`), aucune erreur JavaScript ni débordement horizontal constatés. Quatre captures de référence (application et monument, 1365×900 et 390×844) sont incluses dans l’archive Drive 10. |

Le contrôle de captures a d’abord échoué deux fois avant le chargement de l’application (`page.goto` HTTP 404, code 1) à cause d’un mélange de séparateurs Windows dans le serveur statique temporaire. Après normalisation de sa racine par `path.resolve()`, la même vérification a passé (code 0). Ce défaut appartenait au banc de test, pas à l’application.

État historique à la fin de la campagne ciblée, avant la consolidation de publication : `HEAD` était `5aa76fcd0212624ed8d0a94772ee5be893858b8a` et les correctifs étaient locaux. La validation de la présente livraison et les résultats GitHub Pages sont conservés dans le journal d’exécution et l’archive de livraison.

## Recette consolidée et vérification du détecteur

Commande consolidée exécutée une seule fois : `npm.cmd --prefix TD5/tests test`. Résultat : **16/16 tests unitaires/fuzz**, toutes les mutations individuelles donnent un échec d’assertion, les parcours Playwright standard/avancé terminent, Babylon.js 8.32.0 charge le GLB, et les parcours 3D ciblé et transitions passent. La recette complète a stderr vide et code 0; stdout intégral dans `logs/raw/final-consolidee.stdout.txt`.

Le stdout de cette exécution indique à tort `MUTATION_SCORE=0/10` malgré les dix lignes `détectée=OUI`. La cause est une coquille d’identifiant dans l’agrégat du score, pas un échec de détection. Correction du champ et ajout d’une assertion qui fait échouer le runner si le score n’est pas 10/10. Vérification ciblée du runner corrigé : probes assertion/TypeError/erreur de démarrage correctement classés, 10/10 mutants détectés, code 0. La recette complète n’a pas été relancée; cette séparation entre un seul lancement consolidé et la confirmation du correctif est consignée dans `docs/COMMANDES.md`.

L’application et les réponses IGN/OSRM/GPS/appareils de la recette sont simulées, sauf téléchargement réel des bibliothèques Babylon depuis jsDelivr et du GLB depuis le serveur local. Les mesures de rendu Chromium headless ne constituent pas une mesure de smartphone ni de mémoire GPU.

## Validation ciblée de la caméra — 12 décembre 2026

L’audit indépendant du commit `ea32744a1b79e45b4fb83de25266623586345eb7` a reproduit deux défauts dans `ar.js` avec Node.js `v24.16.0` : le fallback Babylon 2D supprimait le listener de visibilité nécessaire à l’arrêt caméra; la résolution tardive de `video.play()` pouvait vider les références du flux plus récent.

Correction limitée au cycle de vie des ressources : listener de visibilité retiré lors de la fermeture de session caméra plutôt que lors de la libération du moteur; détachement/référence du flux conditionnés par l’identité du flux possédé; callback `ended` vérifié contre le flux courant. Les deux cas ont des tests permanents dans `tests/camera.test.mjs`.

- Régressions isolées : **2/2**, code 0.
- Script indépendant original, inchangé : **`DEFECTS=0`, `EXIT_CODE=0`**, stderr vide.
- Unique recette consolidée après correction : **18/18 tests**, mutations **10/10**, suites navigateur/monument/transitions terminées, aucun `pageerror`, stderr vide, code 0.

Les sorties avant/après, commandes, stderr et codes sont sous `logs/raw/camera-*`; la preuve expurgée est dans `docs/preuves/TD5-20261212-CAMERA-REGRESSION.txt` et le script indépendant dans l’archive Drive 13. Les pistes sont simulées : arrêt réel d’une caméra physique et comportement d’onglet en arrière-plan restent à vérifier sur appareil.

## Bilan des 23 tâches du complément Drive — 13 décembre 2026

Statuts employés : `REUSSI`, `REUSSI AVEC RÉSERVE`, `BLOQUE`, `NON APPLICABLE`, `NON EXECUTE`. Les tâches sont évaluées à partir des sorties observées, pas de l’intention du test. Les traces exactes (stdout, stderr et code) sont référencées dans `docs/COMMANDES.md` et gardées sous `logs/raw/` local.

| Tâche | Statut | Résultat et preuve |
|---|---|---|
| T01 — État Git initial, stashes, périmètre, absence de publication | REUSSI | `main`, `HEAD=origin/main=2f941b82cddb6c93522bdffc19e9ff8ea1057f1e`; deux stashes préexistants conservés. Le diff porte uniquement sur TD5; aucun commit/push. État final exact dans `logs/raw/archive14-final-audit.*`. |
| T02 — Lire consignes locales, annexe F et checklist 23 tâches | REUSSI | Instructions TD5 et documents Drive de référence lus; T01–T23 consignées ici et dans le journal. |
| T03 — Respect des permissions et absence d’opération destructive | REUSSI | Modifications limitées à TD5; aucun stash appliqué/supprimé, aucun fichier TD1–TD4 modifié, aucun commit/push. |
| T04 — Point de reprise et journal | REUSSI | Chronologie, erreurs, corrections et commandes ajoutées à `docs/JOURNAL.md`; sorties brutes locales ignorées par Git. |
| T05 — Analyse contradictoire des changements | REUSSI | Défaut géométrie/instructions reproduit puis corrigé; assertions obsolètes et courses de délai distinguées des défauts de l’application; réserve Paris non attribuée documentée dans `docs/AUDIT.md`. |
| T06 — Carte MapLibre réelle Nice/Paris, quatre vues et repli | REUSSI AVEC RÉSERVE | Le plan et la vue inclinée 3D sont utilisables; le tracé et les repères persistent dans les quatre vues et après zoom. Nice bureau : 24 tuiles IGN HTTP 200; Nice mobile : huit. Réserve observée : chargement satellite/hybride incomplet sur mobile et tuile blanche à Paris malgré des réponses HTTP 200; la cause n’est pas établie. Leaflet reste le repli 2D. Captures et détails dans `docs/preuves/TD5-20261213-CARTOGRAPHIE-IMAGES.txt`. |
| T07 — Versions, licences et audit dépendances | REUSSI | MapLibre 6.22.0, Leaflet 1.9.4 et Playwright épinglés; modèle CC0 et attribution documentés. `npm audit --audit-level=moderate` antérieur : zéro vulnérabilité connue au seuil demandé; dépendances inchangées depuis, pas de répétition inutile. |
| T08 — Entrées non fiables et injection | REUSSI | Recherche HTML hostile affichée comme texte, aucun élément/script créé; coordonnées invalides et paramètres d’URL rejetés. Parcours Playwright final code 0. |
| T09 — HTTPS, secrets et chemins privés | REUSSI | Services appelés via HTTPS; scan de motifs secrets, courriels et chemins privés : aucune correspondance. Scan borné aux fichiers texte du paquet, hors logs bruts et dépendances; il ne constitue pas un audit cryptographique. |
| T10 — Vie privée et attributions | REUSSI | Diagnostics anonymisés des termes, coordonnées et URL; captures cartographiques avec attributions IGN/OSM visibles; limites et provenance notées dans les preuves. |
| T11 — Réseau/API et défaillances sans charge publique | REUSSI | Réponses IGN/OSRM retardées, HTTP, JSON, hors ligne et annulation simulées. Requêtes publiques P0 à faible volume seulement; aucune charge automatisée envoyée aux services. |
| T12 — Planification manuelle et GPS imprécis | REUSSI | Départ manuel sans GPS, étape et destination; fix simulé à 190 m affiché sans bloquer la planification. |
| T13 — Itinéraire piéton et géométrie | REUSSI | Réponses réelles routed-foot de référence à Nice : ancien trajet `Ok`, 1 162,8 m, 932,1 s, 60 sommets et huit étapes `walking`; vérification complémentaire à trois jalons `Ok`, 1 700,8 m, 1 366,4 s, 115 sommets et 23 étapes `walking`. Le navigateur a affiché la géométrie de la seconde réponse après l’ajout d’une étape. Tests rejettent géométrie inversée, route motorisée et points disjoints; la fixture locale de simulation reste clairement étiquetée. Traces et captures dans `docs/COMMANDES.md` et `docs/preuves/TD5-20261213-CARTOGRAPHIE-IMAGES.txt`. |
| T14 — Simulation simple et restauration du trajet | REUSSI | La simulation est disponible : elle suit la géométrie OSRM déjà calculée, propose vitesse/pause/reprise et n’envoie pas de requête de routage. Sans trajet, elle charge à la demande une fixture locale clairement désignée comme exemple. À la sortie, le plan et, sans itinéraire préexistant, son centre/zoom sont restaurés; le GPS ne redémarre pas seul. Le cas de destination importée Tour Eiffel est couvert par `node .\TD5\tests\lancer.mjs --stabilisation`; aucune position GPS réelle n’est simulée par la fonction de planification. |
| T15 — Quatre vues, navigation et absence de requêtes en doublon | REUSSI AVEC RÉSERVE | Route et étapes conservées au zoom et dans les quatre styles durant les parcours de test; bascule de vue sans nouvel appel de routage. La recette simulée le vérifie dans quatre vues. Une preuve ciblée supplémentaire utilise une réponse routed-foot réelle à trois jalons : l’étape ajoutée déclenche le recalcul, la géométrie complète tient d’abord dans le cadre et reste chargée après zoom. Satellite/hybride gardent leurs réserves de chargement notées sous T06. |
| T16 — Prototype monument et transfert vers navigation | REUSSI | Carte du repère Tour Eiffel, lien vers destination validé, modèle Babylon.js interactif sous licence CC0, contrôles et layout mobile vérifiés. Modèle illustratif unique, sans ancrage géographique ou AR. |
| T17 — GPS et navigation | REUSSI | 500 fixes, timestamps périmés, croisements, dérive, sauts, retour sur ses pas, arrêt/redémarrage et changements de destination couverts par tests. |
| T18 — Caméra et AR | REUSSI | Courses d’ouverture/fermeture, flux tardif, perte WebGL, arrière-plan et ressources testés avec navigateurs et pistes simulés; la recette finale passe. Caméra physique non testée. |
| T19 — Mesures approfondies de performance et de charge | NON APPLICABLE | Les mesures de GLB, draw calls et cycles de charge dépassent le périmètre réduit. Les anciennes mesures headless restent archivées comme contexte, sans prétendre représenter un téléphone. La libération essentielle caméra/AR est vérifiée séparément en T18 et dans la recette ciblée. |
| T20 — Ergonomie mobile/bureau et accessibilité | REUSSI | Recette Playwright ciblée en 320×568, 390×844 et 844×390 : largeur du document égale au viewport, aucun contrôle actif sous 44 px, guide replié, recherche visible en portrait, carte visible sur 160 px en paysage court; zéro erreur JavaScript. Captures relues dans `docs/preuves/TD5-RESPONSIVE-*-20261213195553.png`. Une première assertion appliquait à tort l’exigence de recherche visible en paysage, alors que la carte est prioritaire dans cette disposition; le test a été corrigé pour distinguer portrait et paysage, puis relancé avec succès. Émulation Chromium, pas un téléphone physique. Les captures Nice/Paris et monument restent incluses; la capture Paris satellite garde une tuile non chargée, réserve du T06. |
| T21 — Relecture finale, secrets et diff | REUSSI | HEAD `2f941b82cddb6c93522bdffc19e9ff8ea1057f1e`; 22 suivis modifiés, 67 non suivis, 0 indexés; toutes les modifications sont sous TD5, aucune à la racine ni dans TD1–TD4; `git diff --check` passe. Le scan d’archive contrôle 51 fichiers texte; son résultat est consigné sous T23 et dans `docs/COMMANDES.md`. Aucun commit ni push. |
| T22 — Recette finale adaptée au périmètre réduit | REUSSI | `npm.cmd --prefix TD5/tests run test:finalisation` : 19/19 tests Node et parcours Chromium essentiels, transitions AR/GPS, MapLibre multi-étapes/zoom/quatre vues, monument mobile/bureau; stderr vide, code 0. Une vérification ciblée après la recette utilise une route publique réelle, confirme le recalcul de l’étape et sa visibilité au zoom; zéro erreur JavaScript. Les campagnes avancées non pertinentes n’ont pas été répétées. Détails et logs dans la section courante et `docs/COMMANDES.md`. |
| T23 — Archive 14, exclusions, extraction et Drive | REUSSI | Archive reconstruite après ajout de la recette responsive : 109 fichiers TD5, 110 entrées ZIP avec manifeste, 109/109 empreintes vérifiées après extraction, 0 entrée interdite, 51 fichiers texte scannés, 0 correspondance sensible, `EXTRACTION_HASH_CHECK=PASS`. `logs/raw`, dépendances, archives imbriquées et temporaires sont exclus. Le ZIP final a été placé dans le même fichier Drive et relu; le SHA-256 Drive correspond au fichier local. Le SHA final est communiqué hors de l’archive pour éviter l’auto-référence. |

### Conclusion de la grille

Le socle est présentable et vérifié dans la recette ciblée. La route continue départ → étape → destination reste affichée au zoom; les vues satellites/hybrides gardent une réserve de chargement, tandis que le plan et la vue 3D ont été observés fonctionnels. T19 est hors périmètre. Les essais GPS, boussole, caméra arrière et audio physiques restent à faire sur smartphone et ne sont pas déclarés réussis par émulation.

### Recette visuelle essentielle — 13 décembre 2026

Parcours effectué dans Chromium avec Playwright, clics et saisies dans l’interface, captures ensuite relues visuellement. Les capteurs et le média sont simulés; ce contrôle n’est pas un essai sur téléphone physique.

| Vérification | Résultat observé | Preuve / limite |
|---|---|---|
| Chargement et carte | `index.html` s’ouvre. La carte Leaflet et ses contrôles sont utilisables. Dans ce contexte Chromium, WebGL2/MapLibre est indisponible et le repli en plan Leaflet est affiché. | Le premier accès à `/` a répondu 404 à cause du serveur statique temporaire qui ne définissait pas de page d’index; l’accès explicite à `/index.html` a fonctionné. Cette réponse ne provient pas de l’application publiée. |
| GPS, précision, arrêt/redémarrage | Fix simulé Nice, précision 12 m; l’interface affiche GPS actif puis GPS arrêté. Une recette ciblée clique aussi sur « Recentrer » et « Utiliser le GPS comme départ » après un fix simulé, vérifie le nouveau centre et le recalcul unique. | `TD5-20261213-GPS-SIMULE-START-STOP.png`; `node .\TD5\tests\lancer.mjs --essentiel`, code `0`. Ne mesure pas un vrai capteur GPS. |
| Recherche IGN et choix | Saisie `Jardin Albert 1er, 2-16 Av. de Verdun, 06000 Nice`; réponses HTTP 200. Le résultat effectivement proposé est `16 Avenue de Verdun 06000 Nice · Nice`, sélectionnable et visible sur la carte; aucun itinéraire n’est demandé avant calcul. | `TD5-20261213-GEOCODAGE-LISTE.png`, `TD5-20261213-GEOCODAGE-DESTINATION-SELECTION.png`. Le libellé est l’adresse retournée par IGN, pas le nom du jardin. |
| Itinéraire piéton réel | Départ `UNPI 06 Nice, 21 Rue Alberti, 06000 Nice`, destination ci-dessus. Une requête routed-foot répond HTTP 200, `code=Ok`; 772 m, 624 s, 34 sommets et 8 indications. Le tracé est visible dans Leaflet; résumé affiché `772 m · Durée estimée 10 min`. | `TD5-20261213-TEST-PIETON-UNPI-JARDIN.png`. Une seule requête de routage dans ce scénario; aucun calcul à chaque fix GPS. |
| Caméra et flèche AR | Caméra factice ouverte et fermée; à la fermeture, `srcObject` est vidé et la piste est arrêtée. Un test distinct injecte GPS et événements d’orientation synthétiques; cap simulé 0° puis 270°, flèche 3D visible et angle relatif actualisé. | `TD5-20261213-AR-CAMERA-FICTIVE-MOBILE.png`, `TD5-20261213-AR-FLECHE-CAP-SIMULE.png`. La piste vidéo est un motif de test; l’événement d’orientation est simulé. |
| Diagnostic et paysage | Copie des journaux confirmée (`Logs copiés.`); contrôle effectué que les coordonnées du test et les adresses saisies n’apparaissent pas dans la copie. En 844 × 390, dialogue AR dans la fenêtre et bouton Fermer accessible; fermeture libère encore la piste. | `TD5-20261213-DIAGNOSTIC-COPIE-LOCALE.png`, `TD5-20261213-AR-PAYSAGE-FICTIF.png`. Émulation de viewport, pas un iPhone. |

Les parcours réussis ci-dessus ont remonté zéro `pageerror`. `npm.cmd --prefix TD5/tests run test:voix` a simulé la transcription `Tour Eiffel`, les deux résultats IGN, le choix manuel, l’arrêt/redémarrage et l’ignorance d’un callback obsolète; code 0 et captures relues (`docs/preuves/TD5-VOIX-RECHERCHE-SIMULEE-RESULTATS-20261213192604.png`, `...CHOIX-20261213192604.png`). Le microphone et les autorisations réels restent à contrôler physiquement, ainsi que le GPS et la boussole matériels, le flux arrière réel et les annonces audio. Les tentatives d’instrumentation corrigées sont décrites dans `docs/JOURNAL.md`; elles ne sont pas comptées comme défauts applicatifs. La flèche reste une direction à vol d’oiseau vers la cible; elle ne représente pas un guidage routier ancré dans la scène.

Les annonces de navigation ont été vérifiées séparément avec `SpeechSynthesis` simulé : le bouton active/désactive son état accessible, le calcul affiche un itinéraire piéton et déclenche une annonce française unique, puis la désactivation annule la lecture. `node TD5/tests/recette-annonces-visuelle.mjs` passe, code 0; capture relue : `docs/preuves/TD5-ANNONCES-SIMULEES-20261213193305.png`. La sortie audio réelle reste à vérifier sur un appareil.

Le test unitaire ciblé `node --test TD5/tests/annonces.test.mjs` passe aussi, 3/3 : muet par défaut, pas de répétition sur 500 états GPS, erreur tardive isolée, annulation à la désactivation et repli sans API.

## Revalidation après retour sur l’ergonomie mobile — 15 décembre 2026

Le travail local simplifie l’écran d’accueil et donne la priorité à la recherche, à la carte et aux actions GPS. Sur écrans tactiles et connexions limitées, le plan Leaflet est sélectionné par défaut. Les points et consignes sont repliés jusqu’à ce qu’un trajet existe. Boussole et AR affichent « En préparation » et sont désactivées; la recette confirme qu’elles ne démarrent pas les capteurs, la caméra ou Babylon.js.

| Vérification | Résultat observé | Limite |
|---|---|---|
| `npm.cmd --prefix TD5/tests run test:essentiel` | Code `0`, stderr vide, 19/19 tests Node et parcours Chromium essentiels. Recherche et route simulées; interactions GPS, arrêt/redémarrage, options et simulation vérifiées. | IGN/routage interceptés; ni réseau public ni GPS réel. Logs `logs/raw/mobile-ux-20261215-essentiel.*`. |
| `node .\TD5\tests\responsive-visuel.mjs` | Code `0`, stderr vide. 320×568 : carte 216 px visibles; 390×844 : 321 px; 844×390 : 128 px. Dans les trois cas, largeur document=viewport, Leaflet actif, boutons principaux visibles, panneaux vides masqués, aucune cible sous 44 px. | Chromium émulé et tuiles SVG fictives; ne prouve pas l’affichage des fonds sur mobile. Captures finales `docs/preuves/TD5-RESPONSIVE-*-20261214230619.png`. |
| `node .\TD5\tests\lancer.mjs --stabilisation` | Code `0`, stderr vide. Test ciblé de conservation MapLibre : route à trois points visible au zoom dans les quatre vues; basculer de vue ne relance pas le routage. | Test navigateur simulé; ne signifie pas que MapLibre est le défaut tactile. |
| `git diff --check` | Code `0`, aucune erreur de whitespace. | Contrôle du diff local uniquement. |

La première tentative responsive avait un sélecteur de test erroné; corrigé puis relancé. L’inspection a également révélé l’invisibilité des actions en paysage très bas et le texte Destination tronqué sur écran étroit; CSS corrigé et recette relancée avec succès. Les logs bruts contiennent les sorties exactes, stderr et codes de sortie. L’application n’a pas été publiée : GitHub Pages sert toujours la révision précédemment publiée. Aucun smartphone physique n’est disponible pour confirmer les permissions, le GPS et les performances réels.

### Contrôle de la version publique

Playwright a ouvert `https://ayoub-regd.github.io/r506-multimedia/TD5/` : page HTTP 200, `navigator.css` HTTP 200, police calculée `system-ui, sans-serif`, zéro erreur console et six avertissements. Au viewport 390×844, l’ancienne page a une hauteur de document de 2 501 px; recherche à y=352 px, carte à y=835 px, action GPS à y=1 420 px et calcul à y=1 612 px. Le moteur observé est MapLibre; la page charge ses ressources et le style OpenFreeMap. L’ancien contenu comprend toujours l’aide longue et les commandes AR/boussole actives. Cela reproduit le défaut d’ergonomie publié. La feuille CSS ne manque pas à cette URL.

À viewport égal dans la version locale : recherche y=58 px, carte y=113 px, 321 px de carte visibles, moteur Leaflet et actions principales visibles. Les mesures locales proviennent de `node .\TD5\tests\responsive-visuel.mjs` avec tuiles de test; elles ne valident pas le téléchargement réel des tuiles sur un téléphone. La recette publique est une inspection de navigateur via Playwright MCP; le connecteur ne fournit pas de stdout, stderr ni code de processus. Les actions locales restent non publiées car le commit/push est soumis à autorisation explicite.

## Incident de feuille CSS publiée — 14 décembre 2026

La capture mobile a révélé une page non stylée : GitHub Pages renvoyait `style.css` vide (HTTP 200, 0 octet), alors que le commit et Raw GitHub contenaient 7 220 octets. Le CSS a été renommé `navigator.css`. Après publication du commit `3c5f6a39e93e366d008f7e2afca6910df0366a17`, Pages sert le nouveau fichier en HTTP 200 avec 7 220 octets et un SHA-256 identique au fichier local. Chromium à 390×844 applique 80 règles CSS, utilise system-ui, ne présente pas de débordement horizontal et affiche la carte MapLibre; aucune erreur JavaScript n’est observée. Le build Pages s’est terminé avec succès (run 49352586656). Six avertissements du style MapLibre ne bloquent pas le rendu.

## Simplification ergonomique mobile — 14 décembre 2026

L’écran principal place la recherche et la carte en premier; l’aide, les points et les consignes restent repliés. En émulation 390×844, la recherche commence à y=178 et la carte à y=240, avec 439 px de carte visibles. Avant cette modification, la mesure était `searchTop=353`, `mapTop=792`, `visibleMapHeight=52`; la carte était presque entièrement repoussée sous le premier écran. La liste des étapes reste consultable après ouverture explicite.

La boussole et l’AR portent le statut « en préparation » et leurs boutons sont désactivés. Le parcours de transition vérifie qu’ils ne sollicitent ni `getUserMedia`, ni permission d’orientation, ni ressource Babylon.js. Les fichiers sources et les tests mathématiques de cap/caméra sont conservés. Le GPS, la recherche, la carte, le routage piéton, la simulation et les options vocales restent distincts de cette désactivation.

| Commande exacte | Entrées et stdout observés | stderr / code |
|---|---|---|
| `npm.cmd --prefix TD5/tests run test:essentiel` | Entrée : viewport simulé 390×844; géolocalisation Chromium, IGN, OSRM/FOSSGIS et tuiles interceptés avec données fictives; clics Aide, Rechercher, résultats, calcul, GPS, recentrage, départ GPS, simulation, arrêt et transitions de page. stdout : `tests 19`, `pass 19`, `fail 0`; la recette Chromium confirme tracé `900 m · Durée estimée 12 min`, une requête de routage, arrêt/redémarrage GPS, détails repliés et absence de démarrage AR/capteur. Sortie complète : `logs/raw/ux-ergonomie-20261214-02.stdout.txt`. | stderr vide; code `0`. Fichier brut exclu de Git : `logs/raw/ux-ergonomie-20261214-02.stderr.txt`; code dans `.exit.txt`. |
| `node .\TD5\tests\responsive-visuel.mjs` | Trois viewports avec tuiles SVG fictives. stdout : `320x568: viewport=320x568, documentWidth=320, guideOpen=false, guideHeight=58, searchTop=178, mapTop=240, map=306x295, visibleMapHeight=295, smallTargets=[]`; `390x844: viewport=390x844, documentWidth=390, guideOpen=false, guideHeight=58, searchTop=178, mapTop=240, map=376x439, visibleMapHeight=439, smallTargets=[]`; `844x390: viewport=844x390, documentWidth=844, guideOpen=false, guideHeight=58, searchTop=139, mapTop=201, map=810x272, visibleMapHeight=189, smallTargets=[]`. Captures générées sous `docs/preuves/TD5-RESPONSIVE-*-20261214223127.png`. | stderr vide; code `0`. Émulation Chromium; aucun téléphone physique testé. |
| Première exécution de `npm.cmd --prefix TD5/tests run test:essentiel` | stdout : 19/19 tests Node et le parcours essentiel passés. Le scénario de transition attendait que `#annonces-vocales` soit visible alors qu’il se trouve à juste titre dans « Options », replié. | stderr : `locator.waitFor: Timeout 30000ms exceeded` puis `waiting for locator('#annonces-vocales') to be visible`; code `1`. Défaut du test, pas de l’application. Après correction en attente d’état `attached`, scénario ciblé et suite complète réussis. |
| `node .\TD5\tests\lancer.mjs --transitions-ciblees` après correction | stdout : `[TEST] Navigateur chromium 158.0.8127.108.` puis `[TEST] Suivi GPS simulé arrêté lors des navigations et après arrêt manuel; AR/boussole désactivés sans appel caméra, permission capteur ni chargement Babylon.js.` | stderr vide; code `0`. |

Cette validation ne prouve pas le fonctionnement d’un GPS ou d’une caméra physique. AR et boussole ne sont actuellement pas offertes aux utilisateurs. Aucun commit ni push n’a été effectué; GitHub Pages continue donc d’afficher la version publiée précédente.

## Actualisation des 23 tâches après réduction du périmètre — 15 décembre 2026

Le tableau du 13 décembre reste conservé comme photographie historique. Cette mise à jour remplace les statuts des tâches affectées par la simplification et les mesures mobiles récentes; les autres statuts ne sont pas revalidés ici.

| Tâche actualisée | Statut actuel | Résultat et preuve actuelle |
|---|---|---|
| T06 — Cartographie et fonds | REUSSI AVEC RÉSERVE | Leaflet en plan est le choix tactile. La route et les points restent visibles dans les quatre vues MapLibre du scénario `--stabilisation`; satellite/hybride restent expérimentaux en raison des tuiles incomplètes déjà observées. |
| T09 — Secrets et chemins personnels | REUSSI AVEC RÉSERVE | Scan de FINAL11 : 53 fichiers texte. Aucun motif de secret, chemin utilisateur Windows ou adresse courriel n’a été détecté. Le contrôle utilise une liste de motifs. Il ne constitue pas une preuve cryptographique ni une détection exhaustive de toute donnée sensible. |
| T14 — Simulation | REUSSI AVEC RÉSERVE | La simulation simple reste dans « Options » et est vérifiée dans `test:essentiel`; elle ne fait pas partie du parcours de navigation principal. Les commandes et l’exemple fictif sont identifiés. La simulation avancée n’est pas un critère bloquant du périmètre réduit. |
| T16 — Monument 3D | REUSSI AVEC RÉSERVE | Le prototype isolé ne présente que la Tour Eiffel, testé antérieurement; il n’est pas ancré dans le monde réel ni intégré à l’AR de navigation. La recherche d’un catalogue mondial n’est pas incluse dans cette livraison. |
| T18 — Caméra et AR | REUSSI AVEC RÉSERVE | Le commit publié `f0c1c62c5bcbaef724c527c0de8fad67514a018e` expose les boutons après clic. Le S25 a confirmé caméra arrière, rendu Babylon.js, libération à la fermeture et réception d’un événement d’orientation sur la copie locale correspondante. Chromium public confirme les contrôles activés. La rotation physique contrôlée et la précision de la flèche restent à vérifier. |
| T19 — Performance avancée | NON APPLICABLE | Les mesures de charge, mémoire et fluidité physique ne sont pas requises par le périmètre réduit; les anciennes mesures headless ne sont pas présentées comme des mesures de téléphone. |
| T20 — Ergonomie mobile et accessibilité | REUSSI AVEC RÉSERVE | Les formats 320×568, 390×844 et 844×390 passent en Chromium; la recette du site public en viewport mobile vérifie recherche, carte Leaflet, actions GPS et simulation. Le S25 a été utilisé pour GPS, caméra et orientation, mais la présentation du build fraîchement publié reste à contrôler physiquement. |
| T21 — Périmètre Git et relecture | REUSSI | Commit `f0c1c62c5bcbaef724c527c0de8fad67514a018e` : 14 fichiers TD5 seulement; aucun fichier racine ni TD1–TD4. Les logs bruts, `.codex-attachments/` et les captures responsive non indexées n’ont pas été inclus. Le scan des ajouts n’a trouvé ni chemin utilisateur ni secret à motif connu; `git diff --check` code 0. |
| T22 — Recette finale réduite | REUSSI AVEC RÉSERVE | `test:essentiel` : 19/19 tests Node et parcours local Chromium, code 0. `node .\TD5\tests\lancer.mjs 'https://ayoub-regd.github.io/r506-multimedia/TD5/' --essentiel` : code 0, parcours mobile public réussi. Les API, positions et résultats de route sont simulés; la caméra et l’orientation physique ne sont pas couvertes par Playwright. |
| T23 — Archive et contrôle de confidentialité | REUSSI | Archive 16 FINAL11 dans le Drive privé. Elle contient 119 fichiers source, 119 empreintes vérifiées après extraction et 120 entrées ZIP. Aucune entrée interdite ni aucun écart de hash n’a été détecté. Le scan en lecture seule a examiné 53 fichiers texte. Aucun motif de secret, chemin utilisateur ou adresse courriel n’a été détecté. Taille de l’archive : 19 631 565 octets. SHA-256 : `d0b838df38fd3a7f2cb487adff1368a7de1fce5cff0ad4945190eb0c6e3ef1d5`. Le même reçu figure dans l’index Drive, hors ZIP. |

T18 est actuellement expérimental avec une réserve sur la calibration physique; T19 reste non applicable au périmètre réduit. Le responsive est testé en émulation et partiellement sur S25, sans valider tous les navigateurs ni toutes les dimensions réelles.

## Complément ergonomie mobile — 15 décembre 2026

Ce complément est postérieur au tableau ci-dessus et décrit les derniers changements locaux. Sur Leaflet, le menu des vues non disponibles est désormais masqué et expliqué dans « Options ». La simulation affiche un bandeau sous la carte avec une action directe de sortie. Le champ de recherche reprend son état normal en quittant ce mode. La page monument précise que sa recherche porte sur un catalogue local contenant uniquement un modèle stylisé de la Tour Eiffel et que son repère emploie des coordonnées fixes, sans géocodage IGN.

| Vérification | Résultat observé | Limite |
|---|---|---|
| `npm.cmd --prefix TD5/tests run test:essentiel` | Code `0`, 19/19 tests unitaires et scénarios Chromium essentiels réussis. | Réponses IGN/OSRM, GPS et certaines tuiles simulés. |
| `node .\TD5\tests\lancer.mjs --avance` | Code `0`; clics Playwright vérifient recherche/routage, GPS répété, changement de destination, sortie de simulation, états AR/boussole désactivés sans appel caméra, permission d’orientation ou chargement Babylon, et modèle 3D local. | Pas de caméra, orientation ou GPS physique. |
| `node .\TD5\tests\responsive-visuel.mjs` | Code `0` à 320×568, 390×844 et 844×390; aucune largeur horizontale excédentaire, actions visibles, zones tactiles vérifiées d’au moins 44 px. | Chromium émulé et tuiles SVG vides. Les captures finales portent le suffixe `20261215123314`. |
| `node .\TD5\tests\lancer.mjs --stabilisation` | Code `0`; tracé multi-points vérifié dans les quatre vues MapLibre, au zoom et pendant une simulation. | Recette navigateur; ne vaut pas validation de disponibilité des fonds IGN sur téléphone. |

Les erreurs intermédiaires étaient dans les tests ou leur disposition. Un sélecteur Playwright correspondait à deux paragraphes, un autre test lisait l’état Leaflet avant son initialisation, le test essentiel attendait les anciens choix désactivés, et le premier essai responsive a révélé que le message sous la carte repoussait les actions hors écran en paysage. Ces causes sont documentées avec leurs sorties dans `docs/COMMANDES.md`; les assertions ont été corrigées et les commandes correspondantes ont ensuite réussi.

**État restant à cette étape.** Les vues satellite/hybride/inclinée gardent leur statut expérimental sous MapLibre et le catalogue mondial de monuments n’est pas livré. À cette étape de revalidation, les contrôles AR/boussole étaient encore désactivés et aucun smartphone réel n’avait été testé. Les essais physiques ultérieurs et leur portée sont décrits dans la section « Vérification finale sur Galaxy S25 » ci-dessous. Les logs bruts restent ignorés par Git.

**Publication.** Aucun commit ni push n’a été réalisé pour ce complément. Le contenu GitHub Pages n’inclut pas les changements locaux présentés ici. HEAD et `origin/main` restent sur `a7fdd4586677773603a7c715daf6b9c4dfac35ad`, commit de documentation dont le parent applicatif est `634b1f946b88011131f66a8a91f003224c35dac1`. Aucune nouvelle archive Drive n’a été construite.

## Vérification finale sur Galaxy S25 — 15 décembre 2026

### Résultats effectivement observés

| Contrôle | Résultat | Portée |
|---|---|---|
| Site public dans Chrome Android | Carte, recherche, bouton GPS et trajet existant visibles. Le GPS a été arrêté puis redémarré. L’interface a affiché des précisions de 3 à 19 m. | Essai physique réel. Le trajet de 3,4 km et 46 min préexistait à la recherche. Aucun nouveau calcul OSRM n’est revendiqué. |
| Recherche | « Place massena » a proposé plusieurs résultats, dont Nice et Antibes. Le choix de Nice a laissé la géométrie visible. | Essai physique réel sur la version publique. |
| Caméra et Babylon.js | Dans la copie locale, le clic a demandé la caméra arrière. Après autorisation, « Caméra active · Flèche 3D active » s’est affiché. À la fermeture, l’indicateur Android de caméra a disparu. | Essai physique réel. Le sens de la flèche pendant une rotation complète n’est pas validé. |
| Orientation | Après activation, un événement capteur a été reçu et l’état est devenu actif. Le bouton a ensuite arrêté l’écoute. | Essai physique limité. Aucune mesure angulaire en rotation contrôlée n’est revendiquée. |
| Autorisation GPS locale | L’utilisateur a confirmé l’autorisation. Aucun fix de la copie locale n’a été observé. La tentative de relancer le serveur temporaire a été bloquée par la politique d’exécution avant lancement. | Essai incomplet. Le GPS physique du site public a été testé séparément. |

La page publique reste sur le commit applicatif `634b1f946b88011131f66a8a91f003224c35dac1`, qui désactive AR et boussole dans son interface. Les contrôles opérationnels testés sur la copie locale ne sont donc pas encore publiés. Aucun commit ni push n’a été effectué.

### Recette automatisée actuelle

Commande `npm.cmd --prefix TD5/tests run test:essentiel`. Entrées de test simulées dans Node et Chromium 159.0.8154.59. stdout confirme 19 tests réussis, 0 échec, recherche et routage simulés, géolocalisation navigateur, arrêt/redémarrage et boussole activée puis arrêtée. stderr vide. Code de sortie `0`. Reçus bruts exclus de Git sous `logs\raw\s25-final-essential-20261215.stdout.txt`, `logs\raw\s25-final-essential-20261215.stderr.txt` et `logs\raw\s25-final-essential-20261215.exit.txt`.

Restent à vérifier physiquement la variation de l’angle en tournant le S25, la direction relative avec une cible définie dans la copie locale, le déclenchement d’un nouveau calcul OSRM, ainsi que l’entrée microphone et les annonces audio réelles.

## Publication et recette finale — 15 décembre 2026

Cette section est le statut courant. Les paragraphes antérieurs décrivant une interface AR désactivée ou une publication en attente sont l’historique de la révision précédente et sont remplacés par les résultats ci-dessous.

**Publication.** `git push origin main` a terminé avec le code `0`; stdout : `a7fdd45..f0c1c62 main -> main`; stderr vide. Commit publié : `f0c1c62c5bcbaef724c527c0de8fad67514a018e`, limité à 14 fichiers sous `TD5/`. La page https://ayoub-regd.github.io/r506-multimedia/TD5/ répond HTTP 200 et affiche les boutons « Ouvrir la caméra et la flèche 3D » et « Activer la boussole » dans « Options ».

**Empreintes servies.** Douze ressources ont répondu HTTP 200 et leurs octets correspondent exactement aux fichiers locaux : `index.html`, `navigator.css`, `app.js`, `ar.js`, `navigation.mjs`, `carte.mjs`, `demo-route.mjs`, `annonces.mjs`, `monuments.html`, `monuments.js`, `assets/eiffel-tower-light.glb` et `assets/eiffel-tower-LICENSE.txt`. `MISMATCHES=0`, code `0`. Les SHA-256 détaillés sont consignés dans `docs/COMMANDES.md`.

**Recette sur le site publié.** Commande : `node .\TD5\tests\lancer.mjs 'https://ayoub-regd.github.io/r506-multimedia/TD5/' --essentiel`. Entrées IGN, routage, GPS et tuiles simulées par le banc de test; navigateur Chromium `159.0.8154.59`. stdout : interface mobile avec Leaflet, recherche et choix de résultat, route piétonne affichée avec distance/durée, GPS arrêt/redémarré et simulation terminée; stderr vide; code `0`. Les requêtes IGN/routed-foot sont interceptées.

**Clics dans le navigateur publié.** En émulation d’écran 390×844, « Options » a été ouvert et les deux boutons caméra/boussole étaient activés. La boussole a été cliquée puis arrêtée; l’état final affiché était « Boussole inactive. ». Aucun flux caméra n’a été demandé dans ce contrôle desktop. Après l’ajout d’une icône de site vide (`data:,`), la page n’a rapporté aucune erreur JavaScript/ressource dans ce contrôle; six avertissements du style MapLibre persistent et n’empêchent pas l’affichage.

**Recette locale.** `npm.cmd --prefix TD5/tests run test:essentiel` : 19 tests Node réussis sur 19, puis les scénarios Chromium essentiels; recherche/routage simulés, GPS arrêté/redémarré, boussole démarrée puis arrêtée; stderr vide; code `0`. La recette avancée et l’essai S25 caméra/orientation sont consignés dans les sections précédentes. L’essai physique de rotation contrôlée et la vérification du sens exact de la flèche restent ouverts.

**Erreurs de lancement consignées.** Deux appels de cette reprise n’ont pas lancé le test parce que le champ de répertoire de travail était mal transcrit. Le premier wrapper a affiché `OpenError: Could not find a part of the path` avant le démarrage de npm, mais son processus wrapper a retourné `0` après avoir continué; le second wrapper s’est arrêté avec code `1` sur le même défaut de chemin. Aucun test n’a tourné dans ces appels. En utilisant le répertoire courant du dépôt sans chemin recopié, la commande exacte ci-dessus a passé, code `0`. Une tentative de lecture de `chrome://inspect/#devices` a également été refusée par la politique de l’outil navigateur, qui n’accepte que HTTP/HTTPS; aucun contournement n’a été tenté.

Les journaux bruts de cette publication et de la recette restent sous `logs/raw/` et ne sont pas inclus dans Git. Aucun fichier racine ni TD1 à TD4 n’a été modifié.

## Complément — recherche vocale, carte proche et GLB — 15 décembre 2026

État local uniquement; cette section ne change pas le commit publié et ne constitue pas un déploiement.

| Contrôle | Résultat actuel | Preuve et limite |
|---|---|---|
| Bouton vocal et transcription visible | RÉUSSI EN SIMULATION | `npm.cmd --prefix TD5/tests run test:voix`, code 0, zéro erreur JS. Transcription simulée, deux résultats IGN et choix manuel; callback tardif d’une session remplacée ignoré. Captures dans `docs/preuves/TD5-VOIX-RECHERCHE-SIMULEE-*-20261215194319.png`. La reconnaissance effective de cette version locale n’a pas été retestée sur S25. |
| Menu du fond de carte | RÉUSSI EN ÉMULATION | Visible superposé au bord de la carte; Leaflet mobile ne permet que Plan et l’indique. Confirmé par captures vocales et responsive; les tuiles de recette sont vides/interceptées, donc la recette ne qualifie pas la disponibilité réelle d’OSM. |
| Nouveaux modèles 3D | RÉUSSI EN PLAYWRIGHT | Colisée, pyramide stylisée et Tour de Pise chargés depuis les assets locaux; titre, repère et lien d’itinéraire changent avec la sélection. Requête vide ne réactive pas Babylon; deux sélections retardées gardent une seule boucle. Voir `ux-monuments-cibles-correctif2-20261215.*`, code 0. |
| Layout mobile | RÉUSSI EN ÉMULATION | 320×568, 390×844 et 844×390 : document sans débordement, Leaflet sélectionné, commandes principales visibles et cibles actives d’au moins 44 px. La recette initiale échouait en paysage et a conduit à une règle CSS ciblée; après correction le même script passe. Émulation Chromium, pas une validation sur appareil. |
| Socle principal | RÉUSSI, RÉGRESSION ESSENTIELLE | `test:essentiel` : 19/19 tests Node; parcours recherche, route, GPS et démarrage/arrêt boussole, code 0. Les API et capteurs automatisés sont simulés. |

**Limites à présenter sans ambiguïté.** Le catalogue comporte quatre éléments au total et ne recherche pas dans le monde entier. La pyramide est une forme égyptienne générique, pas un modèle fidèle de Khéops. Les trois nouveaux GLB représentent 4 200 180 octets; ils ne sont chargés qu’à la demande, mais alourdissent le dépôt publié. Les quatre modèles restent illustratifs et non géoréférencés. La commande vocale dépend du navigateur et peut transmettre l’audio à son service de reconnaissance. Le menu sur téléphone reste au plan OSM/Leaflet.

**Erreurs et corrections.** Les deux premières recettes monument ont échoué sur des sélecteurs/attentes de test asynchrones; une troisième révélait une comparaison test trop stricte entre le libellé de recherche avec ville et le titre du modèle. Après correction des seuls tests, la recette ciblée finale passe. La recette responsive initiale a révélé que les actions GPS étaient hors écran en paysage court; correction réelle du CSS puis même recette réussie. Commandes, états, sorties et codes de ces essais sont détaillés dans `docs/COMMANDES.md`. Les détails complets stdout/stderr des recettes monument et essentielle restent dans les fichiers `logs/raw/ux-*-20261215.*`, ignorés par Git.

Aucun TD1–TD4, fichier racine, archive Drive, commit ou push n’a été modifié/créé pour cette mise à jour. La page GitHub Pages reste inchangée.

## Sélecteur de fonds et recherche mobile — 15 décembre 2026

Cette validation remplace l’ancien état où Leaflet mobile ne proposait que le plan.

| Contrôle | Résultat observé | Limite |
|---|---|---|
| Choix du fond sous Leaflet | Plan OSM, Satellite IGN et Relief IGN sont sélectionnables depuis le menu superposé en haut de la carte. Le trajet et ses trois points restent présents après le changement de fond; aucune requête OSRM supplémentaire n’est envoyée. | Playwright intercepte les tuiles WMTS durant ce parcours. |
| Service WMTS IGN | `GetCapabilities` répond HTTP 200. À Nice, les tuiles Satellite IGN et Relief IGN testées répondent HTTP 200 (`image/jpeg`). | Vérification de deux tuiles, pas d’un inventaire national ni de la couverture hors France métropolitaine. |
| Microphone | Le bouton vocal se trouve entre le champ et « Rechercher ». | Reconnaissance simulée; permission et qualité de transcription du S25 non vérifiées ici. |
| Ergonomie responsive | Chromium à 320×568, 390×844 et 844×390 : aucune largeur débordante, commandes principales visibles, menu dans la carte sans recouvrir le zoom Leaflet, cible micro 44×46 px au plus petit format. | Émulation Chromium, pas une mesure sur écran physique. Captures dans `docs/preuves/TD5-RESPONSIVE-*-20261215202845.png`. |
| MapLibre | Les modes Plan, Satellite, Hybride, Relief et 3D conservent le trajet. Le sélecteur est placé à gauche en mobile MapLibre pour ne pas recouvrir son zoom à droite. | Test Chromium; WMTS simulé, style vectoriel chargé dans le navigateur. |

**Commandes finales.** `npm.cmd --prefix TD5/tests run test:essentiel` a terminé avec 19/19 tests Node, parcours mobile et transitions ciblées réussis, code `0`, stderr vide. `node .\TD5\tests\lancer.mjs --stabilisation` a validé les cinq vues MapLibre et l’absence de recalcul OSRM au changement de fond, code `0`, stderr vide. `node .\TD5\tests\responsive-visuel.mjs` a validé les trois tailles, code `0`, stderr vide. Les sorties brutes sont dans `logs/raw/ux-fonds-essentiel-20261215-release-check.*`, `ux-maplibre-relief-20261215-final.*` et `ux-responsive-fonds-20261215-release-check.*`.

**Échecs observés puis corrigés.** Une recette essentielle a d’abord échoué avec une assertion de texte périmée; l’interface et le test ont ensuite été alignés sur les métadonnées IGN. La première et la deuxième recette responsive ont échoué car le test ne calculait pas la coordonnée basse de la boîte du menu. La première recette MapLibre a trouvé un vrai chevauchement avec le bouton zoom. Le test responsive calcule désormais `bottom`, et la barre se place à gauche avec MapLibre, à droite avec Leaflet. Les sorties d’échec et les corrections sont détaillées dans `docs/COMMANDES.md` et `docs/JOURNAL.md`.

Le travail reste local à TD5. Le site GitHub Pages publié n’a pas reçu ces modifications.

## Carte agrandissable sur téléphone — 15 décembre 2026

Le bouton « Agrandir » masque l’en-tête, la recherche et les panneaux pour donner environ 88 % de la hauteur visible au plan. « Réduire » rétablit la disposition et Échap ferme aussi le mode. Le redimensionnement est envoyé à Leaflet comme à MapLibre.

La recette `node .\TD5\tests\responsive-visuel.mjs` passe en 320×568 (216 → 500 px), 390×844 (321 → 743 px) et 844×390 (286 → 343 px). Réduire restaure la hauteur initiale à 4 px près. La recette `node .\TD5\tests\lancer.mjs --stabilisation` confirme en MapLibre que la recherche est masquée, que le tracé reste visible, que la hauteur initiale revient et que l’agrandissement ne lance pas OSRM. Les deux commandes terminent en code `0`, stderr vide.

**Corrections du scénario MapLibre.** Première tentative, code `1` car l’état asynchrone de la carte était une promesse imbriquée non attendue. Deuxième tentative, code `1` car le test comparait OSRM à la valeur absolue `1` alors que l’ajout antérieur de l’étape avait normalement porté le compteur à `2`. Troisième tentative, code `1` car le clic de démarrage de simulation était suivi immédiatement d’une lecture avant la fin de la transition asynchrone. Les attentes et la comparaison ont été corrigées. La recette finale passe, code `0`. Sorties conservées dans `logs/raw/ux-carte-agrandie-maplibre-final.*` et traces précédentes `ux-carte-agrandie-maplibre-correctif*.`, `ux-carte-agrandie-maplibre-diagnostic.*`.

Les sorties Leaflet sont dans `logs/raw/ux-carte-agrandie-responsive-final.*`. Les captures de mise en page initiale sont `docs/preuves/TD5-RESPONSIVE-*-20261215205023.png`. La capture en mode agrandi est `logs/raw/carte-agrandie-20261215205023.png`. Les fonds de carte de ces recettes ne valident pas la réception réelle des tuiles. Cette émulation ne remplace pas l’essai sur le S25. Aucun commit, push ou déploiement n’a été effectué.


## Guide de démarrage et confusion GPS — 15 décembre 2026

Le problème observé est concret : « Ma position » lance le suivi et affiche le point bleu, mais n’ajoute pas automatiquement ce point comme départ. Le guide « Guide pas à pas » indique maintenant qu’il faut ouvrir « Options GPS » puis toucher « Utiliser ma position comme départ ». Il explique aussi le choix d’une destination, le départ manuel, le calcul du trajet, l’agrandissement de la carte et les refus de permission. Le message GPS de refus indique les réglages à vérifier et l’action à refaire.

**Recette essentielle.** Commande `node .\TD5\tests\lancer.mjs --essentiel`, code `0`, stderr vide. stdout confirme le guide, l’ajout explicite du départ GPS, le départ manuel, les permissions, le parcours IGN/OSRM, GPS arrêté/redémarré et simulation. Le scénario de refus GPS vérifie également le message d’aide visible.

**Recette responsive.** `node .\TD5\tests\responsive-visuel.mjs`, code `0`, stderr vide. Popover du guide entièrement dans l’écran aux trois dimensions : 320×568, zone 294×398 px; 390×844, 359×544 px; 844×390, 416×273 px. Le texte peut défiler dans le panneau, sans déplacer la carte ni créer de débordement. Le reste de la recette confirme le cycle d’agrandissement. Sorties finales dans `logs/raw/ux-guide-demarrage-responsive-final.*` et `logs/raw/ux-guide-demarrage-essentiel-final.*`.

**Limite de la recette générale.** `node .\TD5\tests\lancer.mjs` termine en code `1` pendant son scénario distinct de caméra, car le bouton `#ouvrir-ar` est désactivé dans ce contexte Playwright. Les assertions précédentes du guide, du refus GPS et du statut GPS sont franchies. Cela ne constitue pas un essai physique de la caméra. Sortie finale dans `logs/raw/ux-guide-demarrage-parcours-final.*`; plusieurs attentes anciennes de ce parcours ont été alignées sur les libellés actuels avant d’atteindre ce blocage.

Aucun test physique S25, commit, push ni déploiement n’a été réalisé. Les changements restent locaux à TD5.

## Publication GitHub Pages — 15 décembre 2026

Le code applicatif et les preuves retenues ont été poussés sur `origin/main` sous le commit `6fadcd8e4e5e5078fb71af36588c6295afc008a6` (« TD5 : améliorer la navigation mobile et enrichir les monuments 3D »). Le workflow `pages build and deployment` associé a terminé avec `success` : https://github.com/Ayoub-regd/r506-multimedia/actions/runs/49658759820. La page publique est https://ayoub-regd.github.io/r506-multimedia/TD5/.

Après la fin du workflow, `index.html`, `navigator.css`, `app.js`, `carte.mjs`, `monuments.html`, `monuments.js` et les quatre modèles GLB ont répondu HTTP 200. Leur contenu a été comparé aux fichiers locaux normalisés pour les textes et octet par octet pour les GLB. Les dix comparaisons concordent. Les empreintes des fichiers texte et des modèles sont consignées dans `docs/COMMANDES.md`.

**Contrôle public mobile.** Playwright Chromium, viewport 390×844, a ouvert la page publique et vérifié le guide, l’explication de l’ajout du départ GPS, la visibilité du microphone et du menu cartographique, puis l’agrandissement et la réduction de la carte. Résultat observé : HTTP 200, toutes assertions réussies, zéro erreur JavaScript. Il s’agit d’une émulation mobile et non d’un test physique du S25.

**Réserve de tests.** La recette essentielle et la recette responsive locales avaient terminé en code `0`. La recette générale `node .\TD5\tests\lancer.mjs` s’était arrêtée en code `1` au scénario caméra, car `#ouvrir-ar` était désactivé dans ce contexte Playwright. Cela ne démontre pas une panne sur téléphone. Le contrôle public ci-dessus ne teste ni caméra, ni capteur, ni microphone matériel.

Le dépôt contient le commit applicatif ci-dessus. Les fichiers de pièces jointes Codex et les captures responsive redondantes non retenues sont restés hors indexation.

## Correction ciblée des fonds IGN — 16 décembre 2026

**Cause analysée.** Les captures concernent la Tour de Pise, vers 10.397° E. Le raster IGN était limité à une longitude maximale de 9.6°; MapLibre respecte `bounds` et ne demande pas les tuiles en dehors de cette emprise. Le code masquait en parallèle les couches du fond vectoriel en satellite et en hybride. Le premier mode paraissait vide; le second ne laissait que des étiquettes sur le fond vide.

**Correction locale.** Le plan vectoriel MapLibre reste visible sous le raster et les étiquettes restent au-dessus en mode hybride. Le mode satellite place le raster au-dessus du plan, tout en laissant visibles le trajet et les marqueurs. Le repli Leaflet conserve OSM sous l’imagerie. Les choix et messages des deux pages précisent maintenant que les fonds IGN sont limités à la France métropolitaine et que le plan reste visible hors couverture.

**Recette automatisée générale après la correction du contrôleur :** `npm.cmd --prefix TD5/tests run test:finalisation` a terminé avec le code `0`, 19/19 tests Node réussis, tous les parcours navigateur prévus réussis et `PAGE_ERRORS=[]`. Elle vérifie la vraie intégration MapLibre sur les cinq vues, dont le fond vectoriel sous les deux modes IGN; les tuiles WMTS de cette recette sont simulées. Sorties : `logs/raw/maplibre-idle-test-finalisation.stdout.txt`, `.stderr.txt`, `.exit.txt`.

**Régression d’intégration correspondant à la capture de Pise :** `node .\TD5\tests\lancer.mjs --monument-cible --maplibre` a terminé avec le code `0`. Chromium 159.0.8154.59 a ouvert la page du monument en grand écran avec MapLibre, sélectionné réellement la Tour de Pise dans l’application, puis activé Satellite et Hybride. Les deux états ont conservé le fond vectoriel et l’étiquette « Tour de Pise »; l’interface a indiqué « Hors couverture » et aucune requête WMTS IGN n’a été envoyée. `PAGE_ERRORS=[]`. Le test utilise les composants de production `monuments.js` et `carte.mjs`; sortie dans `logs/raw/ign-fallback-monument-maplibre.*`.

**Contrôle direct des tuiles publiques, à faible volume :** `node .\TD5\tests\cartographie-p0-reel.mjs --paris` : code `0`, 24 réponses WMTS HTTP 200, `styleLoaded=true`, `tilesLoaded=true`, `imageryLoaded=true` après stabilisation, et zéro erreur navigateur. Les captures `logs/raw/p0-paris-desktop-satellite.png` et `p0-paris-desktop-hybrid.png` montrent l’orthophoto; elles montrent aussi une tuile de qualité différente dans le secteur observé. `node .\TD5\tests\cartographie-p0-reel.mjs --pisa` : code `0`, aucune requête IGN, plan vectoriel et route visibles dans les vues testées, zéro erreur navigateur. Ces deux scripts instrumentent MapLibre directement; le test d’intégration précédent couvre séparément le contrôleur réel de l’application.

**Favicon.** Le contrôle local après ajout de `assets/favicon.svg` a observé HTTP 200, zéro réponse HTTP en erreur, zéro erreur console et zéro erreur de page (code `0`). Les tuiles OSM étaient simulées. Avant ce changement, la page des monuments demandait `/favicon.ico` et recevait 404.

**Limite fonctionnelle restante.** À Pise, il n’existe pas d’orthophoto IGN à afficher; l’application conserve donc le plan mondial plutôt que de montrer une carte vide. En France, certaines tuiles peuvent différer en résolution ou être incomplètes malgré une réponse HTTP 200; la cause des variations observées n’est pas établie. Choisir le plan OSM reste le repli fiable si une image est absente ou illisible. Le code ne prétend pas rendre l’imagerie IGN mondiale.

**Limite de validation matérielle.** Les vérifications de cette série sont locales et en émulation Chromium; aucun essai physique S25 n’a été exécuté avec le correctif IGN.

**Contrôle prépublication.** Avant le push, `carte.mjs` public était encore l’ancienne version (20 258 octets; SHA-256 `514299cf800bc0c46befbe17638deff94342920a752050fa9d033ca4f041c237`) contre 22 248 octets localement. Le contrôle final de déploiement ci-dessous confirme que l’écart a été corrigé.

## Déploiement vérifié après correction IGN — 16 décembre 2026

Commit de code `e1c322fb34b69d03f55b80188775e5e0b494261a`, poussé sur `origin/main`. Le workflow `pages build and deployment`, exécution 42 ([résultat GitHub Actions](https://github.com/Ayoub-regd/r506-multimedia/actions/runs/49699048776)), est terminé `success` pour ce SHA.

Chaque ressource a répondu HTTP 200. La comparaison SHA-256 des octets locaux et publics est identique pour les sept fichiers :

| Fichier | Octets | SHA-256 |
|---|---:|---|
| `index.html` | 11 402 | `93141d5a3af3f69d5b637019c796f8797638e3f5c34fef30107006204324d0a9` |
| `navigator.css` | 14 341 | `6ded13192cbe7068e490c20bf1fa912476c6c4df182364169fd665e558c3def6` |
| `app.js` | 56 653 | `62222c722ce4e0b913a2d76d8e72dff18a24360fae6f651f0399b54b9316f071` |
| `carte.mjs` | 22 248 | `3d1b83e458fa5b05d8e3d68920990757c16843bf01e0e1796bf76e52c76ae7b2` |
| `monuments.html` | 4 011 | `7570304485a8dab77134b02654d2e926746b00c852129788134ecb8fd899131d` |
| `monuments.js` | 13 810 | `8c5531d42ef705effe26ae0b5facba79fb988e7f7153c29962c04f2a521e6ee9` |
| `assets/favicon.svg` | 396 | `751ddd6855f45c42aae6bfec3be6d402f388010fbd4c9c3b9077da0f2f8ce9f9` |

Le parcours Playwright public mobile `node .\TD5\tests\lancer.mjs 'https://ayoub-regd.github.io/r506-multimedia/TD5/' --essentiel` a réussi avec code `0`, Chromium 159.0.8154.59, stderr vide. Il confirme l’interface mobile, recherche vocale près du champ, sélecteur de fond près de la carte, guide, géolocalisation simulée et calcul piéton; les services et positions sont simulés. Reçu brut dans `logs/raw/pages-mobile-e1c322f-20261216.*`.
