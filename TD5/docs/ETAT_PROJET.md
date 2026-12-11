# État du projet

**Base avant les correctifs de cette série :** `1c78ce654ac9fbb429d1275166d04c581bae91db` sur `main` / `origin/main`.

**Pages :** [index du dépôt](https://ayoub-regd.github.io/r506-multimedia/) et [AR Navigator TD5](https://ayoub-regd.github.io/r506-multimedia/TD5/). La vérification de la nouvelle version est effectuée après le push; le résultat observé est consigné dans le rapport de publication joint à l’archive Drive finale.

**Travail de cette série :** protection des sessions vocales obsolètes, expiration des confirmations GPS, tests de régression et documentation. Le périmètre de code est `TD5/`; TD1–TD4 et les fichiers racine restent inchangés.

**Validation :** `TD5-20261211-SUITE-09` a réussi : 9 tests unitaires et 10 groupes Playwright. Les erreurs des suites 07 et 08 venaient des horodatages GPS dupliqués dans le simulateur de test; la suite a été relancée après correction de ce simulateur. Aucun essai physique n’est déclaré. Voir `../VALIDATION.md`.

**Archives Drive :** les archives datées sont conservées dans le [dossier Drive TD5](https://drive.google.com/drive/folders/1GRDcru-4RHSE3CZDLpsY88P3ivOmrrCI). Ce document ne s’auto-référence pas; le nom, l’URL et le SHA-256 de la nouvelle archive sont communiqués séparément après vérification.

**Limites ouvertes :** vérifier GPS, capteurs, caméra arrière, reconnaissance vocale native et comportement thermique/performance sur smartphones réels. Aucun modèle de monument licencié ni ancrage AR n’est inclus.
