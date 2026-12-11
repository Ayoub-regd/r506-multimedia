# Commandes et preuves de validation

Les commandes ci-dessous distinguent la reproduction exacte enregistrée des instructions pratiques. Pour une opération dont les métadonnées ne contiennent qu’un libellé, celui-ci est présenté comme tel et non comme ligne shell reconstituée. Les sorties brutes restent localement dans `../logs/raw/`, ignorées par Git. Des extraits expurgés sont dans `preuves/`.

## Recette complète précédente (état antérieur)

- ID : `TD5-20261211-SUITE-09`, 11 décembre 2026, 16:56:36–16:57:16, heure Europe/Paris.
- Commande enregistrée exactement : `npm.cmd --prefix TD5/tests test`.
- Code de sortie : `0`.
- stdout : 9 tests unitaires réussis, puis les 10 groupes Playwright Chromium 158.0.8127.108 répertoriés dans `preuves/TD5-20261211-SUITE-09.txt`.
- stderr : fichier de sortie vide (0 octet).
- Preuve : `preuves/TD5-20261211-SUITE-09.txt`.

La suite utilise des positions, itinéraires, réponses IGN, permissions, orientation, caméra et reconnaissance vocale simulés ou interceptés. Elle ne contient pas d’essai de microphone, de GPS ni de boussole physique.

## Échecs du banc de test corrigés avant la dernière recette

| ID | Commande exacte / code | Erreur observée | Cause et correction |
|---|---|---|---|
| `TD5-20261211-SUITE-07` | `npm.cmd --prefix TD5/tests test` — code 1 | Le scénario attendait une distance le long du tracé, mais recevait « Retour détecté. Attente d’une seconde mesure GPS… ». Les 9 unitaires passaient. | Le mock Playwright fondé sur `context.setGeolocation()` réutilisait un timestamp; le produit écartait correctement le second fix comme doublon. Le scénario utilise maintenant des fixes de test avec horodatages strictement croissants. |
| `TD5-20261211-SUITE-08` | `npm.cmd --prefix TD5/tests test` — code 1 | Expiration Playwright après 30 s en attendant « Fin du trajet calculé ». Les 9 unitaires passaient. | Le scénario de fin de route utilisait encore le timestamp natif non déterministe. Remplacement par le même mock GPS horodaté. |

Ces erreurs provenaient du dispositif de simulation, pas du code de progression; elles sont gardées dans le journal et n’ont pas été masquées. La recette complète a été exécutée à nouveau une fois les deux contextes corrigés (`SUITE-09`, code 0).

## Reproductions et corrections

| ID | Commande consignée | Sortie / code | Conclusion |
|---|---|---|---|
| `TD5-20261211-REPRO-A` | `npm.cmd --prefix TD5/tests test` | Échec de scénario, code 1. Avant=70 m et après=70 m au retour sur le trajet; 5 unitaires passaient avant l’arrêt Playwright. | Défaut reproduit dans l’ancienne progression; corrigé puis couvert par les suites ultérieures. Extrait expurgé dans `preuves/ANOMALIES-REPRODUCTIONS.txt`. |
| `TD5-20261211-REPRO-B` | `node TD5/logs/raw/reproduire-fin-route.mjs` | Code 0; écart mesuré 39,99997 m, longueur routée 59,89304 m, restant affiché 0 m. | Le cas géométrique reproduit le défaut d’affichage de la fin de route. Extrait dans `preuves/ANOMALIES-REPRODUCTIONS.txt`. |
| `TD5-20261211-UNIT-01` | `node --test TD5/tests/navigation.test.mjs` | Code 1; valeur de fixture calculée 2 291,82966 m au lieu d’environ 40 m. | Erreur du test : conversion degrés/radians incorrecte dans la fixture, sans défaut applicatif établi. |
| `TD5-20261211-UNIT-02` | `node --test TD5/tests/navigation.test.mjs` | Code 0; 7/7 tests passent après correction de la fixture. | Confirmation des calculs corrigés. |
| `TD5-20261211-VOICE-REPRO-01` | `node TD5/logs/raw/reproduire-voix-obsolete.mjs` | Code 1, reproduction confirmée. Avant : bouton « Arrêter l’écoute », `aria-pressed=true`, statut actif. Après `onend` ancien : bouton « Recherche vocale », `aria-pressed=false`, statut « Écoute terminée sans résultat ». | Défaut reproduit dans Chromium avec reconnaissance simulée; le callback tardif a muté la nouvelle session. Sortie capturée sous `../logs/raw/`, sans transcription ni donnée personnelle. |
| `TD5-20261211-GPS-REPRO-01` | `node --test TD5/tests/navigation.test.mjs` | Code 1; 7 tests passés, 1 échoué. Assertion exacte : `99 !== 120` pour deux confirmations de retour espacées de 600 000 ms. | Défaut reproduit avant correction; la paire vieille de dix minutes était acceptée. Sortie capturée sous `../logs/raw/`. |
| `TD5-20261211-STATIC-02` | Le champ `COMMAND` conservé décrit le contrôle comme « node --check six JS files; git diff --check; git status scope audit »; il ne conserve pas la ligne shell littérale complète. | Code 0; 6 syntaxes passent, `git diff --check` passe et le périmètre signalé est TD5. | Contrôle statique observé; aucune commande plus précise n’est reconstituée ici. |
| `TD5-20261211-STATIC-03` | Script PowerShell exact ci-dessous, exécuté après SUITE-09 et après mise à jour des documents. | Code 0; les six lignes `SYNTAX_PASS=...`, `DIFF_CHECK=PASS` et `SYNTAX_COUNT=6` ont été observées. | Aucun changement JavaScript n’est intervenu après SUITE-09; contrôle de syntaxe et whitespace seulement. |

