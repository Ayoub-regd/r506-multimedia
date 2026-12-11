# TD5 — AR Navigator

- Limiter toute modification au dossier TD5. Les TD1 à TD4 servent de références en lecture seule.
- Utiliser HTML, CSS et JavaScript natifs. Garder le code simple et explicable à l’oral.
- Fournir dans l’application une aide visible qui explique l’ordre des actions, le rôle des boutons et leurs prérequis.
- Poursuivre les phases autorisées en autonomie, sans demander une validation à chaque étape. Signaler uniquement un blocage nécessitant réellement une intervention humaine.
- Traiter la démonstration comme une simulation du parcours d’interface, jamais comme une validation du GPS, du compas ou de la caméra d’un smartphone réel.
- La reconnaissance vocale et les annonces SpeechSynthesis sont facultatives. Signaler que le navigateur peut transmettre l’audio, préserver les solutions textuelles et ignorer tous les callbacks de sessions remplacées. Le prototype 3D de la Tour Eiffel est isolé dans `monuments.html`; conserver le catalogue borné et vérifier toute nouvelle provenance/licence avant d’ajouter un asset.
- Ne modifier l’index et le README racine que si la tâche le demande explicitement; leurs liens TD5 existent déjà.
- Utiliser IGN pour la recherche et FOSSGIS `routed-foot` pour le calcul explicite des itinéraires. Respecter les limites des services publics.
- Garder les adresses, les coordonnées et les URL complètes hors des journaux de diagnostic.
- Cibler GitHub Pages en HTTPS, sans serveur personnel ni service payant.
- Consulter les documentations officielles en cas d’incertitude et respecter les conditions d’usage des services.
- Indiquer les tests réellement exécutés, leur environnement, leurs résultats et les cas qui restent à vérifier.
- Obtenir une autorisation explicite avant tout commit, push ou changement des réglages de publication.

## Méthode de poursuite

- Avant toute modification, vérifier le dépôt, lire le code et les tests existants. Pour chaque étape importante, expliquer brièvement l’objectif, le problème, les options et le choix retenu; nommer les fichiers touchés; exécuter les vérifications utiles et documenter les résultats observés.
- Ne pas attendre une validation humaine pour les petites opérations déjà autorisées. S’arrêter seulement pour une décision importante, une autorisation externe absente ou un blocage réellement indépendant du travail local.
- Tenir `docs/JOURNAL.md`, `docs/SOURCES.md`, `docs/COMMANDES.md`, `docs/AUDIT.md`, `docs/ETAT_PROJET.md`, `CHANGELOG.md` et `VALIDATION.md` à jour sans dupliquer leur contenu.
- Pour toute commande importante, consigner l’heure locale, l’identifiant, la commande exacte, stdout, stderr, code de sortie et interprétation. Conserver les sorties brutes utiles dans `logs/raw/`, qui doit rester ignoré par Git. Ne jamais reconstituer des sorties historiques indisponibles.
- Ne jamais journaliser de requête complète, adresse, coordonnée GPS, audio, clé ou donnée personnelle. Vérifier les documents et l’archive avant publication; exclure dépendances, caches, binaires temporaires et logs bruts.
- Pour une anomalie, ajouter d’abord un test qui la reproduit, conserver le résultat d’échec, corriger la cause puis relancer le test concerné et la suite pertinente. Si l’échec vient du test ou de sa simulation, l’indiquer clairement sans l’attribuer au produit. Distinguer tests unitaires, navigateur simulé, appels réels de services et essais physiques.
- Associer chaque callback vocal à l’instance active et ignorer tout événement d’une session remplacée. Limiter les confirmations GPS à 15 secondes et les réinitialiser à l’arrêt, au redémarrage, à l’erreur ou à la mesure inutilisable.
- Appliquer les changements d’interface avec la plus petite modification utile et vérifier l’affichage responsive ainsi qu’au moins un parcours navigateur. Une simulation n’est jamais une preuve de GPS, boussole ou caméra réels.
- Pour une recherche vocale, conserver les résultats sélectionnables, ne pas écrire la transcription dans les logs et fournir une solution clavier. Pour tout modèle 3D, vérifier la licence du fichier lui-même et citer sa provenance; ne jamais embarquer un asset aux droits incertains.
- Ne jamais créer de commit, pousser vers `origin` ou modifier les réglages GitHub Pages sans autorisation explicite couvrant la série en cours. Les autorisations antérieures ne sont pas réutilisables pour les séries ultérieures.
