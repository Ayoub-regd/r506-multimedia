# AR Navigator — TD5

Application web pédagogique de navigation piétonne pour le BUT3 Informatique, R506. L’application recherche des lieux avec l’IGN, demande un trajet piéton à OSRM/FOSSGIS et affiche la géométrie, la distance, la durée estimée et les consignes fournies par le service. GPS, orientation, caméra et flèche AR sont conservés. MapLibre propose quatre vues avec Leaflet en secours. La page monument fournit un prototype isolé limité à la Tour Eiffel.

## Lancement

Ouvrir PowerShell à la racine du dépôt puis lancer :

```powershell
npx --yes http-server@14.1.1 TD5 -a 127.0.0.1 -p 8765 -c-1
```

Ouvrir http://127.0.0.1:8765/. Node.js sert uniquement les fichiers pendant les tests locaux. Sur un smartphone, utiliser la page publiée en HTTPS pour tester les permissions. Une adresse HTTP du réseau local ne fournit généralement pas le contexte sécurisé requis.

## Utilisation

Le guide de démarrage est replié à l’ouverture pour laisser la recherche et la carte accessibles sur les écrans courts. Touchez son titre pour afficher les actions, les permissions et l’état des fonctions.

1. « Démarrer le GPS » demande votre position et la permission du navigateur. Le cercle représente l’incertitude signalée, en mètres. « Recentrer » déplace la carte sur votre position sans changer l’itinéraire; « Utiliser le GPS comme départ » insère votre position comme départ. Pour planifier sans GPS, choisissez « Départ » puis placez-le sur la carte ou recherchez-le.
2. Choisir « Étape intermédiaire » avant d’ajouter un arrêt, puis ajouter une destination. La sélection sur la carte, le formulaire IGN et les résultats vocaux utilisent le rôle choisi. Après ajout d’une étape à un trajet existant, le trajet complet est recalculé une fois. Le recadrage place les jalons dans la zone visible et le tracé à halo reste dessiné après chaque zoom. Déplacez la carte pour inspecter les segments si vous zoomez très près.
3. Calculer le trajet. La carte montre la géométrie piétonne retournée par OSRM/FOSSGIS, sa distance, sa durée estimée et les consignes d’étapes contenues dans la réponse. Le tracé reste visible au zoom. Recalculer reprend les points choisis.
4. La boussole et la vue AR sont expérimentales et requièrent un smartphone compatible, HTTPS et les permissions. Fermer la vue AR coupe la caméra et libère le moteur 3D. La recherche vocale et les annonces sont facultatives et dépendent du navigateur.
5. « Simuler un trajet » parcourt la géométrie OSRM affichée à une vitesse de référence de 1,3 m/s. Choisissez ×1, ×2, ×5 ou ×10, mettez en pause/reprise, puis rejouez. Le temps simulé est séparé de l’estimation de marche. Sans route calculée, l’application utilise l’exemple local de Nice et le signale. Quitter restaure le plan et laisse les capteurs arrêtés.

**États des fonctions :** recherche IGN, itinéraire piéton et plan sont disponibles. La simulation fonctionne sur le trajet ou sur sa fixture locale. GPS, boussole, AR, voix, vues satellite/hybride/3D et modèle du monument sont expérimentaux; leur résultat dépend du navigateur, de l’appareil et des services. Des tuiles IGN manquantes ont été observées à Paris et sur les vues mobiles; la cause n’est pas établie. Si MapLibre/WebGL échoue, Leaflet reste disponible en plan 2D.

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