Commande exécutée pour `STATIC-03` :

```powershell
$ErrorActionPreference = 'Stop'
$targets = @('TD5/app.js','TD5/ar.js','TD5/navigation.mjs','TD5/tests/navigation.test.mjs','TD5/tests/parcours.mjs','TD5/tests/lancer.mjs')
foreach ($target in $targets) {
  node --check $target
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  Write-Output "SYNTAX_PASS=$target"
}
git diff --check
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Output 'DIFF_CHECK=PASS'
Write-Output 'SYNTAX_COUNT=6'
```

Sortie observée : `SYNTAX_PASS=TD5/app.js`, `SYNTAX_PASS=TD5/ar.js`, `SYNTAX_PASS=TD5/navigation.mjs`, `SYNTAX_PASS=TD5/tests/navigation.test.mjs`, `SYNTAX_PASS=TD5/tests/parcours.mjs`, `SYNTAX_PASS=TD5/tests/lancer.mjs`, `DIFF_CHECK=PASS`, `SYNTAX_COUNT=6`.

## Audit des fichiers candidats à la publication

- Commande exacte : `rg -n -i '(api[_-]?key|secret|password|token\s*[:=]|BEGIN (RSA|OPENSSH|EC) PRIVATE KEY|gh[pousr]_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,})' TD5 -g '!logs/**' -g '!**/node_modules/**'`.
- Code de sortie observé : `1`, sans stdout. Pour `rg`, cela signifie qu’aucune ligne ne correspond au motif; aucune clé ou chaîne de type jeton n’a été détectée.
- `TD5/logs/raw/` et `TD5/tests/node_modules/` sont ignorés par Git et ne font pas partie des fichiers candidats. Aucun fichier `.env`, archive antérieure ou fichier temporaire n’est inclus dans le périmètre TD5 versionné.
- `git status --short -- TD1 TD2 TD3 TD4` et `git status --short -- README.md index.html` n’ont retourné aucun chemin : ces travaux et documents racine ne sont pas modifiés dans cette série.

## Services réels et publication

- `TD5-20261211-SERVICE-01` à `SERVICE-05` : requêtes de faible volume à l’IGN et routed-foot. La commande shell complète et les coordonnées de l’essai de routage ne sont pas recopiées dans cette archive. Les résultats vérifiés sont synthétisés dans `../VALIDATION.md`; les URL des documentations et services sont dans `SOURCES.md`.
- `TD5-20261211-PAGES-01` : métadonnée indique des requêtes HTTP GET vers les URL publiques de la racine et de TD5; code 0 et HTTP 200 pour les deux. La commande shell littérale n’a pas été conservée; ce n’est donc pas une reproduction exacte.

## Choix du délai de confirmation GPS

