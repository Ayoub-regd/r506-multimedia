# Changements TD5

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
