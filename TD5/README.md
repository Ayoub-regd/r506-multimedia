# AR Navigator — TD5

Application web pédagogique de navigation piétonne pour le BUT3 Informatique, R506. Le parcours principal regroupe la recherche IGN, la carte, le GPS et le calcul piéton OSRM/FOSSGIS. Le trajet affiche sa géométrie, sa distance et sa durée. Les points et les étapes n’apparaissent qu’après la préparation d’un trajet et restent repliés sous la carte. Sur les écrans tactiles et les connexions économes, l’application choisit le plan 2D Leaflet pour réduire les ressources cartographiques. Dans ce mode, les vues non disponibles sont masquées et expliquées dans « Options ». MapLibre et ses fonds restent disponibles sur ordinateur. La boussole et la vue caméra avec flèche 3D sont **expérimentales** et démarrent seulement après un clic. Le S25 a confirmé l’ouverture/fermeture de la caméra et la réception d’un événement d’orientation; le sens précis de la flèche pendant une rotation physique reste à confirmer.

**Accès public :** https://ayoub-regd.github.io/r506-multimedia/TD5/. Garder cette adresse en HTTPS pour que le navigateur puisse demander les permissions GPS, caméra et capteurs. L’état vérifié de la publication et les résultats des essais sont consignés dans `VALIDATION.md`.

## Lancement

Ouvrir PowerShell à la racine du dépôt puis lancer :

```powershell
npx --yes http-server@14.1.1 TD5 -a 127.0.0.1 -p 8765 -c-1
```

Ouvrir http://127.0.0.1:8765/. Node.js sert uniquement les fichiers pendant les tests locaux. Sur un smartphone, utiliser la page publiée en HTTPS pour tester les permissions. Une adresse HTTP du réseau local ne fournit généralement pas le contexte sécurisé requis.

## Utilisation

L’aide compacte de l’en-tête est repliée au démarrage. La recherche, la carte et les deux actions principales tiennent dans le premier écran en mode portrait courant. Les commandes GPS secondaires apparaissent après activation du GPS dans « Options GPS ». Les volets de points et d’étapes restent cachés tant qu’il n’y a pas de trajet, puis s’ouvrent séparément sous la carte. Les options vocales, la simulation et les fonds expérimentaux sont regroupés dans « Options ».

1. Recherchez un lieu et choisissez un résultat. Le menu indique si le point est le départ, l’étape ou la destination.
2. Pour utiliser le téléphone comme départ, touchez « Ma position » et acceptez la permission GPS. « Options GPS » donne accès au recentrage et à la sélection explicite de la position comme départ. Vous pouvez aussi choisir manuellement un départ sur la carte ou par recherche.
3. Touchez « Calculer l’itinéraire ». Le plan affiche le tracé piéton, la distance et la durée estimée. Ouvrez « Points du trajet » ou « Étapes détaillées » seulement si vous en avez besoin.
4. Après le calcul du trajet, ouvrez « Options », puis « AR et boussole ». Touchez « Activer la boussole » pour démarrer les capteurs. Touchez « Ouvrir la caméra et la flèche 3D » et acceptez l’accès caméra pour afficher la vue. Fermez-la avec « Fermer » pour libérer la caméra. La flèche indique une direction relative et n’est pas fixée aux objets du monde réel. Si un capteur ou la caméra est refusé ou indisponible, le trajet sur la carte reste utilisable. La recherche vocale, les annonces, la simulation et les fonds non standard sont également dans « Options ».

Pendant une simulation, le champ de recherche est verrouillé et un bandeau sous la carte permet de quitter immédiatement ce mode. La simulation ne démarre pas le GPS.

**État des fonctions :** recherche IGN, carte en plan, choix manuel, géolocalisation et calcul piéton avec distance/durée sont disponibles sous réserve des services et des permissions du navigateur. Le plan tactile utilise Leaflet. MapLibre est testée séparément sur grands écrans. La boussole, la vue caméra/3D, la progression GPS détaillée, la reconnaissance vocale, les annonces, la simulation, les vues non standard et le prototype Tour Eiffel restent expérimentaux. L’AR n’est pas un ancrage géographique précis. Caméra, capteurs, micro et audio ne démarrent qu’après un clic explicite; leur disponibilité dépend du navigateur et des permissions.