- `index.html` porte la structure accessible et les boutons. `navigator.css` règle la mise en page mobile et la vue caméra. `app.js` orchestre carte, capteurs, requêtes, journal et états. `navigation.mjs` regroupe les calculs géographiques testés séparément. `ar.js` gère la caméra, Babylon.js et la libération des ressources.
- GeoJSON et OSRM donnent les positions sous la forme `[longitude, latitude]`. La fonction `depuisGeoJSON` les transforme explicitement en `{ lat, lng }`, le format Leaflet utilisé par le reste du code. Les coordonnées de la requête OSRM sont reconstruites dans l’ordre longitude,latitude.
- La longueur calculée à partir des segments GeoJSON permet d’estimer la progression GPS par projection locale sur les segments voisins. La progression ne repart pas en arrière lors de petites fluctuations GPS. Une distance trop grande au tracé suspend la flèche jusqu’à un recalcul ou un retour près du trajet.
- Le cap Device Orientation est calculé dans `capAppareil`. En termes simples, le navigateur décrit la rotation du téléphone par trois angles (`alpha`, `beta`, `gamma`). Le code transforme le vecteur perpendiculaire à l’écran et dirigé vers l’arrière du téléphone, puis projette ce vecteur sur le plan nord-est. `atan2` conserve le bon quadrant pour obtenir un cap de 0° à 360°. Les tests couvrent les quatre directions cardinales avec le haut du téléphone vers le haut et vers la droite, ainsi que l’appareil incliné; ces cas suivent l’exemple de calcul du W3C. Le cap boussole Safari est accepté lorsqu’il est disponible et signalé comme valide. La différence de caps est normalisée autour de zéro afin que 359° vers 0° fasse tourner la flèche de 1°.
- Les requêtes IGN et OSRM ont chacune un contrôleur d’annulation et un délai maximal. Le résultat est appliqué uniquement si la requête correspond encore à la recherche courante. Le panneau ne journalise pas l’adresse saisie, les coordonnées ni l’URL complète.
- Le journal est borné à 100 événements, limité pour les mesures GPS et les capteurs, désactivable, et copiable sans données de localisation. Chaque entrée garde un horodatage, une catégorie et un niveau de gravité.

## Monuments en 3D

La page indépendante [Monuments en 3D](monuments.html) contient un prototype limité à la Tour Eiffel. Une carte situe le monument et un lien transmet cette destination à la navigation; aucun départ ni GPS n’est choisi automatiquement. Le modèle GLB stylisé de 1,59 Mo, sous licence CC0 1.0, peut tourner et zoomer. Il est illustratif, non géoréférencé et non exact; le catalogue ne recherche pas automatiquement les modèles d’autres monuments. Le modèle reste hors de la caméra de navigation. La [comparaison technique et l’étude de reconnaissance visuelle](docs/SOURCES.md) expliquent les autres pistes et leurs limites.

## Vérification ciblée

Depuis PowerShell à la racine du dépôt :

```powershell
npm.cmd --prefix TD5/tests ci
npm.cmd --prefix TD5/tests run test:finalisation
```

`test:finalisation` regroupe les tests unitaires de navigation/route/caméra et les scénarios Playwright essentiels, les transitions de ressources, les quatre vues MapLibre avec simulation du trajet calculé, puis le monument sur mobile et ordinateur. Les réponses API et positions Playwright sont simulées; la carte vectorielle/les styles qui ne sont pas interceptés sont chargés réellement. Aucun de ces essais ne remplace un test de téléphone physique.

Pour rejouer seulement les interfaces vocales simulées : `npm.cmd --prefix TD5/tests run test:voix` teste la transcription et le choix manuel; `node TD5/tests/recette-annonces-visuelle.mjs` teste le bouton d’annonces et la synthèse après calcul d’un itinéraire; `node --test TD5/tests/annonces.test.mjs` vérifie les répétitions et l’annulation. Ces parcours interceptent les API et ne testent ni le microphone ni la sortie audio réels.

Le lanceur sert l’application sous le chemin de projet `/r506-multimedia/TD5/`, démarre un serveur HTTP local sur un port libre, lance le navigateur, puis ferme le serveur. Cela contrôle les références relatives utilisées par GitHub Pages sans modifier l’index racine. Aucune fenêtre de serveur séparée ne reste à lancer.

Sous Windows, le lanceur utilise Chrome s’il est installé. Sinon, installez Chromium avec `npx playwright install chromium`. Sur macOS et Linux, cette installation de Chromium est requise.

La recette Playwright utilise des réponses IGN et OSRM fictives, des tuiles interceptées et une position simulée. Elle ne sollicite pas les services publics en charge répétée et ne prouve pas le fonctionnement des capteurs ou de la caméra d’un téléphone. Les commandes et preuves sont dans VALIDATION.md et docs/COMMANDES.md.

Les anciens parcours avancés restent disponibles pour un travail ultérieur, mais ne font pas partie de cette recette minimale.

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
