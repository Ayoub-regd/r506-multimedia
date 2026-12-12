# État du projet

## État vérifié à la clôture — 12 décembre 2026

Révision : ea32744a1b79e45b4fb83de25266623586345eb7; main et origin/main sont alignées. GitHub Pages sert dix ressources dont les SHA-256 correspondent aux fichiers locaux, et son parcours Playwright passe. Unitaires/fuzz : 16/16; mutations : 10/10; suites navigateur, 3D, transitions et matrice : code 0.

Deux appels publics ponctuels ont réussi (IGN et routed-foot). Ils ne garantissent pas la disponibilité permanente. Les tests de permissions, GPS, capteurs, voix et caméra sont des simulations Playwright; il reste à les essayer physiquement sur Android/iOS.

L’archive 10 déjà présente dans le dossier Drive est remplacée en place; identifiant conservé : 1Y6VcrYBH7h6y2GWWg1C7IrdOmhQ0J5gh. Le hash final du ZIP est communiqué hors de son contenu pour éviter une empreinte autoréférentielle. Les preuves et limites sont dans VALIDATION.md, les commandes/sorties/code dans docs/COMMANDES.md et la chronologie dans docs/JOURNAL.md.

**Base de cette série :** `823a552ae9392f78bb964a43bcdf69d0ddf0213c` sur `main`.

**Publication antérieure (preuve historique) :** les anciennes réponses HTTP 200 ne servent pas de preuve pour les nouveaux fichiers.

**Série actuelle publiée :** le commit `098948fc3a4e76e182cb9a32741961cff0daaf34` est poussé sur `origin/main`. GitHub Pages sert `monuments.html`, `monuments.js` et le GLB en HTTP 200; leurs empreintes SHA-256 distantes sont identiques aux fichiers du commit. Voir `VALIDATION.md` et `COMMANDES.md` pour les preuves détaillées.

**Travail de cette série :** protection des sessions vocales obsolètes, expiration des confirmations GPS, annonces de navigation opt-in, reprise et libération fiables du flux caméra, arrêt des minuteries en arrière-plan, prototype de la Tour Eiffel 3D isolé, tests avancés, audit et étude documentée de reconnaissance visuelle. Le périmètre de code est `TD5/`; TD1–TD4 et les fichiers racine restent inchangés.

**Validation :** recette finale locale réussie : 15 tests unitaires, 10 groupes de parcours Playwright et 8 groupes avancés. Matrice Chromium/Firefox/WebKit également exécutée; voir `../VALIDATION.md` pour les résultats, mesures et le diagnostic ciblé WebKit.

**Archives Drive :** les archives datées sont conservées dans le [dossier Drive TD5](https://drive.google.com/drive/folders/1GRDcru-4RHSE3CZDLpsY88P3ivOmrrCI). Ce document ne s’auto-référence pas; le nom, l’URL et le SHA-256 de la nouvelle archive sont communiqués séparément après vérification.

**Limites ouvertes :** vérifier GPS, capteurs, caméra arrière, reconnaissance vocale et annonces audio sur smartphones réels, ainsi que mémoire GPU, fluidité et chauffe. Le modèle 3D présent est uniquement la Tour Eiffel stylisée sous CC0, sans ancrage AR; la reconnaissance visuelle n’est qu’une étude.

## Campagne ciblée postérieure — 11 décembre 2026

La recette de la version GitHub Pages est passée (10 groupes); les réponses IGN/OSRM et les capteurs y étaient simulés. Dans le travail local basé sur `5aa76fcd0212624ed8d0a94772ee5be893858b8a`, deux défauts reproduits ont été corrigés : reprise de boucle sans modèle lors du retour sur l’onglet monuments, et dépassement numérique du calcul d’angle pour des caps finis extrêmes. Les tests de régression passent; fuzz 10 000 entrées : 13/13; mutations : 10/10 détectées. Les cas malformés/XSS/anonymisation, transitions arrière et parcours clavier/captures sont aussi validés. Voir `VALIDATION.md` et `docs/COMMANDES.md`.

Au terme de la campagne ciblée précédente, les correctifs étaient encore locaux et l’archive 10 contenait les preuves de cette campagne : [ouvrir l’archive 10](https://drive.google.com/file/d/1Y6VcrYBH7h6y2GWWg1C7IrdOmhQ0J5gh/view?usp=drivesdk). Le statut de livraison courant est documenté ci-dessous.

## Livraison consolidée

La commande `npm.cmd --prefix TD5/tests test` couvre unitaires, fuzz, mutations, parcours navigateur standard/avancé, test 3D complet et ciblé ainsi que transitions. Les résultats exacts et la correction du calcul de score du runner sont dans `docs/COMMANDES.md` et `docs/JOURNAL.md`. La vérification finale du commit publié, des réponses GitHub Pages et de leurs empreintes SHA-256 est conservée dans l’archive de livraison du dossier Drive TD5. Les coordonnées, APIs et périphériques de la recette sont simulés; seules les bibliothèques CDN et le modèle local sont chargés réellement.

## Correctifs caméra du 12 décembre 2026

Les deux anomalies caméra reproduites par l’audit indépendant sont corrigées dans `ar.js` : le cycle de vie du listener de visibilité est maintenant lié à la session caméra, et une lecture vidéo obsolète ne peut plus détacher le flux courant. Deux régressions permanentes couvrent ces cas. Le script indépendant inchangé donne `DEFECTS=0`, et la recette consolidée exécutée une fois après correction passe avec 18/18 tests et code 0. L’extrait avant/après publiable est dans `docs/preuves/TD5-20261212-CAMERA-REGRESSION.txt`; détails et limites figurent dans `docs/JOURNAL.md`, `docs/COMMANDES.md` et `VALIDATION.md`. L’archive 13 est dans le dossier Drive TD5.