Le maximum est 15 000 ms. Le `Position.timestamp` compare les heures d’acquisition plutôt que les instants de traitement du callback. Les 15 secondes reprennent l’ordre de grandeur du délai GPS déjà configuré; elles bornent le temps durant lequel une première mesure reste une preuve exploitable. MDN ne garantit pas de cadence fixe de `watchPosition()`: si aucun deuxième fix distinct et cohérent n’arrive à temps, le guidage demande une nouvelle paire au lieu de réutiliser une confirmation ancienne. Une réception GPS lente peut donc ajouter un délai de confirmation, comportement volontairement plus sûr.

## Rejouer localement

Depuis la racine du dépôt, dans PowerShell :

```powershell
Set-Location .\TD5\tests
npm ci
npm test
```

Pour les seuls tests mathématiques, depuis `TD5/tests` :

```powershell
node --test navigation.test.mjs
```

Ces blocs sont des instructions de reproduction, pas une affirmation qu’ils ont tous été relancés pendant la préparation de cette archive. Les résultats historiques et les environnements sont indiqués séparément ci-dessus et dans `../VALIDATION.md`.

## Recette approfondie du répertoire de travail

La recette qui inclut la suite de parcours et la suite avancée a été lancée depuis la racine du dépôt avec cette commande PowerShell (fichiers stdout/stderr séparés) :

```powershell
$process = Start-Process -FilePath npm.cmd -ArgumentList @('--prefix','TD5/tests','test') -NoNewWindow -Wait -PassThru -RedirectStandardOutput 'TD5/logs/raw/finale-suite-03.stdout.txt' -RedirectStandardError 'TD5/logs/raw/finale-suite-03.stderr.txt'
```

La commande exécutée par npm est : `node --test navigation.test.mjs annonces.test.mjs && node lancer.mjs && node lancer.mjs --avance`. Résultat réellement observé : code 0, stdout 15/15 tests unitaires, 10 groupes Playwright de parcours et 8 groupes Playwright avancés; stderr vide. Les sorties intégrales sont dans les deux fichiers `finale-suite-03.*` locaux, ignorés par Git.

Matrice navigateur :

```powershell
$process = Start-Process -FilePath node -ArgumentList @('TD5/tests/lancer.mjs','--matrice') -NoNewWindow -Wait -PassThru -RedirectStandardOutput 'TD5/logs/raw/finale-matrice-01.stdout.txt' -RedirectStandardError 'TD5/logs/raw/finale-matrice-01.stderr.txt'
```

Code 0 : parcours simulés Chromium 158.0.8127.108, Firefox 162.0 et WebKit Playwright 27.2; stderr vide. Après une première observation de carte absente sous WebKit, diagnostic ciblé exécuté ainsi :

```powershell
$process = Start-Process -FilePath node -ArgumentList @('TD5/tests/lancer.mjs','--matrice','--webkit') -NoNewWindow -Wait -PassThru -RedirectStandardOutput 'TD5/logs/raw/finale-webkit-reprise-02.stdout.txt' -RedirectStandardError 'TD5/logs/raw/finale-webkit-reprise-02.stderr.txt'
```

Code 0 : les quatre ressources Leaflet (CSS, JS, icônes) répondent HTTP 200 et la carte s’initialise. L’origine de l’observation initiale n’est pas déterminée.

## Échecs et corrections pendant la recette finale

| Commande réellement exécutée | stdout/stderr et code | Analyse et correction |
|---|---|---|
| `npm.cmd --prefix TD5/tests test` (`finale-suite-01`) | 15/15 unitaires puis timeout de `parcours.mjs` à la vérification d’un fix GPS « Mesure ancienne »; code 1. | Le test attendait qu’un timestamp vieux de 60 s remplace le fix récent; le garde l’ignorait. Il vérifie désormais que le texte reste inchangé pour un fix reçu hors ordre, puis avance l’horloge simulée pour exercer l’expiration réelle. |
| `npm.cmd --prefix TD5/tests test` (`finale-suite-02`) | 15/15 unitaires puis `TypeError: assert.equal is not a function`; code 1. | Dans ce fichier, `assert` est une fonction booléenne locale. L’assertion a été écrite avec cette fonction au lieu du module Node. |
| `npm.cmd --prefix TD5/tests test` (`finale-suite-03`) | Code 0; stdout et stderr séparés sous `../logs/raw/`. | Confirmation après correction; tous les groupes configurés passent. |
| `node TD5/tests/lancer.mjs --avance` (`continuation-avance-01`) | Assertion sur l’ordre des pistes caméra; code 1. | La piste de la première requête différée était construite après la piste de la seconde requête. Le banc identifie désormais chaque piste par son numéro de demande; la suite avancée passe dans `SUITE-03`. |

