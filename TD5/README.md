# AR Navigator — TD5

Application web de guidage piéton du BUT3 Informatique, R506. Leaflet affiche la carte et le trajet. La Géoplateforme IGN recherche des lieux et adresses en France. Le serveur OSRM de FOSSGIS calcule le trajet avec son profil piéton. Babylon.js dessine une flèche 3D au-dessus de la vidéo de la caméra. Une recherche vocale facultative remplit la recherche textuelle et laisse l’utilisateur choisir parmi les résultats.

## Lancement

Ouvrir PowerShell à la racine du dépôt puis lancer :

```powershell
npx --yes http-server@14.1.1 TD5 -a 127.0.0.1 -p 8765 -c-1
```

Ouvrir http://127.0.0.1:8765/. Node.js sert uniquement les fichiers pendant les tests locaux. Sur un smartphone, utiliser la page publiée en HTTPS pour tester les permissions. Une adresse HTTP du réseau local ne fournit généralement pas le contexte sécurisé requis.

## Utilisation

Un guide repliable est ouvert au premier chargement de l’application. Il explique les étapes de navigation, les boutons, les permissions et la différence entre le mode réel et la simulation.

1. Démarrer le GPS et autoriser la géolocalisation. Le cercle représente l’incertitude signalée par le navigateur, en mètres.
2. Choisir la destination sur la carte, saisir une adresse/un lieu IGN, ou dire la destination avec « Recherche vocale », puis sélectionner un résultat. La recherche combine les adresses et les points d’intérêt (par exemple un monument); le micro ne démarre qu’après le clic. Si l’API vocale est absente ou refusée, la saisie clavier reste disponible.
3. Calculer l’itinéraire. Le tracé, la longueur et la durée estimée proviennent d’OSRM. Le bouton de recalcul utilise la dernière position valide.
4. Activer la boussole ou ouvrir la vue AR. Tenir le téléphone redressé, écran face à soi. Fermer la vue AR coupe la caméra et libère le moteur 3D. Le bouton « Annonces vocales » active SpeechSynthesis à la demande; les messages sont limités aux changements d’état (trajet calculé, écart, approche, arrivée probable), sans consignes de virage.
5. Pour une présentation sur ordinateur, lancer la démonstration. Le trajet et la position sont fictifs. La démonstration avance automatiquement et propose une pause, une relance et un cap simulé. Elle ne demande ni GPS, ni route publique, ni caméra. Les tuiles et le moteur 3D restent chargés en ligne lorsqu’ils sont accessibles.

Ouvrir **Diagnostic** pour consulter les états du GPS, des capteurs et des services. L’historique conserve 100 événements au maximum et le panneau en affiche les 20 derniers. La copie inclut l’historique sans adresses, coordonnées, flux vidéo ni URL de requête. La case de journalisation coupe les traces de l’application et efface l’historique local en mémoire. Les messages du navigateur et des bibliothèques restent visibles dans leurs outils.

La reconnaissance vocale dépend du navigateur. Celui-ci peut traiter l’audio localement ou l’envoyer à son propre service; l’application n’enregistre ni l’audio ni la transcription dans ses logs. Après reconnaissance, le texte est envoyé à IGN pour géocodage. La destination n’est jamais choisie automatiquement.

## Calculs et limites

