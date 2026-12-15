# Consignes permanentes — TD5 AR Navigator

## Périmètre et priorités

- Modifier uniquement `TD5/`. Ne pas toucher TD1 à TD4 ni les fichiers racine.
- Priorité : conserver le GPS, la carte, le géocodage IGN et le routage piéton opérationnels. La boussole et l’AR sont expérimentales et disponibles uniquement après un clic explicite. Demander les permissions de caméra ou capteur seulement à ce moment; ne pas lancer de caméra, de capteur ou de rendu Babylon.js automatiquement. La fermeture de la vue AR doit arrêter le flux caméra et libérer le rendu. La flèche reste une indication non ancrée dans le décor. Si un essai sur appareil révèle une panne, désactiver proprement la fonction avec une explication sans perturber le GPS ni la carte. Garder HTML, CSS et JavaScript natifs et les bibliothèques déjà présentes.
- Pour un itinéraire, la géométrie piétonne retournée par FOSSGIS `routed-foot`, la distance et la durée suffisent. Les étapes détaillées et le guidage avancé sont facultatifs.
- Garder MapLibre et ses vues seulement si leur fonctionnement reste acceptable; signaler les vues incomplètes comme expérimentales ou les désactiver avec une explication. Leaflet reste le repli possible. Ne pas compromettre GPS, orientation ou AR pour une migration cartographique.
- Sur écran tactile ou connexion économe, préférer le plan 2D Leaflet; conserver MapLibre sur grand écran et comme choix explicite de test. L’écran portrait initial doit montrer la recherche, la carte et les actions principales. Masquer les volets de trajet vides, garder les détails fermés et viser des commandes tactiles d’au moins 44 px.
- Garder la simulation et le prototype de monument seulement tant qu’ils restent simples, isolés et stables. Une option désactivée ne doit déclencher ni requêtes ni activité en arrière-plan; ne jamais laisser de bouton sans effet ni explication.
- Ne pas ajouter de fonctionnalités facultatives, algorithmes complexes ou dépendances sans nécessité vérifiée. Corriger les défauts reproduits; ne pas remanier du code fonctionnel pour des raisons stylistiques.

## Vérification et documentation

- Avant d’agir, lire l’état Git, les journaux et les tests existants. Lancer les vérifications essentielles ciblées et éviter les campagnes déjà réussies sans changement pertinent.
- Après une modification responsive, contrôler au minimum 320×568, 390×844 et 844×390; vérifier que le sélecteur, la recherche et les commandes ne se chevauchent pas ou ne se coupent pas.
- Les 23 tâches de contrôle restent une référence : marquer `NON APPLICABLE` les exigences hors périmètre et justifier chaque statut. Distinguer vérifications réelles, simulées et essais physiques.
- Pour les opérations importantes, consigner commande, entrées, stdout, stderr, code de sortie, erreurs, corrections et preuve dans les documents existants. Garder les sorties brutes dans `logs/raw/`, exclu du paquet partagé.
- Ne pas publier de secrets, adresses personnelles, positions d’utilisateur, transcriptions ni URL signées. Vérifier les licences et attributions des données et modèles.
- Avant une archive, vérifier le périmètre, les secrets, fichiers temporaires et dépendances, puis extraire le ZIP et contrôler son manifeste d’empreintes.
- Aucun commit ni push sans autorisation explicite. Aucun essai simulé ne prouve le fonctionnement sur un smartphone physique.
