# Changements TD5

## Guide de démarrage pas à pas — 15 décembre 2026

- Remplacement de l’aide trop brève par un guide repliable qui explique le choix de la destination, la différence entre afficher sa position GPS et l’ajouter comme départ, le départ manuel, le calcul et l’agrandissement de la carte.
- Le message après refus GPS indique maintenant les réglages à vérifier et l’action à réessayer. Le guide est aussi contrôlé à l’ouverture sur téléphone et en cas de refus simulé.
- Émulation Chromium réussie sur 320×568, 390×844 et 844×390. Pas d’essai physique de cette version sur S25.

## Carte agrandie sur téléphone — 15 décembre 2026

- Ajout d’un bouton dans la carte pour masquer temporairement la recherche et les panneaux, agrandir le plan à environ 88 % de la hauteur visible, puis revenir à la disposition précédente. Échap permet aussi de quitter ce mode.
- Le redimensionnement est pris en charge par Leaflet et MapLibre; le test confirme que le tracé reste visible et que l’agrandissement ne recalcule pas l’itinéraire.
- Playwright Chromium vérifie 320×568, 390×844 et 844×390, puis le cycle d’agrandissement/réduction avec Leaflet et MapLibre. Émulation uniquement, sans validation physique sur S25.

## Simplification mobile et état de publication — 15 décembre 2026

- L’écran de navigation donne la priorité à la recherche, à la carte et aux commandes GPS; l’aide est compacte, les options GPS secondaires et les détails de route sont repliés ou masqués tant qu’ils ne sont pas utiles.
- Sur téléphone, écran tactile ou connexion économe, le plan Leaflet est choisi par défaut. MapLibre et ses quatre vues sont conservés sur grand écran et pour les contrôles explicites.
- La boussole et la vue AR sont signalées « en préparation » et désactivées dans l’interface; aucun capteur, flux caméra ou moteur Babylon.js n’est démarré.
- Recettes Chromium locales : 19 tests unitaires, parcours GPS/recherche/routage, trois formats responsive et régression MapLibre/quatre vues réussis. L’inspection Pages révèle que l’ancienne interface est toujours publiée : recherche à y=352 px et carte à y=835 px en 390×844, contre y=58 px et y=113 px localement. Les changements restent locaux, sans commit ni push.
- Les tuiles des captures responsive sont simulées; un contrôle sur appareil physique et une publication autorisée restent nécessaires.

## Ajustements responsive téléphone — 13 décembre 2026

- Le guide démarre replié afin de garder la recherche visible sans défilement sur les formats portrait contrôlés.
- À 320 px, l’en-tête et les boutons de recherche s’adaptent sans débordement horizontal; les commandes actives contrôlées offrent au moins 44 px de hauteur de cible.
- En paysage court (844 × 390), les marges diminuent et la carte apparaît en tête du panneau; la recette mesure 160 px de carte visibles. La recherche reste juste sous la fenêtre et s’atteint par défilement.
- Recette Playwright Chromium dédiée : 320 × 568, 390 × 844 et 844 × 390; captures relues, aucun débordement ni erreur JavaScript. C’est une émulation navigateur, pas un essai sur téléphone physique.

## Stabilisation fonctionnelle et cartographie — 13 décembre 2026

- Les consignes textuelles des étapes OSRM s’affichent à côté de la géométrie, de la distance et de la durée estimée.
- « Simuler un trajet » est utilisable normalement : elle suit d’abord la route calculée, sinon choisit la fixture de Nice en l’annonçant. La vitesse de base est 1,3 m/s; pause/reprise, replay et multiplicateurs ×1/×2/×5/×10 sont accessibles. Quitter restaure la route préparée et laisse les capteurs arrêtés.
- Le guide explique les actions et prérequis. Les vues IGN préviennent que des tuiles peuvent manquer. Les captures P0 ajoutent les quatre fonds à Nice sur bureau et émulation mobile; satellite/hybride restent expérimentaux malgré des images visibles.
- La page monument est en deux colonnes sur bureau et empilée sur mobile; la carte et le GLB restent indépendants.
- Recette `test:finalisation` : 19/19 tests Node, parcours Playwright essentiel, transitions, quatre vues/simulation et monument bureau/mobile; services IGN/routed-foot contrôlés séparément à faible volume. Pas de commit ni push.