- Le cap géographique désigne une direction mesurée dans le sens horaire à partir du nord géographique. La rotation de la flèche correspond à la différence entre le cap cible et le cap du téléphone, ramenée entre −180° et 180°. Le cap fourni par le capteur peut se référer au nord magnétique. La déclinaison magnétique et l’étalonnage du téléphone peuvent donc décaler la flèche de quelques degrés. Avec le trajet, le guidage cible un point environ 15 m en avant le long du tracé. Sans itinéraire, l’interface affiche explicitement « à vol d’oiseau ».
- Le navigateur fournit la position GPS, qui peut provenir de plusieurs sources selon l’appareil. Après 20 secondes, ou si la précision annoncée est supérieure à 60 m, le guidage attend une meilleure mesure. L’arrivée est indicative à 20 m de la destination avec une précision d’au plus 25 m. Pour un trajet actif, il doit également rester au plus 25 m sur le tracé et l’utilisateur doit être à proximité de celui-ci.
- Le progrès le long de la route est une estimation locale. Une forte dérive GPS, un retour en arrière, une longue interruption, des rues parallèles ou une route comportant des boucles peuvent nécessiter un recalcul manuel. Les données cartographiques et la praticabilité réelle des passages doivent être vérifiées sur place.
- Le guidage confirme une mesure cohérente avant d’accepter un retour important ou un saut GPS. Si le tracé OSRM s’arrête à plus de 15 m de la destination, l’application signale le dernier écart à vol d’oiseau et ne le présente pas comme un chemin piéton calculé.
- La flèche AR est une indication superposée à la vidéo. Son alignement dépend des capteurs, de la tenue du téléphone et des perturbations magnétiques. Sur Safari, le cap boussole spécifique est utilisé quand il est exploitable. Lorsque le navigateur ne fournit aucun cap absolu, la carte et le cap cible restent disponibles. La 2D prend le relais en cas de panne WebGL ou Babylon.js.
- IGN reçoit le texte de la recherche. FOSSGIS reçoit les coordonnées de départ et d’arrivée lors d’un calcul demandé. OSM reçoit les requêtes de tuiles de la zone affichée. La vidéo reste dans le navigateur. Les services publics peuvent être indisponibles ou limiter les appels. La recherche et le routage sont déclenchés par une action explicite, à raison d’au plus une requête par seconde et par service dans l’onglet. Le GPS ne déclenche aucun nouveau calcul.
- La commande vocale est facultative et dépend de `SpeechRecognition`/`webkitSpeechRecognition`. La documentation MDN précise que le navigateur choisit le traitement audio si le mode local n’est pas imposé; la notice de l’application avertit donc l’utilisateur avant l’activation.
- Aucun service automobile de secours. Le préfixe `routed-foot` sélectionne le profil piéton du serveur FOSSGIS, même si le chemin OSRM contient `driving`. La réponse réelle vérifiée contenait des étapes `walking`.

## Structure et fonctionnement

- `index.html` porte la structure accessible et les boutons. `style.css` règle la mise en page mobile et la vue caméra. `app.js` orchestre carte, capteurs, requêtes, journal et états. `navigation.mjs` regroupe les calculs géographiques testés séparément. `ar.js` gère la caméra, Babylon.js et la libération des ressources.
- GeoJSON et OSRM donnent les positions sous la forme `[longitude, latitude]`. La fonction `depuisGeoJSON` les transforme explicitement en `{ lat, lng }`, le format Leaflet utilisé par le reste du code. Les coordonnées de la requête OSRM sont reconstruites dans l’ordre longitude,latitude.
- La longueur calculée à partir des segments GeoJSON permet d’estimer la progression GPS par projection locale sur les segments voisins. La progression ne repart pas en arrière lors de petites fluctuations GPS. Une distance trop grande au tracé suspend la flèche jusqu’à un recalcul ou un retour près du trajet.
- Le cap Device Orientation est calculé dans `capAppareil`. En termes simples, le navigateur décrit la rotation du téléphone par trois angles (`alpha`, `beta`, `gamma`). Le code transforme le vecteur perpendiculaire à l’écran et dirigé vers l’arrière du téléphone, puis projette ce vecteur sur le plan nord-est. `atan2` conserve le bon quadrant pour obtenir un cap de 0° à 360°. Les tests couvrent les quatre directions cardinales avec le haut du téléphone vers le haut et vers la droite, ainsi que l’appareil incliné; ces cas suivent l’exemple de calcul du W3C. Le cap boussole Safari est accepté lorsqu’il est disponible et signalé comme valide. La différence de caps est normalisée autour de zéro afin que 359° vers 0° fasse tourner la flèche de 1°.
- Les requêtes IGN et OSRM ont chacune un contrôleur d’annulation et un délai maximal. Le résultat est appliqué uniquement si la requête correspond encore à la recherche courante. Le panneau ne journalise pas l’adresse saisie, les coordonnées ni l’URL complète.
- Le journal est borné à 100 événements, limité pour les mesures GPS et les capteurs, désactivable, et copiable sans données de localisation. Chaque entrée garde un horodatage, une catégorie et un niveau de gravité.

## Monuments en 3D

La page indépendante [Monuments en 3D](monuments.html) contient un prototype limité à la Tour Eiffel. Il charge à la demande un modèle GLB stylisé de 1,59 Mo, sous licence CC0 1.0, dont le texte de licence et la provenance sont fournis avec l’asset. Le visiteur peut le faire tourner et zoomer. Ce modèle est illustratif, non ancré géographiquement et non exact; la recherche n’interroge pas automatiquement tous les monuments. Le modèle reste hors de la caméra de navigation. La [comparaison technique et l’étude de reconnaissance visuelle](docs/SOURCES.md) expliquent les autres pistes et leurs limites.

## Tests reproductibles

Depuis PowerShell à la racine du dépôt :

```powershell
npm.cmd --prefix TD5/tests ci
npm.cmd --prefix TD5/tests test
```

