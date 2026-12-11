# Changements TD5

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