## Stabilisation simplifiée précédente — 13 décembre 2026 (historique)

- L’itinéraire affiché se limite à sa géométrie, sa distance et sa durée estimée; le panneau de virages détaillés est retiré.
- Le guide annonce les états disponibles, expérimentaux et en préparation. La démonstration avancée est désactivée en usage normal et son module est chargé à la demande dans les tests uniquement.
- Les fonds MapLibre non confirmés partout restent expérimentaux; en repli Leaflet, seul le plan est sélectionnable.
- Recette ciblée : 19 tests Node et parcours Playwright mobile passent; la fermeture et la libération caméra/Babylon restent vérifiées.

## Stabilisation cartographique et étapes — 13 décembre 2026

- Le départ, jusqu’à trois étapes intermédiaires et la destination peuvent être choisis séparément. Le trajet piéton complet est recalculé après ajout d’un arrêt lorsque le trajet était déjà calculé.
- La géométrie OSRM utilisée par la progression GPS est séparée des consignes textuelles OSRM. La simulation suit désormais les 115 sommets de son itinéraire piéton local.
- Le recadrage mobile réserve l’espace aux commandes et à l’attribution; la route garde son trait à halo pendant le zoom et les bascules de fond. Les quatre vues restent accessibles en simulation.
- La page monument ajoute une carte du repère Tour Eiffel et un lien vers la destination dans AR Navigator. Le lien ne demande pas le GPS et le calcul piéton attend un départ. Le modèle reste illustratif.
- Recette consolidée après corrections : 23/23 tests Node, 10/10 mutations, parcours navigateur et carte multi-étapes/zoom réussis. Une réserve de chargement des tuiles satellite/hybride est observée au P0 Paris et documentée; le P0 Nice est complètement chargé. Aucun commit ni push dans cette série.

## Consolidation des tests et livraison — 11 décembre 2026

- `npm test` lance maintenant en une commande les tests unitaires, le fuzz à graine fixe, dix mutations temporaires, les parcours Playwright, les tests 3D avec le GLB, les cas de chargement GLB retardé et les transitions entre pages.
- Le runner générique `tests/mutation-runner.mjs` fonctionne sans chemin personnel. Il compte seulement les `AssertionError` comme mutants détectés; les exceptions et échecs de processus font échouer la suite. Des probes valident cette séparation.
- Le test consolidé a identifié une coquille dans l’agrégation du score de mutations. Correction suivie d’un test ciblé du runner : 10/10 mutations détectées. La recette consolidée, demandée une seule fois, n’a pas été relancée.
- Correctifs mathématiques et de rendu 3D de la campagne ciblée inclus dans la publication autorisée; preuve de publication Pages par comparaison SHA-256 conservée avec les résultats de cette livraison.

## Audit et enrichissements — 11 décembre 2026

- Annonces SpeechSynthesis activables séparément; états annoncés une seule fois à l’entrée, audio obsolète annulé, aucun guidage de virage généré.
- Caméra arrière simulée puis testée sur événements différés; arrêt de la vidéo après fin de piste, reprise de la caméra au retour au premier plan, protection contre les réponses périmées, un moteur/boucle par ouverture.
- Actualisation périodique arrêtée lorsque l’onglet est masqué; mode démo mis en pause et laissé en pause au retour.
- Ajout du prototype indépendant `monuments.html` : recherche locale bornée à la Tour Eiffel, GLB stylisé CC0 1.0, contrôles rotation/zoom, licence et provenance intégrées.
- Suite avancée : 500 fixes, timestamps périmés, destination remplacée pendant une réponse lente, cycles caméra, orientation paysage, changement de visibilité, perte/restauration WebGL, fin de piste, fermeture en cours d’initialisation et vrai chargement du GLB.
- Matrice navigateur Chromium/Firefox/WebKit, mesures de ressources et du heap JS sous Chromium headless, analyse d’accessibilité et étude TensorFlow.js/ml5/POI.
- Limite de publication : ces ajouts locaux ne sont pas publiés par le présent travail; aucun commit/push n’est fait sans autorisation.