`npm test` est la recette consolidée unique : tests unitaires et fuzz (graine fixe), mutations dans des copies temporaires, parcours Playwright standard et avancé, chargement réel du GLB, régression cache/chargements 3D retardés et transitions entre pages. Le runner compte un mutant comme détecté seulement si Node rapporte un `AssertionError`/`ERR_ASSERTION`; une erreur d’exécution ou de lancement fait échouer la recette.

Le lanceur sert l’application sous le chemin de projet `/r506-multimedia/TD5/`, démarre un serveur HTTP local sur un port libre, lance le navigateur, puis ferme le serveur. Cela contrôle les références relatives utilisées par GitHub Pages sans modifier l’index racine. Aucune fenêtre de serveur séparée ne reste à lancer.

Sous Windows, le lanceur utilise Chrome s’il est installé. Sinon, installez Chromium avec `npx playwright install chromium`. Sur macOS et Linux, cette installation de Chromium est requise.

Pour les calculs seuls, utiliser `node --test navigation.test.mjs`. Les tests navigateur automatisent les services externes par interception, sauf le chargement de Leaflet et le scénario du moteur Babylon.js réel. Les tests de permissions et de flux caméra sont simulés. Le journal de validation détaille les essais en ligne et les vérifications matérielles restantes.

Pour lancer séparément une suite durant le développement : `node TD5/tests/lancer.mjs --avance`, `node TD5/tests/lancer.mjs --monument`, `node TD5/tests/lancer.mjs --monument-cible` ou `node TD5/tests/lancer.mjs --transitions-ciblees`. Ces scénarios n’envoient pas de charge répétée à IGN, OSRM ou aux serveurs de tuiles. Les limites des mesures headless sont documentées dans `VALIDATION.md`.

## Publication GitHub Pages

L’application publiée est accessible à https://ayoub-regd.github.io/r506-multimedia/TD5/. Pour une livraison, la version de GitHub Pages doit être vérifiée par téléchargement des modules JavaScript puis comparaison de leurs empreintes SHA-256 avec les fichiers du commit. Le contrôle et son résultat pour la présente livraison sont conservés dans les preuves associées. L’index et le README racine contiennent déjà les liens TD5 et ne sont pas modifiés.

## Documentation du TD5

- [État du projet](docs/ETAT_PROJET.md)
- [Audit des anomalies et limites](docs/AUDIT.md)
- [Commandes et preuves de validation](docs/COMMANDES.md)
- [Journal chronologique](docs/JOURNAL.md)
- [Sources et étude 3D](docs/SOURCES.md)
- [Résultats de validation](VALIDATION.md)
- [Historique des changements](CHANGELOG.md)

## Références techniques

- [Leaflet 1.9.4](https://leafletjs.com/reference-1.9.4.html), [politique des tuiles OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/)
- [IGN — géocodage](https://cartes.gouv.fr/aide/fr/guides-utilisateur/utiliser-les-services-de-la-geoplateforme/geocodage/), [FOSSGIS — profils et conditions](https://routing.openstreetmap.de/about.html), [API OSRM](https://project-osrm.org/docs/v26.4.0/http)
- [W3C — calcul de cap à partir de Device Orientation](https://www.w3.org/TR/orientation-event/#calculating-compass-heading), [MDN — permission d’orientation](https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static), [MDN — caméra](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)
- [MDN — Web Speech API et traitement local ou distant](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API), [MDN — `processLocally`](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/processLocally)
- [MDN — WebXR hit-test](https://developer.mozilla.org/en-US/docs/Web/API/XRSession/requestHitTestSource), [IGN — MNT LiDAR HD](https://www.data.gouv.fr/datasets/mnt-lidar-hd), [OpenStreetMap — Simple 3D Buildings](https://wiki.openstreetmap.org/wiki/S3DB), [iTowns — visualisation géographique et 3D Tiles](https://www.itowns-project.org/itowns/docs/)
- [Babylon.js 8.32.0](https://www.npmjs.com/package/babylonjs/v/8.32.0), [GitHub Pages — HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https)
- Le dépôt public [Project-OSRM/osrm-frontend](https://github.com/Project-OSRM/osrm-frontend) configure distinctement les profils piéton, vélo et voiture. Le guide de la [route OSRM](https://project-osrm.org/docs/v26.4.0/http#route-service) documente la géométrie GeoJSON, les étapes et la durée.
- Le cas de compatibilité décrit dans le [dépôt W3C Device Orientation](https://github.com/w3c/deviceorientation/issues/137) explique pourquoi Safari demande une permission explicite et expose parfois `webkitCompassHeading`. Ces références ont servi à vérifier le comportement attendu et les interfaces. Aucun fichier de ces projets n’est importé dans l’application.