Ouvrir **Diagnostic** pour consulter les états du GPS, des capteurs et des services. L’historique conserve 100 événements au maximum et le panneau en affiche les 20 derniers. La copie inclut l’historique sans adresses, coordonnées, flux vidéo ni URL de requête. La case de journalisation coupe les traces de l’application et efface l’historique local en mémoire. Les messages du navigateur et des bibliothèques restent visibles dans leurs outils.

La reconnaissance vocale dépend du navigateur. Celui-ci peut traiter l’audio localement ou l’envoyer à son propre service; l’application n’enregistre ni l’audio ni la transcription dans ses logs. Après reconnaissance, le texte est envoyé à IGN pour géocodage. La destination n’est jamais choisie automatiquement.

## Calculs et limites

- La boussole et la vue caméra avec flèche Babylon.js sont accessibles dans « Options » après un clic. La flèche représente la direction vers la cible du guidage; elle n’est ni géoréférencée ni attachée au décor. La compatibilité et le sens de rotation doivent être vérifiés sur le téléphone utilisé; le plan 2D reste le mode de repli.
- Le navigateur fournit la position GPS, qui peut provenir de plusieurs sources selon l’appareil. Après 20 secondes, ou si la précision annoncée est supérieure à 60 m, le guidage attend une meilleure mesure. L’arrivée est indicative à 20 m de la destination avec une précision d’au plus 25 m. Pour un trajet actif, il doit également rester au plus 25 m sur le tracé et l’utilisateur doit être à proximité de celui-ci.
- Le progrès le long de la route est une estimation locale. Une forte dérive GPS, un retour en arrière, une longue interruption, des rues parallèles ou une route comportant des boucles peuvent nécessiter un recalcul manuel. Les données cartographiques et la praticabilité réelle des passages doivent être vérifiées sur place.
- Le guidage confirme une mesure cohérente avant d’accepter un retour important ou un saut GPS. Si le tracé OSRM s’arrête à plus de 15 m de la destination, l’application signale le dernier écart à vol d’oiseau et ne le présente pas comme un chemin piéton calculé.
- IGN reçoit le texte de la recherche. FOSSGIS reçoit les coordonnées de départ et d’arrivée lors d’un calcul demandé. OSM reçoit les requêtes de tuiles de la zone affichée. Les services publics peuvent être indisponibles ou limiter les appels. La recherche et le routage sont déclenchés par une action explicite; le GPS ne déclenche aucun nouveau calcul.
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

La page indépendante [Monuments en 3D](monuments.html) contient un prototype limité à la Tour Eiffel. Sa recherche porte sur le catalogue local du modèle, elle ne consulte pas un catalogue mondial. Le repère utilise des coordonnées fixes du prototype, sans géocodage IGN. Un lien transmet cette destination à la navigation; aucun départ ni GPS n’est choisi automatiquement. Le modèle GLB stylisé de 1,59 Mo, sous licence CC0 1.0, peut tourner et zoomer. Il est illustratif, non géoréférencé et non exact. Le modèle reste hors de la caméra de navigation. La [comparaison technique et l’étude de reconnaissance visuelle](docs/SOURCES.md) expliquent les autres pistes et leurs limites.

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

La recette essentielle peut être complétée par `node TD5/tests/lancer.mjs --avance`, qui simule les mesures GPS répétées, un changement de destination pendant le routage, la sortie de simulation, l’activation AR après clic et la libération caméra, ainsi que le chargement du modèle local. `node TD5/tests/responsive-visuel.mjs` vérifie les formats 320×568, 390×844 et 844×390. Ces essais utilisent Chromium et ne remplacent pas les vérifications physiques de l’orientation.

## Publication GitHub Pages

L’URL publique est https://ayoub-regd.github.io/r506-multimedia/TD5/. Publication confirmée pour le commit `634b1f946b88011131f66a8a91f003224c35dac1` par le workflow [GitHub Pages](https://github.com/Ayoub-regd/r506-multimedia/actions/runs/49519168600). `index.html`, `navigator.css`, `app.js` et `carte.mjs` répondent HTTP 200 et leurs octets correspondent exactement aux fichiers du commit. Le parcours essentiel public passe en Chromium à 390×844; GPS, IGN et OSRM y sont simulés. L’index et le README racine, inchangés, contiennent les liens TD5.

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