## Correctifs vocaux et GPS — 11 décembre 2026

- Les callbacks d’une reconnaissance vocale remplacée sont ignorés; la fin tardive d’une ancienne écoute ne peut plus réinitialiser une nouvelle session.
- Une confirmation GPS expire après 15 secondes. Le seuil est une limite applicative, pas une fréquence garantie par le navigateur. Les fixes invalides, horodatages incohérents, erreurs et arrêts/redémarrages du suivi effacent la confirmation en attente.
- Ajout de tests de régression unitaires et Playwright pour les deux anomalies.
- Validation complète `TD5-20261211-SUITE-09` : 9/9 tests unitaires et 10 groupes Playwright réussis. Les deux suites précédentes arrêtées provenaient de timestamps GPS dupliqués par le simulateur Playwright; le simulateur est désormais déterministe.

## Poursuite de l’application — 11 décembre 2026

- Confirmation GPS sur mesures distinctes pour le retour en arrière et les grands sauts; choix du segment de route rendu plus stable aux croisements.
- Avertissement quand le dernier point du trajet piéton calculé n’atteint pas exactement la destination; aucune arrivée n’est annoncée sur le seul segment non routé.
- Rotation Babylon extraite en fonction testable; cap caméra rejeté si les données d’orientation ne permettent pas une projection horizontale fiable.
- Recherche vocale française facultative, avec retour texte, résultats IGN sélectionnables, erreurs de permission et absence de l’API gérées. Les requêtes IGN couvrent les adresses et l’index `poi` des lieux nommés, ce qui permet notamment de proposer la Tour Eiffel. Audio/transcription non journalisés; la notice informe du traitement possible par un service distant du navigateur.
- Diagnostics enrichis : âge GPS, disponibilité des API, reconnaissance vocale, services et état courant; logs bornés et expurgés.
- Couverture Playwright étendue aux corrections et aux nouveaux cas.
- Étude de faisabilité des modèles de monuments 3D ajoutée à `docs/SOURCES.md`; aucun asset de licence incertaine n’est intégré.

## Recherche mobile et catalogue 3D local — 15 décembre 2026

- Bouton microphone SVG placé à côté du champ de recherche; la transcription reconnue s’affiche dans le champ et le statut avant le choix manuel d’un résultat IGN. Les traces ne contiennent toujours pas le texte de la transcription.
- Sélecteur de fond rapproché de la carte. Sur les téléphones en mode Leaflet, seul le plan est sélectionnable et la limite est expliquée.
- Ajout des modèles CC0 Colisée, pyramide stylisée et Tour de Pise au catalogue local, en plus de la Tour Eiffel. Les GLB ne sont chargés qu’au choix du modèle; la recherche reste limitée au catalogue.
- Disposition compacte pour les écrans tactiles en paysage court : recherche et commandes GPS à gauche, carte à droite.
- Tests ciblés vocaux, monument, essentiel et responsive passés après corrections de leurs assertions et de la mise en page. Les changements sont locaux et ne sont pas publiés.

## Sélecteur de carte et commande vocale sur mobile — 15 décembre 2026

- Le microphone reste dans la barre de recherche, entre le champ et le bouton « Rechercher », avec une cible tactile d’au moins 44 px.
- En mode Leaflet, le menu posé sur la carte propose Plan OSM, Satellite IGN et Relief IGN. Le relief IGN est la couche `ELEVATION.SLOPES`, dont les métadonnées officielles la nomment « Relief du terrain (MNT BD ALTI®) ».
- Le menu est à droite des boutons de zoom, y compris à 320×568 et en paysage 844×390. Les fonds IGN sont signalés comme disponibles en France métropolitaine; le Plan OSM reste visible sous le relief.
- Une unique géométrie d’itinéraire est conservée pendant le changement de fond; aucun nouveau calcul de route n’est demandé.
- Sources et requêtes réelles sont documentées dans `docs/SOURCES.md` et `docs/COMMANDES.md`. Cette amélioration est locale; aucune publication n’a été faite.
