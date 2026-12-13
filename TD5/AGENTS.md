# Consignes permanentes — TD5 AR Navigator

## Périmètre et priorités

- Modifier uniquement `TD5/`. Ne pas toucher TD1 à TD4 ni les fichiers racine.
- Priorité : conserver le GPS, la carte, le géocodage IGN, le routage piéton et la réalité augmentée opérationnels. Garder HTML, CSS et JavaScript natifs et les bibliothèques déjà présentes.
- Pour un itinéraire, la géométrie piétonne retournée par FOSSGIS `routed-foot`, la distance et la durée suffisent. Les étapes détaillées et le guidage avancé sont facultatifs.
- Garder MapLibre et ses vues seulement si leur fonctionnement reste acceptable; signaler les vues incomplètes comme expérimentales ou les désactiver avec une explication. Leaflet reste le repli possible. Ne pas compromettre GPS, orientation ou AR pour une migration cartographique.
- Garder la simulation et le prototype de monument seulement tant qu’ils restent simples, isolés et stables. Une option désactivée ne doit déclencher ni requêtes ni activité en arrière-plan; ne jamais laisser de bouton sans effet ni explication.
- Ne pas ajouter de fonctionnalités facultatives, algorithmes complexes ou dépendances sans nécessité vérifiée. Corriger les défauts reproduits; ne pas remanier du code fonctionnel pour des raisons stylistiques.

## Vérification et documentation

- Avant d’agir, lire l’état Git, les journaux et les tests existants. Lancer les vérifications essentielles ciblées et éviter les campagnes déjà réussies sans changement pertinent.
- Les 23 tâches de contrôle restent une référence : marquer `NON APPLICABLE` les exigences hors périmètre et justifier chaque statut. Distinguer vérifications réelles, simulées et essais physiques.
- Pour les opérations importantes, consigner commande, entrées, stdout, stderr, code de sortie, erreurs, corrections et preuve dans les documents existants. Garder les sorties brutes dans `logs/raw/`, exclu du paquet partagé.
- Ne pas publier de secrets, adresses personnelles, positions d’utilisateur, transcriptions ni URL signées. Vérifier les licences et attributions des données et modèles.
- Avant une archive, vérifier le périmètre, les secrets, fichiers temporaires et dépendances, puis extraire le ZIP et contrôler son manifeste d’empreintes.
- Aucun commit ni push sans autorisation explicite. Aucun essai simulé ne prouve le fonctionnement sur un smartphone physique.