## Préparation de la publication GitHub Pages — 11 décembre 2026

La série publiée reste distincte de l’ancienne preuve HTTP Pages : celle-ci concerne uniquement le déploiement précédent et ne confirme pas les fichiers ajoutés ici.

| Commande / entrée | stdout | stderr | Code / constat |
|---|---|---|---|
| `git fetch origin main` | `From https://github.com/Ayoub-regd/r506-multimedia` puis `* branch main -> FETCH_HEAD` | Vide | 0. `HEAD` et `origin/main` étaient tous deux `823a552ae9392f78bb964a43bcdf69d0ddf0213c`; aucun changement distant concurrent au départ. Sortie brute dans `../logs/raw/release-10-fetch.*`. |
| `git status --short --branch`, `git rev-parse HEAD`, `git rev-parse origin/main` | `## main...origin/main`; deux SHA identiques au SHA de base ci-dessus | Vide | État observé avant staging. Tous les chemins modifiés ou nouveaux listés alors étaient sous `TD5/`. |
| `git diff --check` avant staging | `DIFF_CHECK=PASS` | Vide | 0. Les fichiers non suivis, dont la licence, n’étaient pas couverts par ce premier contrôle. |
| `git diff --cached --check` après le premier `git add -- TD5` | 14 diagnostics `TD5/assets/eiffel-tower-LICENSE.txt:<ligne>: trailing whitespace`, une par ligne ajoutée | Vide | Le contrôle-enveloppe s’est terminé avec le code 2. Cause : retours CRLF du fichier source de licence interprétés comme caractères finaux. Normalisation CRLF→LF du seul fichier texte, contenu CC0 conservé, puis nouvel ajout. |
| `git add -- TD5/assets/eiffel-tower-LICENSE.txt` puis `git diff --cached --check` | `LICENSE_STAGE_EXIT=0`, `STAGED_DIFF_CHECK_EXIT=0`, `STAGED_DIFF_CHECK=PASS` | Vide | 0. La licence LF reste en entier dans le diff stagé; aucune modification de code fonctionnel. stdout/stderr de l’ajout dans `../logs/raw/release-10-license-stage.*`. |
| Comparaison des extraits de preuve aux sorties sources | `SUITE_EXCERPT_LINES_VERBATIM=14`, `MATRIX_EXCERPT_LINES_VERBATIM=6`, `EXCERPT_MATCH=PASS` | Vide | 0. Les lignes publiées dans `docs/preuves/` correspondent caractère pour caractère aux sorties stdout conservées sous `../logs/raw/`. |
| Inventaire d’exclusion | `FORBIDDEN_CANDIDATE_FILES=0`; `SECRET_SCAN=NO_MATCH` | Vide | 0 pour le contrôle enveloppe. Le scan `rg` seul retourne 1 lorsqu’il ne trouve aucun motif; ce résultat signifie ici « aucune correspondance ». Logs et `node_modules` ignorés. |
| Contrôle du modèle | Signature `glTF`; SHA-256 `CEE63BDA7EEC9A00E98FE00897C250491416522F8358E6919DFCD5F9FC8591F3`; licence CC0 de 760 octets | Vide | Le modèle de 1 593 236 octets et son fichier de licence sont des fichiers du dépôt, pas des fichiers temporaires. |

Les suites unitaires et Playwright ne sont pas relancées pour cette publication : le code fonctionnel n’a pas changé depuis `finale-suite-03`. La présence et le contenu de `monuments.html`, `monuments.js` et du GLB sur GitHub Pages seront vérifiés après le push; le résultat sera consigné séparément de la preuve historique.

La première tentative de commit a échoué avant création de commit :

