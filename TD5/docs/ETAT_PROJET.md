# État du projet

**Base de cette série :** `823a552ae9392f78bb964a43bcdf69d0ddf0213c` sur `main`.

**Publication antérieure (preuve historique) :** les anciennes réponses HTTP 200 ne servent pas de preuve pour les nouveaux fichiers.

**Série actuelle publiée :** le commit `098948fc3a4e76e182cb9a32741961cff0daaf34` est poussé sur `origin/main`. GitHub Pages sert `monuments.html`, `monuments.js` et le GLB en HTTP 200; leurs empreintes SHA-256 distantes sont identiques aux fichiers du commit. Voir `VALIDATION.md` et `COMMANDES.md` pour les preuves détaillées.

**Travail de cette série :** protection des sessions vocales obsolètes, expiration des confirmations GPS, annonces de navigation opt-in, reprise et libération fiables du flux caméra, arrêt des minuteries en arrière-plan, prototype de la Tour Eiffel 3D isolé, tests avancés, audit et étude documentée de reconnaissance visuelle. Le périmètre de code est `TD5/`; TD1–TD4 et les fichiers racine restent inchangés.

**Validation :** recette finale locale réussie : 15 tests unitaires, 10 groupes de parcours Playwright et 8 groupes avancés. Matrice Chromium/Firefox/WebKit également exécutée; voir `../VALIDATION.md` pour les résultats, mesures et le diagnostic ciblé WebKit.

**Archives Drive :** les archives datées sont conservées dans le [dossier Drive TD5](https://drive.google.com/drive/folders/1GRDcru-4RHSE3CZDLpsY88P3ivOmrrCI). Ce document ne s’auto-référence pas; le nom, l’URL et le SHA-256 de la nouvelle archive sont communiqués séparément après vérification.

**Limites ouvertes :** vérifier GPS, capteurs, caméra arrière, reconnaissance vocale et annonces audio sur smartphones réels, ainsi que mémoire GPU, fluidité et chauffe. Le modèle 3D présent est uniquement la Tour Eiffel stylisée sous CC0, sans ancrage AR; la reconnaissance visuelle n’est qu’une étude.