```powershell
Start-Process -FilePath 'git.exe' -ArgumentList @('commit','-m','TD5 : ajouter les monuments 3D et les annonces vocales, optimiser la navigation')
```

stdout vide; stderr indiquait `error: pathspec '<mot>' did not match any file(s) known to git` pour chaque mot du message après `TD5 :`; code 1. Cause : `Start-Process` a joint les éléments d’`ArgumentList` sans préserver les guillemets autour du message. Le dépôt est resté sans nouveau commit. La reprise a utilisé l’invocation directe correctement citée : `git.exe commit -m 'TD5 : ajouter les monuments 3D et les annonces vocales, optimiser la navigation'`, qui a créé le commit indiqué ci-dessous.

## Publication vérifiée — 11 décembre 2026

Commit de la version applicative : `098948fc3a4e76e182cb9a32741961cff0daaf34`, message `TD5 : ajouter les monuments 3D et les annonces vocales, optimiser la navigation`.

| Commande / URL | stdout ou réponse observée | stderr | Code / résultat |
|---|---|---|---|
| `git.exe commit -m 'TD5 : ajouter les monuments 3D et les annonces vocales, optimiser la navigation'` | `[main 098948f] TD5 : ajouter les monuments 3D et les annonces vocales, optimiser la navigation`; 29 fichiers, 1 409 insertions, 55 suppressions | Vide | 0; SHA complet `098948fc3a4e76e182cb9a32741961cff0daaf34`. stdout/stderr complets sous `../logs/raw/release-10-commit-corrected.*`. |
| `git.exe push origin main` | `To https://github.com/Ayoub-regd/r506-multimedia.git` puis `823a552..098948f main -> main` | Vide | 0. `git ls-remote origin refs/heads/main` a retourné `098948fc3a4e76e182cb9a32741961cff0daaf34 refs/heads/main`. Sorties brutes : `../logs/raw/release-10-push.*`. |
| `powershell.exe -NoProfile -File TD5/logs/raw/release-10-verify-pages.ps1` | `PAGES_RELEASE_CHECK=PASS`; HTML référence JS, JS référence GLB, signature `glTF` | Vide | 0; `../logs/raw/release-10-pages-check.*`. |
| `https://ayoub-regd.github.io/r506-multimedia/TD5/monuments.html?release=098948fc3a4e76e182cb9a32741961cff0daaf34` | HTTP 200, 2 626 octets, `text/html; charset=utf-8`; SHA-256 distant et local `CB559B60FC4AD496519B8644C2012C031CF39B6BE9CA0CECA2DBDC31EF153053` | Sans objet | Correspondance exacte des octets avec `TD5/monuments.html`. |
| `https://ayoub-regd.github.io/r506-multimedia/TD5/monuments.js?release=098948fc3a4e76e182cb9a32741961cff0daaf34` | HTTP 200, 7 912 octets, `application/javascript; charset=utf-8`; SHA-256 distant et local `EB5AACD666F7E4D8C650AE54845606DBD650FE3430A816F3B10B9443773E3A33` | Sans objet | Correspondance exacte des octets avec `TD5/monuments.js`. |
| `https://ayoub-regd.github.io/r506-multimedia/TD5/assets/eiffel-tower-light.glb?release=098948fc3a4e76e182cb9a32741961cff0daaf34` | HTTP 200, 1 593 236 octets, `model/gltf-binary`; SHA-256 distant et local `CEE63BDA7EEC9A00E98FE00897C250491416522F8358E6919DFCD5F9FC8591F3`; signature `glTF` | Sans objet | Correspondance exacte du GLB publié au fichier du commit. |

Le premier essai via `web__run(open)` a retourné `Internal Error` / « URL is not accessible via this tool » pour ces URL; aucune réponse HTTP exploitable n’en a été déduite. La validation ci-dessus provient du téléchargement direct par `HttpClient` dans le script PowerShell cité, avec empreintes calculées des corps complets.

Littéral de la commande PowerShell ayant lancé le test de performance de 50 réaffichages non conservé dans les preuves antérieures; il n’est pas reconstruit. Les mesures authentiques sont dans `performance-monument-50cycles.stdout.txt`, stderr vide, code 0 rapporté par son lanceur d’origine; voir `../VALIDATION.md`. Le test de chargement GLB réel est aussi inclus dans la recette avancée.
