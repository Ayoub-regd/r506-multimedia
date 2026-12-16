# Commandes et preuves de validation

## Validation ergonomique locale — 15 décembre 2026

Les journaux bruts ci-dessous sont ignorés par Git; ils gardent stdout, stderr et code de sortie. Les tests réseau essentiels utilisent des réponses fictives.

| Commande exacte | Entrées et stdout | stderr / code |
|---|---|---|
| `npm.cmd --prefix TD5/tests run test:essentiel` | Viewport 390×844; clics/saisie dans l’interface, GPS et services interceptés. 19/19 tests Node; Chromium vérifie recherche, route, GPS arrêt/redémarrage/recentrage, simulation, détails repliés et inactivité AR/capteurs. Voir `logs/raw/mobile-ux-20261215-essentiel.stdout.txt`. | stderr vide (`...essentiel.stderr.txt`); code `0` (`...essentiel.exit.txt`). |
| `node .\TD5\tests\responsive-visuel.mjs` | Viewports 320×568, 390×844 et 844×390; Leaflet choisi, actions essentielles visibles, sections vides masquées, aucune petite cible tactile. Hauteur de carte visible : 216, 321 et 128 px. Tuiles SVG fictives. Voir `logs/raw/mobile-ux-20261215-responsive.stdout.txt`; captures finales sous `docs/preuves/TD5-RESPONSIVE-*-20261214230619.png`. | stderr vide (`...responsive.stderr.txt`); code `0` (`...responsive.exit.txt`). |
| `node .\TD5\tests\lancer.mjs --stabilisation` | Carte MapLibre conservée, itinéraire à trois points, zoom et quatre vues; changer de vue ne déclenche pas une nouvelle requête de routage. Voir `logs/raw/mobile-ux-20261215-maplibre.stdout.txt`. | stderr vide (`...maplibre.stderr.txt`); code `0` (`...maplibre.exit.txt`). |
| `git diff --check` | Aucun défaut de whitespace signalé. | stderr vide; code `0`. |

Une recette responsive initiale a échoué sur un sélecteur de test incorrect; le test a été corrigé. L’inspection a aussi entraîné une correction CSS pour les actions visibles en paysage court et le champ Destination sur petit écran. Après ces corrections, les trois commandes de recette ci-dessus passent. Ce n’est pas une validation physique d’Android/iOS. Pages n’a pas été mise à jour.

### Vérification publique comparative

| Action exacte | Résultat renvoyé | stdout / stderr / code |
|---|---|---|
| `mcp__playwright__browser_tabs({action:"new",url:"https://ayoub-regd.github.io/r506-multimedia/TD5/"})` | Page `AR Navigator — TD5`, HTTP 200. | Appel navigateur MCP réussi; stdout/stderr/code de processus : non fournis. |
| `mcp__playwright__browser_resize({width:390,height:844})`, puis évaluation DOM à `scrollY=0` | CSS `navigator.css` HTTP 200, police system-ui, document 2 501 px; recherche y=352, carte y=835, GPS y=1 420, calcul y=1 612; MapLibre actif. Interface publiée encore ancienne et trop longue pour l’écran. | Résultat JSON observé dans l’appel `browser_evaluate`; stdout/stderr/code de processus : non applicables. |
| `mcp__playwright__browser_network_requests({static:true,all:true})` et `mcp__playwright__browser_console_messages({level:"error",all:true})` | 21 requêtes listées, notamment ressources MapLibre/OpenFreeMap; zéro erreur console, six avertissements. | Résultats renvoyés par MCP; stdout/stderr/code de processus : non fournis. |

Le navigateur confirme que le problème visible en ligne provient du décalage entre la révision publiée et les modifications locales. Il n’y a pas d’échec de chargement CSS sur l’URL officielle testée. La version locale mobile est vérifiée séparément dans `mobile-ux-20261215-responsive.*`.

## Archive 16 et synchronisation Drive — 15 décembre 2026

| Commande / opération | Entrées et stdout | stderr / code |
|---|---|---|
| `git ls-files --cached --others --exclude-standard -- TD5` puis filtre de paquetage PowerShell | Candidats limités au dossier TD5. `PACKAGE_FILES=118`; 51 fichiers texte soumis au contrôle de motifs; `SENSITIVE_PATTERN_FILES=0`; `LOG_FILES_INCLUDED=0`; `DEPENDENCY_FILES_INCLUDED=0`; `TEMP_OR_ARCHIVE_FILES_INCLUDED=0`. | stderr vide; code `0`. Les journaux détaillés de préparation restent sous `logs/raw/`. |
| `& $script 1> $stdoutPath 2> $stderrPath`, script local `TD5/logs/raw/build-archive16.ps1` | `PACKAGE_SOURCE_FILES=118`; `MANIFEST_ENTRIES_VERIFIED=118`; `ZIP_FILE_ENTRIES=119`; `FORBIDDEN_ENTRIES=0`; `SHA256_MISMATCHES=0`; `ARCHIVE_BYTES=19614972`; SHA-256 final consigné dans l’index Drive. Extraction neuve, manifeste recalculé. | stderr vide; code `0`, `logs/raw/archive16-build-final.stderr.txt` et `.exit.txt`. |
| `mcp__codex_apps__google_drive_upload_file` puis `google_drive_get_file_metadata` | Upload privé de l’archive 16 au dossier TD5 existant. Métadonnées Drive : taille et SHA-256 identiques au ZIP local; ID Drive `1GqYw3xtKGyotQUDK_sBvNz0AALoxBseh`. | `success=true`; appels MCP réussis. Aucun stdout/stderr/code de processus fourni par le connecteur. |
| `google_drive_update_file` et relecture `google_drive_fetch` | Index GPT et contexte 17 mis à jour en place. Vérification des titres, date, lien archive 16, empreinte et état non publié. IDs conservés : `1W8C-_aAfawkC3JB5EIUZO7iFqOFW1LsR` et `1Vv39gqTyKkcKKCDNYxsbD5evgPv8i3Gu`. | `success=true`; fetch confirme le contenu réécrit. |

La comparaison de projets consultée le 15 décembre est consignée avec les requêtes exactes et les sources dans `docs/JOURNAL.md`. La documentation a été mise à jour avant la reconstruction du paquet 16.

| Première commande de reconstruction après mise à jour | Entrées et stdout | stderr / code |
|---|---|---|
| `powershell.exe -NoProfile -File TD5\logs\raw\build-archive16-revision.ps1` | Script de paquetage 16 révisé; stdout vide. | `System.IO.Path.GetRelativePath` introuvable sous Windows PowerShell 5.1; code `1`. Le script source utilise une API disponible avec PowerShell 7. Correction : employer explicitement `pwsh.exe` 7.6.9 et un staging isolé. Le dossier partiel reste dans `logs/raw/`, ignoré de Git et exclu du ZIP; pas de suppression. Traces `logs/raw/archive16-revision-build.*`. |
| `pwsh.exe -NoProfile -File TD5\logs\raw\build-archive16-final2.ps1` | Reconstruction et extraction de `FINAL3.zip`; 118 fichiers source, 118 empreintes vérifiées, 119 entrées ZIP, aucune entrée interdite, zéro écart; 19 619 872 octets; SHA-256 `bf7ad1f653ffb7492b9acea597557da8bc62555acf5574ac574d0f198c0387fb`. | stderr vide; code `0`. Traces exactes `logs/raw/archive16-final2-build.stdout.txt`, `.stderr.txt`, `.exit.txt`. L’archive actuelle est reconstruite après cette ligne de journal. |
| `pwsh.exe -NoProfile -File TD5\logs\raw\build-archive16-final3.ps1` | Reconstruction et extraction de `FINAL4.zip`; `PACKAGE_SOURCE_FILES=118`, `MANIFEST_ENTRIES_VERIFIED=118`, `ZIP_FILE_ENTRIES=119`, `FORBIDDEN_ENTRIES=0`, `SHA256_MISMATCHES=0`, `ARCHIVE_BYTES=19620297`, SHA-256 `d1474946de71c60f809509dc180f48f99b91fb7f4fc0317c8f53abd13fdb95ca`. | stderr vide; code `0`; sorties sous `logs/raw/archive16-final3-build.*`. |
| `pwsh.exe -NoProfile -File TD5\logs\raw\scan-archive16.ps1 -ArchivePath 'TD5\logs\raw\16 - TD5 - Stabilisation mobile - 15 decembre 2026 FINAL4.zip'` | `ZIP_ENTRIES=119`; `TEXT_FILES_SCANNED=52`; `FORBIDDEN_ENTRIES=0`; `SENSITIVE_PATTERN_FILES=0`. Le scanner vérifie les clés usuelles, chemins de profil Windows et adresses électroniques sans imprimer de valeur détectée. | stderr vide; code `0`; traces `logs/raw/archive16-final4-scan.stdout.txt`, `.stderr.txt`, `.exit.txt`. |
| `pwsh.exe -NoProfile -File TD5\logs\raw\scan-archive16.ps1 -ArchivePath 'TD5\logs\raw\16 - TD5 - Stabilisation mobile - 15 decembre 2026 FINAL5.zip'` | stdout : `ZIP_ENTRIES=119`, `TEXT_FILES_SCANNED=52`, `FORBIDDEN_ENTRIES=0`, `SENSITIVE_PATTERN_FILES=1`. | stderr vide; code `1`. Faux positif : la ligne précédente exposait littéralement le motif de chemin que le scanner recherche. Cette ligne a été reformulée sans le motif; sortie conservée dans `logs/raw/archive16-final5-scan.*`. Aucun secret ou chemin utilisateur réel identifié. La nouvelle archive est reconstruite et rescannée. |
| `pwsh.exe -NoProfile -File TD5\logs\raw\build-archive16-final5.ps1` | Reconstruction/extraction de `FINAL6.zip`: 118 fichiers source, 118 empreintes vérifiées, 119 entrées, aucune entrée interdite ni erreur de hash; 19 622 628 octets; SHA-256 `9a7574d10af8e2e393de8d8e5174a8a4cdab469f0d42eabc93d89213c2a40e37`. | stderr vide; code `0`; sorties `logs/raw/archive16-final5-build.*`. |
| `pwsh.exe -NoProfile -File TD5\logs\raw\scan-archive16.ps1 -ArchivePath 'TD5\logs\raw\16 - TD5 - Stabilisation mobile - 15 decembre 2026 FINAL6.zip'` | `ZIP_ENTRIES=119`; `TEXT_FILES_SCANNED=52`; `FORBIDDEN_ENTRIES=0`; `SENSITIVE_PATTERN_FILES=0`. | stderr vide; code `0`; sorties `logs/raw/archive16-final6-scan.*`. |
| `mcp__codex_apps__google_drive_update_file` puis `google_drive_get_file_metadata` | Remplacement du contenu de l’archive dans le même ID `1GqYw3xtKGyotQUDK_sBvNz0AALoxBseh`; Drive renvoie `success=true`, 19 622 628 octets et le même SHA-256. Index et contexte 17 réécrits puis relus : empreinte actuelle et section de recherche présentes dans les deux. | Connecteurs réussis; ils ne fournissent pas stdout/stderr/code de processus. Les documents Drive sont les IDs `1W8C-_aAfawkC3JB5EIUZO7iFqOFW1LsR` et `1Vv39gqTyKkcKKCDNYxsbD5evgPv8i3Gu`. L’archive actuelle est reconstruite une dernière fois pour inclure ce journal. |

### Erreurs de préparation corrigées

- Premier lancement de `build-archive16.ps1` : PowerShell `ParserError` ligne 73, `Unexpected token 'archive'`, code `1`, stdout vide. Une apostrophe typographique dans une chaîne simple a perturbé le parseur; le message a été remplacé par une chaîne sans apostrophe. Trace locale : `logs/raw/archive16-build-attempt1.*`.
- Deuxième lancement : `Échec manifeste : 118 lignes, 118 écarts.`, code `1`, stdout vide. La génération préfixait deux fois `TD5/` aux chemins du manifeste. Le chemin relatif a été recalculé depuis le staging; la recette finale vérifie ensuite 118/118 empreintes. Trace locale : `logs/raw/archive16-build-attempt2.*`.
- Un nettoyage récursif des dossiers temporaires ratés a été refusé par la politique de création de processus. Aucun effacement ni contournement n’a eu lieu; ces données restent dans `logs/raw/`, ignorées par Git et exclues du ZIP. Le script final vérifie ses chemins temporaires et a supprimé ses propres dossiers de staging après validation.
- Un premier filtre PowerShell de l’audit des chemins utilisait une expression régulière mal échappée et a signalé `Invalid pattern ... Not enough )'s`. Il a été remplacé par des tests de chemin littéraux; le contrôle final compte 118 fichiers, 51 textes et zéro correspondance sensible. Aucune entrée d’archive n’a été validée à partir du résultat erroné.

La sortie avec le SHA-256 exact de l’archive reste dans les logs bruts locaux et les métadonnées Drive. Elle n’est pas intégrée au manifeste du ZIP; l’index GPT Drive la conserve à l’extérieur du ZIP.

## Reprise finale — 12 décembre 2026

Révision : ea32744a1b79e45b4fb83de25266623586345eb7. git status indiquait main alignée sur origin/main; aucun code applicatif n’a changé.

| Commande exacte | Entrée et stdout observés | stderr / code |
|---|---|---|
| node --test TD5/tests/navigation.test.mjs TD5/tests/annonces.test.mjs TD5/tests/fuzz.test.mjs | Géométrie, caps, GPS, annonces; fuzz déterministe 0x5eed5eed sur 10 000 cas. 16 tests réussis, 0 échec. confidence-unit-fuzz.stdout.txt. | Vide; 0, confidence-unit-fuzz.stderr.txt et .exit.txt. |
| node TD5/tests/mutation-runner.mjs | 10 mutants classés echec-assertion; MUTATION_CLASSIFIER=PASS; MUTATION_SCORE=10/10. confidence-mutations.stdout.txt. | Vide; 0. |
| node TD5/tests/lancer.mjs | Clics/taps, guide, carte, destination, GPS, routage simulé, progression/retour, erreurs, diagnostic/copie, simulation, cap, AR, voix, replis WebGL. Aucun pageerror. confidence-playwright-standard.stdout.txt. | Vide; 0. |
| node TD5/tests/lancer.mjs --avance | 500 mesures, dates inversées, requêtes retardées, AR répété, changement d’orientation, perte/restauration WebGL, initialisation/fermeture caméra et ressources. confidence-playwright-avance.stdout.txt. | Vide; 0. |
| node TD5/tests/lancer.mjs --monument | Babylon.js 8.32.0 et GLB; 50 cycles et observations headless. confidence-monument.stdout.txt. | Vide; 0. |
| node TD5/tests/lancer.mjs --monument-cible | Résultats GLB retardés et monument absent; un seul modèle/boucle courant. confidence-monument-cible.stdout.txt. | Vide; 0. |
| node TD5/tests/lancer.mjs --transitions-ciblees | Navigation entre pages, GPS/pistes/moteurs libérés. confidence-transitions.stdout.txt. | Vide; 0. |
| node TD5/tests/lancer.mjs --matrice | Chromium 158.0.8127.108, Firefox 162.0, WebKit Playwright 27.2; replis attendus. confidence-matrice.stdout.txt. | Vide; 0. |
| node TD5/tests/lancer.mjs 'https://ayoub-regd.github.io/r506-multimedia/TD5/' | Page GitHub Pages chargée; tests interactifs avec APIs et appareils simulés. confidence-pages-functional.stdout.txt. | Vide; 0. |
| node TD5/logs/raw/probe-services.mjs | Une requête IGN Tour Eiffel Paris : HTTP 200, 3 entités. Une requête routed-foot : HTTP 200, Ok, 393,1 m, 382,9 s, 7 étapes. confidence-services.stdout.txt. | Vide; 0. |
| npm.cmd --prefix TD5/tests audit --audit-level=moderate | found 0 vulnerabilities. confidence-npm-audit.stdout.txt. | Vide; 0. |
| node TD5/logs/raw/verify-pages-hashes-fixed.mjs | Dix ressources Pages répondent HTTP 200; longueurs et SHA-256 identiques aux fichiers locaux. confidence-pages-hashes-fixed.stdout.txt. | Vide; 0. |

Pour chaque commande, les fichiers confidence-*.stderr.txt et confidence-*.exit.txt conservent stderr et code lorsqu’ils sont présents. Les commandes et entrées des probes auxiliaires sont dans les fichiers confidence-*.command.txt; l’URL Drive signée a été volontairement exclue des journaux.

### Erreurs du banc et corrections

- node TD5/logs/raw/verify-pages-hashes.mjs a terminé à 1 parce que son script omettait TD5/ dans les chemins locaux : index.html comparé à tort et ENOENT pour les autres ressources. La version verify-pages-hashes-fixed.mjs corrige la racine; dix fichiers passent.
- powershell.exe -NoProfile -File TD5logsawestore-archive10-captures.ps1 s’est arrêté avant extraction, car GetEntry recevait un nom ZIP avec des séparateurs différents. restore-archive10-captures-fixed.ps1 normalise les chemins, vérifie le ZIP connu et les 43 entrées du manifeste, puis restaure les quatre captures; code 0.
- L’ancien scan node --check couvre 16 fichiers et son code vaut 0, mais la commande complète et stdout/stderr n’ont pas été conservés. Ce manque de trace est déclaré, sans reconstruire un résultat.

L’archive 10 antérieure a été téléchargée depuis le Drive et vérifiée contre son SHA-256 précédemment enregistré. La version finale remplace le même élément Drive plutôt que d’en créer un doublon. Le ZIP exclut logs/raw, node_modules, secrets détectables et fichiers temporaires. Le reçu de remplacement et le SHA-256 final restent dans les journaux locaux exclus de Git.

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

## Campagne ciblée de reprise — base `5aa76fcd0212624ed8d0a94772ee5be893858b8a`

Les journaux bruts ci-dessous sont dans `../logs/raw/` (ignorés par Git). Ils gardent stdout, stderr et le code de sortie. Les extraits expurgés dans `preuves/` ne contiennent ni coordonnées privées ni journaux bruts d’appareil.

| Commande exacte | Entrée et résultat stdout | stderr / code |
|---|---|---|
| `node TD5/tests/lancer.mjs 'https://ayoub-regd.github.io/r506-multimedia/TD5/'` | Version Pages actuelle; réponses GPS, IGN, OSRM, capteurs, caméra et permissions interceptées. 10 lignes `[TEST]` couvrent carte/GPS, routage, erreurs, démonstration, AR, voix, WebGL et fin OSRM distante. Fichier : `targeted-pages-functional.stdout.txt`. | Vide; 0 (`targeted-pages-functional.exit.txt`). |
| `node TD5/tests/lancer.mjs --monument-cible` | Deux sélections Tour Eiffel différées puis aucune correspondance pour Colisée et retour de visibilité. `CACHE_COLISEE_HIDDEN_RETURN=PASS`, boucles 0 avant/après; `SELECTIONS_RAPIDES_GLB_RETARDE=PASS`, 2 requêtes, modèle courant affiché, 1 boucle; aucune `pageerror`. | Vide; 0 (`targeted-monument-regression-fixed-local.*`). |
| `node TD5/tests/lancer.mjs --monument` | Rejeu du parcours existant avec Babylon.js et GLB local; cycles de cache et tailles desktop/mobile. | Vide; 0 (`targeted-monument-existing-regression.*`). |
| `node --test TD5/tests/navigation.test.mjs TD5/tests/fuzz.test.mjs` | Graine `0x5eed5eed`; 10 000 entrées locales: 6 000 valides, 4 000 rejetées, 3 000 géométries dégénérées. 13 tests, 13 réussis, 0 échec. Entrées incluent `Number.MAX_VALUE`, pôles, ligne de changement de date, angles limites, coordonnées invalides, routes longues/croisées et mesures GPS incohérentes. | Vide; 0 (`targeted-fuzz-fixed.*`). |
| `node "$env:TEMP\td5-mutation-runner.mjs"` | 10 mutations manuelles en copies temporaires. Chaque invocation de tests retourne 1 et une assertion échoue; `MUTATION_SCORE=10/10`. La commande englobante termine à 0. Détails et noms de mutants dans `targeted-mutations-summary.json` et `targeted-mutant-*.{stdout,stderr,exit}.txt`. | Vide pour le runner; 0 (`targeted-mutations.*`). |
| `node TD5/tests/lancer.mjs` | IGN malformé et élément invalide, coordonnées rejetées, OSRM avec champs/types invalides, HTML hostile dans un libellé, réponses obsolètes, réseau hors ligne, HTTP 429, diagnostics anonymisés; 10 groupes fonctionnels passent. Les réponses réseau sont simulées, aucune requête publique de charge. | Vide; 0 (`targeted-functional-after-fixes.*`). |
| `node TD5/tests/lancer.mjs --transitions-ciblees` | Navigation → monuments → précédent/suivant; compteurs GPS, pistes, moteurs, boucles et minuteur simulés. Ressources arrêtées à chaque sortie et aucune reprise automatique obsolète. | Vide; 0 (`targeted-transitions-reprise.*`). |
| `node "$env:TEMP\td5-keyboard-screenshots.mjs"` | Chromium local, fond de carte simulé, GLB local; parcours Tab/Entrée, recherche et choix clavier. `focusVisible=true`, `outline=3px solid`, `PAGE_ERRORS=[]`, `KEYBOARD_SCREENSHOT_CHECK=PASS`. Captures 1365×900 et 390×844 de l’application et du prototype, incluses dans l’archive Drive 10. | Vide; 0 (`targeted-keyboard-shots.*`). |

### Incident du banc de capture

La même commande temporaire a d’abord terminé avec code 1 et `page.goto: net::ERR_HTTP_RESPONSE_CODE_FAILURE` (404), avant toute page applicative. Sa racine mélangeait un chemin à `/` avec `path.sep` `\\` sous Windows. Une correction de test a résolu la racine avec `path.resolve()`; le retest ci-dessus termine à 0. Les sorties de ces deux essais précédant la reprise ont été observées dans la console, mais les fichiers `targeted-keyboard-shots.*` ont ensuite été remplacés par ceux du passage final; l’erreur n’est donc pas présentée comme un log brut conservé.

Les chemins temporaires individuels sont normalisés à `$env:TEMP` dans ce document pour ne pas diffuser le nom du compte Windows; le nom du script et ses arguments restent ceux de l’exécution. Les tests de cette section n’ont pas envoyé de charge à IGN, OSRM ou OSM. Les fichiers `targeted-*.stdout.txt`, `*.stderr.txt` et `*.exit.txt` restent disponibles localement; ils sont exclus de Git et de l’archive Drive pour éviter la diffusion de traces non nécessaires.

## Archive Drive 10

| Opération exacte | Entrée et résultat | stderr / code |
|---|---|---|
| `powershell.exe -NoProfile -File TD5/logs/raw/targeted-build-archive10.ps1` | Sources, tests et documents TD5 sélectionnés; quatre captures Playwright (bureau/mobile, application/monument). Le script vérifie les exclusions, recherche les motifs de secrets, produit un manifeste SHA-256, compresse puis extrait l’archive neuve et recompare chaque entrée. Première construction : 43 fichiers + manifeste, 4 captures, `FORBIDDEN_CANDIDATES=0`, `SECRET_SCAN=NO_MATCH`, vérification d’extraction réussie, code 0. La commande sera relancée après les dernières lignes documentaires. | Vide; 0. Sorties exactes dans `../logs/raw/targeted-build-archive10.*`. Le chemin du ZIP temporaire y est conservé localement, pas reproduit ici. |
| `google_drive_update_file(fileId="1Y6VcrYBH7h6y2GWWg1C7IrdOmhQ0J5gh", file_uri="$env:TEMP\\TD5-archive10-campagne-<id>.zip", mime_type="application/zip")` | Remplacement en place de l’archive 10 existante; aucun doublon. Réponse initiale : `success=true`, même ID, nom « 10 - TD5 - AR Navigator - approfondissement et validation - 11 décembre 2026.zip ». Une dernière mise à jour après intégration du journal documentaire est vérifiée par `get_file_metadata` et `list_folder_page`. | Outil connecté, sans stdout/stderr de processus shell; résultat de connecteur consigné dans `../logs/raw/targeted-drive-archive10-result.json`; résultat final `success=true`. |

Le SHA-256 final est communiqué séparément pour éviter d’inscrire dans l’archive son propre hash, ce qui le modifierait. L’archive contient le manifeste SHA-256 de chaque fichier inclus (hors manifeste lui-même). Le ZIP n’inclut aucun journal brut, `node_modules`, fichier `.env` ou chemin de compte Windows.

## Recette consolidée avant publication

**Commande exécutée une fois :** `npm.cmd --prefix TD5/tests test`.

**Entrées :** fixtures locales pour IGN/OSRM, GPS, permissions, caméra et orientation; fuzz déterministe de 10 000 cas (graine `0x5eed5eed`); fichiers JavaScript copiés dans un dossier temporaire pour les dix mutations; GLB du dépôt pour le test 3D. Babylon.js 8.32.0 et son loader ont répondu HTTP 200 depuis jsDelivr pendant le test 3D. Aucune charge de test n’a été envoyée aux services IGN/OSRM.

**stdout observé :** 16 tests unitaires/fuzz passent, 0 échec; les suites Playwright standard et avancée terminent; GLB chargé sous Chromium 158.0.8127.108, `webgl=true`, 50 cycles cache terminés; scénarios ciblés monuments et transitions terminent sans `pageerror`. Chaque ligne `MUTATION_01` à `MUTATION_10` indique `classification=echec-assertion détectée=OUI`. La sortie complète est `../logs/raw/final-consolidee.stdout.txt`.

Cette exécution a imprimé à tort `MUTATION_SCORE=0/10` alors que les dix classifications individuelles étaient des assertions. Cause : le champ `detectee` et le calcul agrégé n’utilisaient pas le même identifiant (accent différent). Le calcul est corrigé et le runner échoue désormais si le total n’est pas 10/10. Conformément à la demande d’une seule recette consolidée, celle-ci n’a pas été répétée. La seule vérification relancée après correction est le sous-runner suivant :

| Commande | stdout | stderr / code |
|---|---|---|
| `node TD5/tests/mutation-runner.mjs` | `MUTATION_CLASSIFIER=PASS assertionExit=1 runtimeExit=1`; dix lignes mutées toutes `classification=echec-assertion détectée=OUI`; `MUTATION_SCORE=10/10`. Le probe `TypeError` est classé `erreur-execution`, le probe d’assertion `echec-assertion`; un échec `spawn` est aussi classé comme erreur d’exécution. | Vide; 0 (`final-mutations-corrected.*`). |

La sortie de la recette consolidée est conservée sans altération; son code de sortie est 0 et son stderr est vide. Le runner corrigé a ensuite été validé isolément, sans relancer les navigateurs ni le parcours complet. Les mesures de rendu sont headless, ne représentent pas un FPS mobile et n’incluent pas la mémoire GPU.

## Correctifs ciblés caméra — 12 décembre 2026

| Commande exacte | Entrée et stdout observés | stderr / code |
|---|---|---|
| `node --version` | `v24.16.0`. | Vide; 0 (`camera-audit-node-version.*`). |
| `& node $script 'TD5/ar.js'` avant correction | `$script` désigne le fichier `audit-camera-td5.mjs` extrait du ZIP utilisateur; SHA-256 `37a507da12d2493dd857b67837c6fa1d4685838853b639dd091aced92e126345`. Sortie: `FALLBACK ... trackStopped=false, videoAttached=true`; `AFTER_LATE_PLAY ... newAttached=false, sessionFlux=false`; `AFTER_CLOSE ... newStopped=false`; `DEFECTS=2`. | Vide; 1 (`camera-audit-original.*`). |
| `node --test TD5/tests/camera.test.mjs` | 2 tests de régression réussis : fallback 2D + visibilité, puis lecture vidéo tardive + propriété du nouveau flux. | Vide; 0 (`camera-regression-targeted.*`). |
| `& node $script 'TD5/ar.js'` après correction | Script indépendant inchangé : piste arrêtée et vidéo détachée après masquage; nouveau flux toujours attaché après lecture ancienne; nouvelle piste arrêtée à la fermeture; `DEFECTS=0`. | Vide; 0 (`camera-audit-fixed.*`). |
| `npm.cmd --prefix TD5/tests test` | Recette consolidée lancée une seule fois après correction : `tests 18`, `pass 18`, `fail 0`; `MUTATION_SCORE=10/10`; Playwright Chromium standard/avancé, monument, transitions; `PAGE_ERRORS=[]`. | Vide; 0 (`camera-consolidated.*`). |

Le fichier fourni `audit-camera-resultats.txt` est conservé comme copie binaire d’origine. Les sorties de reproduction générées ici sont les preuves lisibles avant/après; le rapport fourni par l’utilisateur utilise un encodage mixte et ne remplace donc pas ces sorties brutes. L’extrait expurgé à publier se trouve dans `docs/preuves/TD5-20261212-CAMERA-REGRESSION.txt`; les journaux bruts complets restent uniquement dans `logs/raw/` local.

## Stabilisation finale et parcours multi-étapes — 13 décembre 2026

Les commandes ci-dessous ont toutes été lancées avec stdout, stderr et code enregistrés séparément sous `logs/raw/`. Les journaux complets ne sont pas inclus dans le ZIP Drive.

| Commande exacte | Entrées et stdout observés | stderr / code |
|---|---|---|
| `npm.cmd --prefix TD5/tests test` (première tentative) | 23/23 tests Node et 10/10 mutations, puis `Error: Le guide doit expliquer les boutons principaux.` L’inspection a confirmé que le guide omettait les fonctions nommées « Démarrer le GPS » et « Recentrer »; le guide HTML a été corrigé. | Trace Playwright capturée; code 1. `finale-stabilisation14.stdout.txt`, `.stderr.txt`, `.exit.txt`. |
| `npm.cmd --prefix TD5/tests test` (après correction du guide) | 23/23 tests Node et 10/10 mutations, puis `Error: Marqueur de destination unique.` Diagnostic ultérieur : `0` élément `.leaflet-marker-icon`, alors que la liste affichait `Destination : Point choisi sur la carte`. L’application emploie `circleMarker` SVG; le sélecteur de test a été corrigé. | Trace capturée; code 1. `finale-stabilisation14-corrige.*`. |
| `node TD5/tests/lancer.mjs` (diagnostic ciblé) | `Marqueur de destination unique : 0; points=Destination : Point choisi sur la carte.` Confirmation que le point était sélectionné et que l’assertion visait une ancienne classe DOM. | Vide; code 1. `parcours-marqueur-diagnostic.*`. |
| `node TD5/tests/lancer.mjs` (séries ciblées) | Échecs de statut reproduits : recalcul automatique démarré au seuil du délai d’une seconde; statut réel de sélection « Point ajouté au trajet »; libellé de démonstration « Simulation d’un itinéraire piéton local »; curseur `#cap-demo` masqué en mode automatique; route de 1,7 km ne pouvant arriver en 15 s à vitesse normale; résultat vocal laissé non choisi avec statut « Aucune destination choisie »; route normale restaurée après simulation. Ces constats ont conduit à synchroniser le test sur les requêtes/réponses, sélectionner le mode manuel, et utiliser deux fixes synthétiques chronologiques via `?test=1` pour confirmer l’arrivée sans modifier l’interface réelle. | Codes 1 pour les essais initiaux, tous gardés : `parcours-marqueur-corrige.*`, `parcours-marqueur-corrige-2.*`, `parcours-obsolete-reponse-corrige.*`, `parcours-final-cible.*`, `parcours-final-cible-corrige.*`, `parcours-final-cible-corrige-2.*`, `parcours-final-cible-corrige-3.*`, `parcours-final-cible-corrige-4.*`. |
| `node TD5/tests/lancer.mjs` (parcours corrigé final) | `Guide visible et repliable`; sélection carte/GPS; réponses malformées et HTML inerte; annulation d’une réponse obsolète et choix de la dernière destination; simulation, cap, pause/rejouer/arrivée/restauration; GPS/caméra/AR; voix simulée et diagnostics expurgés. | Vide; code 0. `parcours-final-cible-corrige-5.stdout.txt`, `.stderr.txt`, `.exit.txt`. |
| `npm.cmd --prefix TD5/tests test` (recette finale après corrections) | 23/23 tests Node; fuzz 10 000; 10/10 mutations; suites Playwright standard/avancée; route multi-étapes conservée après zoom et quatre vues; monument, transitions et course de visibilité; aucun échec signalé par la commande. | Vide; code 0. `recette-finale-archive14.stdout.txt`, `.stderr.txt`, `.exit.txt`. |
| `node TD5/tests/cartographie-p0-reel.mjs --paris` | Chromium 158, MapLibre 6.22.0; quatre vues, route et point final conservés; 23 statuts de tuiles IGN HTTP 200; aucune erreur navigateur. Dans satellite/hybride, `styleLoaded=false`, `tilesLoaded=false`, `imageryLoaded=false` après l’attente plafonnée à 12 s. Captures inspectées; une tuile apparaît blanche. Cause inconnue, donc ce contrôle reste bloqué sur le chargement complet Paris. | La tentative avec assertions strictes `styleLoaded/tilesLoaded=true` a correctement échoué au premier P0 satellite : code 1, `maplibre-p0-paris-final.*`. La dernière exécution rapportant les états réellement observés passe avec code 0 : `maplibre-p0-paris-observe.*`; elle ne transforme pas l’état incomplet en réussite complète. |
| `pwsh.exe -NoProfile -File TD5\logs\raw\archive14-final-audit.ps1` et `git diff --check` | Première invocation de l’outil d’audit échouée au parsing d’une apostrophe typographique dans un littéral PowerShell; texte remplacé par une formulation ASCII, sans toucher à l’application. Reprise : HEAD/origin stables; changements uniquement TD5; diff propre; 62 empreintes, aucun fichier interdit; scan texte sans secret/chemin privé; SHA-256 local/Drive concordants et entrée Drive unique. | Première invocation : `ParserError`, code 1 (`archive14-final-audit.stderr.txt`). Après correction : stderr vide, code 0 (`archive14-final-audit-final.*`). |

### Création et remise de l’archive 14 — 13 décembre 2026

| Commande/action exacte | Entrées et stdout/résultat observés | stderr / code |
|---|---|---|
| `pwsh.exe -NoProfile -File TD5\logs\raw\build-archive14.ps1` | Entrée : état local de `TD5/`, changements suivis depuis `2f941b82cddb6c93522bdffc19e9ff8ea1057f1e` et nouveaux fichiers TD5; sortie visée : `$env:USERPROFILE\Downloads\14 - TD5 - AR Navigator - stabilisation finale - 13 décembre 2026.zip`. La construction de contrôle a copié 58 fichiers TD5; manifeste : 62 entrées; extraction neuve : 63 fichiers; 0 fichier interdit; tous les SHA-256 du manifeste correspondent (`EXTRACTION_HASH_CHECK=PASS`). | Vide; code 0. Sorties exactes : `../logs/raw/archive14-build.stdout.txt`, `.stderr.txt`, `.exit.txt`. |
| `google_drive_upload_file(file_uri="$env:USERPROFILE\Downloads\14 - TD5 - AR Navigator - stabilisation finale - 13 décembre 2026.zip", file_name="14 - TD5 - AR Navigator - stabilisation finale - 13 décembre 2026.zip", mime_type="application/zip", parent_folder_id="1GRDcru-4RHSE3CZDLpsY88P3ivOmrrCI")` | Réponse `success=true`; ID `14z_zHqdT9E8hzFvUWzLt8v5KBZJfO-r8`; taille 7 245 072 octets; SHA-256 Drive `940aafa89707ae97801667b9caa31609c0bd2231e464a55f50fdab8e3e6121dc`, identique à la somme locale. La liste du dossier retrouve le fichier au bon nom. URL : `https://drive.google.com/file/d/14z_zHqdT9E8hzFvUWzLt8v5KBZJfO-r8/view?usp=drivesdk`. | Action de connecteur, sans code de processus shell; réponse acceptée et métadonnées relues. Résultat structuré local sous `../logs/raw/drive-archive14-initial.json`. |
| `google_drive_update_file(fileId="14z_zHqdT9E8hzFvUWzLt8v5KBZJfO-r8", file_uri="$env:USERPROFILE\Downloads\14 - TD5 - AR Navigator - stabilisation finale - 13 décembre 2026.zip", mime_type="application/zip")`, puis `google_drive_get_file_metadata({fileId:"14z_zHqdT9E8hzFvUWzLt8v5KBZJfO-r8"})` et `google_drive_list_folder({url:"https://drive.google.com/drive/folders/1GRDcru-4RHSE3CZDLpsY88P3ivOmrrCI", top_k:100})` | Le paquet inclut le reçu Drive ci-dessus. Il est remplacé en place, même ID et URL, sans doublon. La dernière relecture confirme le nom, MIME, taille et SHA-256 égaux au fichier local; la liste retrouve une seule archive 14. | Actions connecteur, sans code de processus shell; résultats structurés de remplacement et de relecture sous `../logs/raw/drive-archive14-final.json`. |

Le P0 Nice n’a pas été relancé : la preuve antérieure `maplibre-p0.stdout.txt` rapporte quatre vues chargées, 24 tuiles IGN HTTP 200 et zéro erreur navigateur. Le code fonctionnel n’a pas été changé après la recette finale; les contrôles complémentaires Paris ne sont pas envoyés à OSRM.

### Réduction du périmètre et recette essentielle — 13 décembre 2026

| Commande exacte | Entrées et stdout observés | stderr / code |
|---|---|---|
| `npm.cmd --prefix TD5/tests test:essentiel` | Entrée : appel direct au script npm sans le sous-ordre requis. stdout : `Unknown command: "test:essentiel"`, puis suggestion d’utiliser `npm run test:essentiel`; aucun test n’a démarré. | Vide; 1. Sorties : `logs/raw/simplification-essentielle-01.stdout.txt`, `.stderr.txt`, `.exit.txt`. Erreur de syntaxe du lancement, pas du produit. |
| `npm.cmd --prefix TD5/tests run test:essentiel` | Entrées de navigateur simulées : tuiles interceptées, IGN et routed-foot fictifs, GPS Chromium à Nice; viewport 390 × 844. stdout : `tests 19`, `pass 19`, `fail 0`; parcours mobile confirme fixture de démo non chargée, recherche, texte hostile rendu inerte, route dessinée avec `900 m · Durée estimée 12 min`, une requête routed-foot, démarrage/arrêt GPS; transitions caméra/GPS libèrent moteurs, pistes et minuteurs. Navigateur : Chromium 158.0.8127.108. | Vide; 0. Sorties intégrales : `logs/raw/simplification-essentielle-02.stdout.txt`, `.stderr.txt`, `.exit.txt`. Aucun service cartographique public n’a reçu les requêtes de ce test. |

Décision : ne pas relancer `npm test` exhaustif ni les mesures avancées. La dernière recette longue était déjà passée avant le changement de périmètre; cette recette courte contrôle les changements de l’interface et le socle requis. Les états MapLibre à Paris sont documentés sous T06 et ne sont pas requalifiés de réussis par ce parcours Leaflet.

Le remplacement de l’ancien ZIP local à son emplacement initial a été refusé par la politique de l’environnement avant lancement d’un processus. Aucun stdout, stderr ni code de processus n’existe pour ce rejet, et aucun fichier n’a été supprimé. La construction a été redirigée vers un nouveau nom local; l’archive Drive 14 a ensuite été remplacée en place.

| Commande/action exacte | Entrées et stdout/résultat observés | stderr / code |
|---|---|---|
| `pwsh.exe -NoProfile -File TD5\logs\raw\build-archive14.ps1` | Entrée : état TD5 au périmètre simplifié; sortie locale distincte `14 - TD5 - AR Navigator - version simplifiée - 13 décembre 2026.zip`. `FILES_COPIED=59`, `MANIFEST_ENTRIES=63`, `EXTRACTED_FILE_COUNT=64`, `FORBIDDEN_FILES=0`, `EXTRACTION_HASH_CHECK=PASS`. La sortie détaillée (taille/SHA locaux) est dans `logs/raw/simplification-archive14-build.stdout.txt`; ces deux valeurs sont gardées hors des documents embarqués pour éviter l’auto-référence lors du dernier empaquetage. | Vide; 0 (`simplification-archive14-build.*`). |
| `google_drive_update_file(fileId="14z_zHqdT9E8hzFvUWzLt8v5KBZJfO-r8", file_uri="$env:USERPROFILE\\Downloads\\14 - TD5 - AR Navigator - version simplifiée - 13 décembre 2026.zip", mime_type="application/zip")`; puis relecture métadonnées et dossier | L’action a été acceptée, ID inchangé, titre inchangé; taille lue `7 260 102`, SHA-256 `b44fa7d7b64cf8319b773f8c910811e0c0c97f47e336695076e7bc5ca82f66a7` égale au ZIP local, une archive 14 trouvée. Cette version intermédiaire a été remplacée après insertion des reçus finaux dans les documents. | Connecteur Drive; action acceptée. Résultat structuré archivé localement; journaux bruts exclus du ZIP. |

| `pwsh.exe -NoProfile -File TD5\logs\raw\build-archive14.ps1` | Entrée : arborescence TD5 et documents de clôture; sortie locale `14 - TD5 - AR Navigator - version simplifiée livraison - 13 décembre 2026.zip`. `FILES_COPIED=59`, `MANIFEST_ENTRIES=63`, `EXTRACTED_FILE_COUNT=64`, `FORBIDDEN_FILES=0`, `EXTRACTION_HASH_CHECK=PASS`. Sorties intégrales `logs/raw/simplification-archive14-livraison-build.*`; taille et SHA-256 finaux restent hors du contenu. | Vide; 0. |
| `google_drive_update_file(fileId="14z_zHqdT9E8hzFvUWzLt8v5KBZJfO-r8", file_uri="$env:USERPROFILE\\Downloads\\14 - TD5 - AR Navigator - version simplifiée livraison - 13 décembre 2026.zip", mime_type="application/zip")`, puis `google_drive_get_file_metadata({fileId:"14z_zHqdT9E8hzFvUWzLt8v5KBZJfO-r8"})` et `google_drive_list_folder({url:"https://drive.google.com/drive/folders/1GRDcru-4RHSE3CZDLpsY88P3ivOmrrCI", top_k:100})` | L’action finale est acceptée sous le même ID et titre; relecture confirme taille/SHA-256 du paquet local et une seule entrée dans le dossier. SHA-256 et taille exacts conservés dans le reçu externe `logs/raw/drive-archive14-final.json` et le bilan, pas dans le ZIP qui les mesure. | Connecteur Drive; action et lectures terminées; sorties structurées locales. |

Le contenu Drive est remplacé au même identifiant et la clôture se fonde sur la dernière archive reconstruite après mise à jour documentaire. Les valeurs d’empreinte et de taille de cette version finale sont conservées hors de l’archive dans `logs/raw/drive-archive14-final.json` et le bilan externe, pour éviter l’auto-référence.

## Stabilisation du trajet multi-étapes et archive distincte — 13 décembre 2026

| Commande/action exacte | Entrées et stdout observés | stderr / code |
|---|---|---|
| `npm.cmd --prefix TD5/tests run test:finalisation` | Chromium `158.0.8127.108`; scénarios réseau et GPS interceptés, carte chargée pour le parcours MapLibre. stdout : `19/19` tests Node; les scénarios essentiels, transitions AR/GPS, simulation, MapLibre et monument passent. La partie cartographique affiche `[TEST] MapLibre réel : départ manuel sans GPS, étape intermédiaire, destination et itinéraire recalculé en trois points.`, puis confirme le tracé après zoom et dans les quatre vues, sans nouvel appel de routage. La recette vérifie aussi le chemin sur ses cinq sommets et les trois repères. | `stderr` vide; code `0`. Traces complètes : `logs/raw/stabilisation-recette-finale-02.stdout.txt`, `.stderr.txt`, `.exit.txt`. La première recette consolidée avait échoué uniquement sur une assertion de test devenue obsolète (`2 indications` dans le résumé); l’assertion a été changée pour compter les éléments de la liste d’étapes, puis la recette complète a réussi. Traces avant/après : `stabilisation-recette-consolidee.*`, `stabilisation-recette-finale-02.*`. |
| `node TD5/tests/cartographie-p0-reel.mjs --mobile` | Chromium `158.0.8127.108`, émulation Playwright `390 × 844`; tuiles MapLibre/IGN réelles, route de démonstration. stdout : huit réponses IGN HTTP 200, zéro erreur navigateur; plan et 3D terminent leur chargement. Satellite/hybride gardent les couches de route et de destination, mais le statut de fin de chargement reste faux et des bandes de tuiles manquent. | `stderr` vide; code `0`. Sorties : `logs/raw/stabilisation-p0-nice-mobile.stdout.txt`, `.stderr.txt`, `.exit.txt`. Émulation de navigateur, pas un téléphone réel. |
| `node TD5/logs/raw/stabilisation-services-publics.mjs` | Une recherche IGN et une requête routed-foot, coordonnées de démonstration publiques à Nice : `{"ign":{"status":200,"results":1},"routedFoot":{"status":200,"code":"Ok","distanceMeters":788.4,"durationSeconds":639,"steps":11,"modes":["walking"],"geometryPoints":60}}`. Une requête par service; aucune boucle ni charge de test. | `stderr` vide; code `0`. Traces : `logs/raw/stabilisation-services-publics.stdout.txt`, `.stderr.txt`, `.exit.txt`; le petit script de vérification reste dans `logs/raw/` et ne fait pas partie du livrable. |
| `pwsh.exe -NoProfile -File TD5\logs\raw\build-archive14-cloture.ps1` et première tentative de `audit-archive14-cloture.ps1` | Aucun audit n’a démarré lors des erreurs de parseur. PowerShell a interprété l’apostrophe typographique `’` dans une chaîne délimitée par apostrophes comme un terminateur, puis a signalé `Unexpected token 'a'`. Les messages concernés ont été passés en chaînes à guillemets doubles; le motif de secrets emploie `\x22` et `\x27` pour éviter les guillemets imbriqués. | stdout vide pour la première commande; stderr de parseur, code `1`. Les observations et codes sont conservés dans `archive14-cloture-script-failure-01.*` et `archive14-cloture-git-failure-01.*`. |
| `pwsh.exe -NoProfile -File TD5\logs\raw\audit-archive14-cloture.ps1` | `BRANCH=main`; `HEAD=ORIGIN_MAIN=2f941b82cddb6c93522bdffc19e9ff8ea1057f1e`; `DIVERGENCE=0 0`; 22 suivis modifiés, 28 non suivis, 0 staged; tous les changements sous TD5; 0 changement TD1–TD4 et racine; `DIFF_CHECK=PASS`; `FINAL_GIT_AUDIT=PASS`. | stdout complet dans `archive14-cloture-git.stdout.txt`; stderr vide; code `0`. |
| `pwsh.exe -NoProfile -File TD5\logs\raw\build-archive14-cloture.ps1 -ArchiveName "14 - TD5 - Stabilisation fonctionnelle et cartographie - archive finale stable.zip"` | Entrée : arborescence TD5 après la mise à jour des documents avec l’ID, l’URL Drive et le résultat de remplacement final. Le contrôle vérifie les fichiers requis, génère le manifeste, scanne les textes, crée le ZIP, l’extrait dans un répertoire temporaire, revérifie les tailles/SHA-256 et refuse toute entrée interdite. Résultat attendu, confirmé lors de la préconstruction : 70 fichiers copiés, 70 empreintes revérifiées, 71 entrées extraites avec le manifeste, aucun fichier interdit, 48 textes scannés, aucune correspondance sensible, `EXTRACTION_HASH_CHECK=PASS`. La sortie finale est dans `logs/raw/archive14-cloture-finale.stdout.txt`. | stderr vide; code `0`. Sorties intégrales dans `archive14-cloture-finale.*`; SHA-256 et taille finales communiquées hors ZIP dans le bilan. |
| `google_drive_upload_file(...)`, puis `google_drive_get_file_metadata(...)` et `google_drive_list_folder(...)` | Le connecteur a créé un fichier distinct dans le dossier TD5 : ID `1yommHq_rGQapE7PCQujOuI3lrXXRtCF8`, titre « 14 - TD5 - Stabilisation fonctionnelle et cartographie - 13 décembre 2026.zip ». La lecture de la liste retrouve une seule occurrence; l’archive préexistante `14z_zHqdT9E8hzFvUWzLt8v5KBZJfO-r8` garde son titre, sa taille et son horodatage. L’ID et l’URL du nouveau fichier sont consignés dans `ETAT_PROJET.md`. Le chemin local absolu est omis du document partagé. |
| `google_drive_update_file(fileId="1yommHq_rGQapE7PCQujOuI3lrXXRtCF8", file_uri=<ZIP local final>, mime_type="application/zip")`, puis `google_drive_get_file_metadata(...)` et `google_drive_list_folder(...)` | La dernière actualisation conserve l’ID `1yommHq_rGQapE7PCQujOuI3lrXXRtCF8`. La lecture après écriture confirme que la taille et le SHA-256 Drive égalent ceux du ZIP local, qu’une seule entrée de cette campagne figure dans le dossier, et que l’archive précédente est restée inchangée. Les valeurs finales sont dans le reçu externe `logs/raw/drive-archive14-route-etape-final.json` et le bilan, pas dans le ZIP qui les mesure. | Le premier sérialiseur de reçu a échoué après l’envoi (`ReferenceError: TextEncoder is not defined`). Aucun nouvel upload n’a été déclenché à cause de cette erreur; l’état a été relu. Le reçu final a été écrit après lecture des métadonnées; l’appel connecteur n’a pas de code shell. |
| `google_drive_update_file(fileId="1yommHq_rGQapE7PCQujOuI3lrXXRtCF8", file_uri=<ZIP final reconstruit après les preuves>, mime_type="application/zip")`, puis `google_drive_get_file_metadata({fileId:"1yommHq_rGQapE7PCQujOuI3lrXXRtCF8"})` et `google_drive_list_folder({url:"https://drive.google.com/drive/folders/1GRDcru-4RHSE3CZDLpsY88P3ivOmrrCI",top_k:100})` | Le connecteur confirme `success=true`, l’ID est conservé et le ZIP final est lu depuis le dossier Drive. La relecture confirme taille et SHA-256 identiques au ZIP local, une seule entrée pour l’ID de cette campagne; l’archive précédente conserve son ID, son titre, sa taille, son empreinte et son horodatage. Le reçu `logs/raw/drive-archive14-route-etape-final.json` contient les valeurs numériques et est exclu du paquet pour ne pas s’auto-référencer. | Connecteur Drive; action puis lectures réussies. Les outils Drive ne renvoient pas de code shell; résultat et métadonnées structurés. |

La capture `docs/preuves/TD5-20261213-NICE-ROUTE-ETAPE-ZOOM-MOBILE.png` illustre un scénario Playwright séparé : les noms et la réponse OSRM y sont simulés. La nouvelle preuve à données de route réelles est décrite dans la section suivante et dans `docs/preuves/TD5-20261213-CARTOGRAPHIE-IMAGES.txt`.

## Vérification d’un trajet à trois jalons après ajout d’étape — 13 décembre 2026

| Commande exacte | Entrées et stdout observés | stderr / code |
|---|---|---|
| `node 'TD5\logs\raw\capture-route-multietape-final.mjs'` | Un appel public FOSSGIS `routed-foot` pour les points de démonstration vérifiés auparavant par IGN : UNPI 06 Nice → Jardin Albert 1er → Musée de la Photographie Charles Nègre. stdout exact : `{"service":"FOSSGIS routed-foot","status":200,"code":"Ok","waypoints":3,"distanceMeters":1700.8,"durationSeconds":1366.4,"walkingSteps":23,"geometryPoints":115,"modes":["walking"]}`. La réponse brute est locale, dans `logs/raw/nice-route-multietape-reponse-20261213.json`, et exclue du ZIP. | stderr vide; processus Node `0`. Traces : `capture-route-multietape-final.stdout.txt`, `.stderr.txt`, `.exit.txt`. Une seule requête au serveur public. |
| `node 'TD5\logs\raw\capture-route-multietape-ui.mjs'` | Chromium `158.0.8127.108`, viewport bureau `1440 × 900`. Entrées géocodage simulées à partir des points IGN de démonstration; le premier trajet à deux points est une réponse de test, puis l’ajout de Jardin déclenche le second calcul alimenté par la réponse routed-foot réelle enregistrée ci-dessus. stdout exact : `LIVE_ROUTE {"status":200,"code":"Ok","distanceMeters":1700.8,"durationSeconds":1366.4,"walkingSteps":23,"geometryPoints":115,"mode":"walking"}`; `BROWSER_CHECK {"browser":"158.0.8127.108","viewport":"1440x900","geocodingRequests":6,"routeRequests":2,"points":3,"routePoints":115,"zoomBefore":15.183751848591774,"zoomAfter":16.171715492059135,"routeVisible":true,"fullRouteInitiallyInFrame":true,"pageErrors":0,"captures":["TD5-20261213-NICE-ROUTE-ETAPE-OSRM-REEL-DESKTOP.png","TD5-20261213-NICE-ROUTE-ETAPE-OSRM-REEL-ZOOM-DESKTOP.png"]}`. Les captures n’affichent que la carte; après zoom, la portion visible est dessinée et la géométrie complète reste chargée. | stderr vide; processus Node `0`. Traces : `capture-route-multietape-ui.stdout.txt`, `.stderr.txt`, `.exit.txt`. Le navigateur intercepte IGN et routed-foot; aucun service de recherche n’a reçu les six requêtes Playwright. |

**Échecs de l’instrumentation et corrections.** Aucun de ces échecs ne venait de l’application. Première exécution : stdout vide; stderr `locator.waitFor: Timeout 10000ms exceeded` sur `#resultats button`; code Node `1`. Le faux géocodeur ne reconnaissait pas « Musée » sans accent; le script normalise maintenant les diacritiques. Deuxième exécution : stdout `SEARCH_DIAGNOSTIC {"role":"destination","requests":4,"queries":[{"q":"UNPI 06 Nice, 21 Rue Alberti, 06000 Nice","index":null},{"q":"UNPI 06 Nice, 21 Rue Alberti, 06000 Nice","index":"poi"},{"q":"Musée de la Photographie Charles Nègre, Nice","index":null},{"q":"Musée de la Photographie Charles Nègre, Nice","index":"poi"}],"status":"Aucun résultat IGN.","errors":[]}`; stderr `Le géocodage simulé n’a pas rendu de résultat`; code `1`. Après normalisation, l’assertion `Ordre des coordonnées de la requête différent du départ, étape, destination.` a échoué, code `1`, car le test comparait la demande aux `waypoints.location` d’OSRM, points accrochés au réseau légèrement décalés. Elle compare maintenant l’URL aux trois points sélectionnés. Troisième exécution : stdout `ROUTE_DIAGNOSTIC` observait déjà `routeRequests=2`, `points=3`, `routePoints=115`, `routeVisible=true`, résumé `1,7 km · Durée estimée 23 min` et `errors=[]`; stderr `page.waitForFunction: Timeout 20000ms exceeded`; code `1`. Le script lisait `routePoints` sur la promesse d’une fonction asynchrone sans l’attendre. Il attend maintenant le résumé visible puis lit l’état via `page.evaluate`. Les fichiers `capture-route-multietape-ui.*` conservent les stdout/stderr/code de la dernière exécution réussie; ces extraits rapportent les sorties intermédiaires observées. Aucun code applicatif n’a été modifié pour ces erreurs de test.

| Commande exacte | Entrées et stdout observés | stderr / code |
|---|---|---|
| `pwsh.exe -NoProfile -File 'TD5\logs\raw\build-archive14-cloture.ps1' -ArchiveName '14 - TD5 - Stabilisation fonctionnelle et cartographie - livraison vérifiée 2026-12-13.zip'` | Entrée : état TD5 documenté et captures cartographiques, sans `logs/raw`. stdout : `FILES_COPIED=72`, `MANIFEST_ENTRIES=72`, `EXTRACTED_FILES=73`, `MANIFEST_HASHES_VERIFIED=72`, `FORBIDDEN_ENTRIES=0`, `TEXT_FILES_SCANNED=48`, `SENSITIVE_MATCHES=0`, `EXTRACTION_HASH_CHECK=PASS`. L’archive a été extraite dans un répertoire temporaire; chaque empreinte du manifeste a été recalculée. | stderr vide; processus `0`. Traces de construction conservées localement sous `logs/raw/archive14-route-build-livraison.*`; SHA-256 et taille communiqués hors ZIP et ne s’auto-référencent pas. |

La commande `pwsh.exe -NoProfile -File 'TD5\logs\raw\build-archive14-cloture.ps1' -ArchiveName '14 - TD5 - Stabilisation fonctionnelle et cartographie - livraison finale.zip'` a été refusée avant écriture car ce chemin existait déjà. stdout vide; stderr `La sortie existe déjà; aucun fichier ne sera remplacé.`; code `1`. Aucun fichier n’a été modifié. Un nom nouveau a été vérifié absent, puis utilisé pour la construction finale. Sorties : `logs/raw/archive14-route-build-final.*`.

## Actualisation après contrôle visuel — 13 décembre 2026

| Commande/action exacte | Entrées et stdout observés | stderr / code |
|---|---|---|
| `& '.\TD5\logs\raw\build-archive14-cloture.ps1' -ArchiveName '14 - TD5 - Stabilisation visuelle essentielle - 13 décembre 2026.zip'` | Entrée : TD5 documenté et captures de la recette, script excluant `logs/raw`, dépendances, fichiers temporaires et secrets. stdout : `ARCHIVE_NAME=14 - TD5 - Stabilisation visuelle essentielle - 13 décembre 2026.zip`; `FILES_COPIED=81`; `MANIFEST_ENTRIES=81`; `EXTRACTED_FILES=82`; `MANIFEST_HASHES_VERIFIED=81`; `FORBIDDEN_ENTRIES=0`; `TEXT_FILES_SCANNED=48`; `SENSITIVE_MATCHES=0`; `ZIP_BYTES=17877210`; `EXTRACTION_HASH_CHECK=PASS`. SHA-256 local : `e1992f05a183eb60b98fdcbc2372709a8067616776c4e032bf4c7d5182189c17`. | stderr vide; processus `0`. Le script a extrait l’archive et vérifié les 81 empreintes du manifeste. |
| `google_drive_update_file(fileId="14z_zHqdT9E8hzFvUWzLt8v5KBZJfO-r8", file_uri=<chemin absolu local du ZIP>, mime_type="application/zip")`, puis `google_drive_get_file_metadata({fileId:"14z_zHqdT9E8hzFvUWzLt8v5KBZJfO-r8"})` | L’actualisation a conservé l’identifiant Drive existant. Relecture du premier ZIP après la recette : taille `17877210`, SHA-256 `e1992f05a183eb60b98fdcbc2372709a8067616776c4e032bf4c7d5182189c17`, URL `https://drive.google.com/file/d/14z_zHqdT9E8hzFvUWzLt8v5KBZJfO-r8/view?usp=drivesdk`. | `success=true`; lecture des métadonnées terminée. Aucun partage ni courriel de notification n’a été déclenché. L’archive est régénérée une dernière fois après l’ajout de cette trace; le SHA-256 final est communiqué hors du ZIP. |

| `npm.cmd --prefix TD5/tests run test:voix` | Entrée : clic sur la recherche vocale; `SpeechRecognition` simulé fournit `Tour Eiffel`; deux réponses IGN fictives (adresse et point d’intérêt); clic de sélection puis arrêt/redémarrage avec callback tardif. stdout : recherche remplie; deux résultats; sélection explicite; transcription absente des logs; ancienne session ignorée; `Erreurs JavaScript non gérées : 0`; captures `TD5-VOIX-RECHERCHE-SIMULEE-RESULTATS-20261213192604.png` et `TD5-VOIX-RECHERCHE-SIMULEE-CHOIX-20261213192604.png`. | stderr vide; code `0`. Sorties brutes : `logs/raw/recette-vocale-final.stdout.txt`, `.stderr.txt`, `.exit.txt`. Les captures initiales du mock de tuiles HTTP 204 sont conservées sous le suffixe `HTTP204`; le scénario final utilise une tuile SVG fictive. Aucune requête IGN, OSRM ou OSM n’a été envoyée pendant ce test. |
| `node .\TD5\tests\recette-annonces-visuelle.mjs` | Entrée : activer les annonces, rechercher et choisir `Départ test` puis `Arrivée test`; réponses IGN et route OSRM interceptées. stdout : bouton actif avec `aria-pressed=true`; un calcul simulé de 134 m annonce `Itinéraire piéton calculé.` en `fr-FR`; désactivation rétablit `aria-pressed=false` et annule SpeechSynthesis; zéro erreur JavaScript. Capture : `TD5-ANNONCES-SIMULEES-20261213193305.png`. | stderr vide; code `0`. Sorties brutes : `logs/raw/recette-annonces-visuelle.stdout.txt`, `.stderr.txt`, `.exit.txt`. Aucun service public n’a été contacté. Deux premiers essais du script ont échoué sur un texte d’attente incorrect puis sur le mock SpeechSynthesis; corrections détaillées dans `docs/JOURNAL.md`. |
| `node --test TD5/tests/annonces.test.mjs` | stdout : `tests 3`, `pass 3`, `fail 0`, `duration_ms 188.128`. Couvre le silence par défaut, 500 états identiques sans répétition, callback d’ancienne annonce, annulation et absence de l’API. | stderr vide; code `0`. Sorties brutes : `logs/raw/annonces-node-test.stdout.txt`, `.stderr.txt`, `.exit.txt`. |
| `& '.\TD5\logs\raw\build-archive14-cloture.ps1' -ArchiveName '14 - TD5 - Recette humaine simulée et vocales - 13 décembre 2026.zip'` | Entrée : TD5 complet avec scripts de recette vocale, captures relues et documents actualisés. stdout : `FILES_COPIED=90`; `MANIFEST_ENTRIES=90`; `EXTRACTED_FILES=91`; `MANIFEST_HASHES_VERIFIED=90`; `FORBIDDEN_ENTRIES=0`; `TEXT_FILES_SCANNED=50`; `SENSITIVE_MATCHES=0`; `EXTRACTION_HASH_CHECK=PASS`. | stderr vide; code `0`. Les octets et SHA-256 précis sont dans le reçu local exclu de l’archive `logs/raw/archive14-recette-vocale-final.*`; le contenu Drive a été remplacé sur le même identifiant et relu, reçu `logs/raw/drive-archive14-recette-vocale-final.json`. |
| `& '.\TD5\logs\raw\build-archive14-cloture.ps1' -ArchiveName '14 - TD5 - AR Navigator - responsive téléphone vérifié - 13 décembre 2026.zip'` (passe de contrôle avant l’ajout de cette ligne) | Entrée : TD5 et captures responsive présentes; le script copie le seul dossier TD5, crée un manifeste SHA-256, extrait le ZIP et recalcule chaque empreinte. stdout observé : `ARCHIVE_NAME=14 - TD5 - AR Navigator - responsive téléphone vérifié - 13 décembre 2026.zip`; `FILES_COPIED=109`; `MANIFEST_ENTRIES=109`; `EXTRACTED_FILES=110`; `MANIFEST_HASHES_VERIFIED=109`; `FORBIDDEN_ENTRIES=0`; `TEXT_FILES_SCANNED=51`; `SENSITIVE_MATCHES=0`; `EXTRACTION_HASH_CHECK=PASS`. Le ZIP intermédiaire a été conservé dans `logs/raw` et sera exclu de la version remise. | stderr vide; code `0`. La ligne a ensuite été ajoutée à la documentation; le paquet final est reconstruit avec le même inventaire. Taille et SHA-256 du paquet remis sont dans le reçu exact `logs/raw/archive14-responsive-final.*`, hors du ZIP pour éviter l’auto-référence. |
| `node .\TD5\tests\responsive-visuel.mjs` (premier essai paysage) | Viewports 320×568, 390×844, 844×390; serveur local éphémère, tuiles OSM remplacées par SVG vides. stdout : documentWidth `320/390/844`, `guideOpen=false`, paysage `searchTop=434`, `mapTop=184`, `visibleMapHeight=160`, aucune petite cible. | stderr : `[TEST][ERROR] AssertionError: Le guide masque la recherche au chargement sur un viewport téléphone.`; code `1`. L’assertion portrait était appliquée à tort au paysage après le choix de placer la carte en premier. Sorties exactes : `logs/raw/responsive-visuel-tentative1.stdout.txt`, `.stderr.txt`, `.exit.txt`. |
| `node .\TD5\tests\responsive-visuel.mjs` (après correction de l’assertion) | stdout exact : 320×568 `documentWidth=320`, `guideOpen=false`, `searchTop=370`, `mapTop=897`, `map=264x244`, `visibleMapHeight=0`; 390×844 `documentWidth=390`, `guideOpen=false`, `searchTop=353`, `mapTop=792`, `map=333x363`, `visibleMapHeight=52`; 844×390 `documentWidth=844`, `guideOpen=false`, `searchTop=434`, `mapTop=184`, `map=468x160`, `visibleMapHeight=160`; `smallTargets=[]`; captures finales enregistrées. | stderr vide; code `0`. Captures relues : `TD5-RESPONSIVE-320x568-20261213195553.png`, `TD5-RESPONSIVE-390x844-20261213195553.png`, `TD5-RESPONSIVE-844x390-20261213195553.png`. Sorties exactes : `logs/raw/responsive-visuel-final.stdout.txt`, `.stderr.txt`, `.exit.txt`. |
| `npm.cmd --prefix TD5/tests run test:essentiel` (première exécution après le repli des options) | stdout : 19/19 tests Node réussis et parcours essentiel réussi. Le scénario de transition attendait `#annonces-vocales` visible, alors que le volet Options fermé le masque volontairement. | stderr : `locator.waitFor: Timeout 30000ms exceeded`, attente de visibilité de `#annonces-vocales`; code `1`. Défaut d’attente du test corrigé vers `state: "attached"`; aucun défaut produit. |
| `node .\TD5\tests\lancer.mjs --transitions-ciblees` | Entrées : Chromium, tuiles fictives, géolocalisation simulée; navigation entre page monument et app, démarrage/arrêt GPS et contrôles AR/boussole. stdout : `Suivi GPS simulé arrêté lors des navigations et après arrêt manuel; AR/boussole désactivés sans appel caméra, permission capteur ni chargement Babylon.js.` | stderr vide; code `0`. |
| `npm.cmd --prefix TD5/tests run test:essentiel` (recette après correction) | Entrées : clic sur Aide, clic sur Rechercher, résultats IGN fictifs, itinéraire routé fictif, commandes GPS, détails repliés, simulation et navigation entre pages. stdout complet : `logs/raw/ux-ergonomie-20261214-02.stdout.txt`; 19 tests, pass 19, fail 0; parcours mobile et transitions terminés. | stderr vide; code `0`; reçu `logs/raw/ux-ergonomie-20261214-02.stderr.txt`, `.exit.txt`. |
| `node .\TD5\tests\responsive-visuel.mjs` (après réorganisation de la recherche) | Tuiles SVG fictives. stdout : `320x568` `documentWidth=320`, `searchTop=178`, `mapTop=240`, `visibleMapHeight=295`; `390x844` `documentWidth=390`, `searchTop=178`, `mapTop=240`, `visibleMapHeight=439`; `844x390` `documentWidth=844`, `searchTop=139`, `mapTop=201`, `visibleMapHeight=189`; les trois `smallTargets=[]`. Captures `TD5-RESPONSIVE-*-20261214223127.png`. | stderr vide; code `0`; aucune petite zone tactile ni débordement horizontal. Émulation Chromium uniquement. |

## Recontrôle de publication et de remise — 15 décembre 2026

| Commande ou opération | Entrées et stdout observés | stderr et code |
|---|---|---|
| `pwsh.exe -NoProfile -File TD5\logs\raw\verify-publication-state-20261215.ps1` | Vérification locale et requête HTTP en lecture seule. `git diff --check` sans sortie; `HEAD=origin/main=1670d024c3bf57ebf1872f53263d890d72987eab`; aucun diff dans TD1 à TD4. Pages répond `HTTP=200`, corps `10921` octets, SHA-256 `9a36d1334cd24c3c5d0dd0440e5e247af531981165b9c6256932ac6248dcdaf4`. La page contient l’ancien texte long et ne contient pas l’état AR désactivé local. Le HTML local fait `8638` octets et porte le SHA-256 `87d59a50ef934a964932f9c53205402ab8a45714270dd8091609773c3e9068fc`. `git status --short` et les sorties complètes sont dans `logs/raw/publication-state-20261215.stdout.txt`, `.stderr.txt`, `.exit.txt`. | stderr vide; code `0`. Aucun test applicatif relancé, car le code n’a pas changé depuis la recette consignée. |
| `google_drive_get_file_metadata({fileId:"1GqYw3xtKGyotQUDK_sBvNz0AALoxBseh"})` | L’archive 16 existe dans le dossier TD5. Taille `19623140` octets et SHA-256 `af010d09067eb93f880b80c5002cd38d7e634f6c628814fba9cc088864dec35b`. URL `https://drive.google.com/file/d/1GqYw3xtKGyotQUDK_sBvNz0AALoxBseh/view?usp=drivesdk`. | `Action completed`; le connecteur ne fournit pas de code de processus. |
| Première commande de contrôle exécutée avec un répertoire de travail mal recopié | Git a répondu `fatal: not a git repository`; les lectures locales ont échoué avec `path not found`. Aucun fichier n’a été modifié. Le contrôle a ensuite été relancé depuis le répertoire du dépôt avec le script ci-dessus. | Sortie combinée de l’outil; code `1`. L’incident est une erreur de chemin de l’appel, pas une erreur du projet. |

| `pwsh.exe -NoProfile -File TD5\logs\raw\build-archive16-final8.ps1` | Reconstruction après consignation du contrôle Pages. `PACKAGE_SOURCE_FILES=118`; `MANIFEST_ENTRIES_VERIFIED=118`; `ZIP_FILE_ENTRIES=119`; `FORBIDDEN_ENTRIES=0`; `SHA256_MISMATCHES=0`; `ARCHIVE_BYTES=19624901`; `ARCHIVE_SHA256=cc3afeac020f67efb8df8415a0bf30a8bec7c760221b81a35865c524ffa311a0`. | stderr vide; code `0`; reçus `logs/raw/archive16-final8-build.*`. |
| `pwsh.exe -NoProfile -File TD5\logs\raw\scan-archive16.ps1 -ArchivePath 'TD5\logs\raw\16 - TD5 - Stabilisation mobile - 15 decembre 2026 FINAL8.zip'` | `ZIP_ENTRIES=119`; `TEXT_FILES_SCANNED=52`; `FORBIDDEN_ENTRIES=0`; `SENSITIVE_PATTERN_FILES=0`. | stderr vide; code `0`; reçus `logs/raw/archive16-final8-scan.*`. |
| `google_drive_update_file(fileId="1GqYw3xtKGyotQUDK_sBvNz0AALoxBseh", file_uri=<archive FINAL8>, mime_type="application/zip")`, puis `google_drive_get_file_metadata(...)` | La première transmission a échoué avant envoi à cause d’un chemin de dossier mal recopié. La reprise a remplacé le fichier sous le même ID. Relecture Drive confirme `19624901` octets et SHA-256 `cc3afeac020f67efb8df8415a0bf30a8bec7c760221b81a35865c524ffa311a0`. | Première tentative `os error 3`, aucun changement distant. Reprise `success=true`; métadonnées relues. Aucun code de processus fourni par le connecteur. |
| `pwsh.exe -NoProfile -File TD5\logs\raw\build-archive16-final9.ps1` et `pwsh.exe -NoProfile -File TD5\logs\raw\scan-archive16.ps1 -ArchivePath 'TD5\logs\raw\16 - TD5 - Stabilisation mobile - 15 decembre 2026 FINAL9.zip'` | FINAL9 : `PACKAGE_SOURCE_FILES=118`; `MANIFEST_ENTRIES_VERIFIED=118`; `ZIP_FILE_ENTRIES=119`; `FORBIDDEN_ENTRIES=0`; `SHA256_MISMATCHES=0`; `ARCHIVE_BYTES=19625708`; `ARCHIVE_SHA256=48dde312b398fa9675c61e95bcb7f10d4187d68e2dba79b35b0921f0c0668450`. Scan : `TEXT_FILES_SCANNED=52`; `SENSITIVE_PATTERN_FILES=0`; `FORBIDDEN_ENTRIES=0`. | stderr vide; code `0` pour les deux. Traces `logs/raw/archive16-final9-build.*` et `archive16-final9-scan.*`. |
| `google_drive_update_file(fileId="1GqYw3xtKGyotQUDK_sBvNz0AALoxBseh", file_uri=<archive FINAL9>, mime_type="application/zip")`, puis `google_drive_get_file_metadata(...)` | Même ID Drive. Relecture confirme `19625708` octets et SHA-256 `48dde312b398fa9675c61e95bcb7f10d4187d68e2dba79b35b0921f0c0668450`. | `success=true`; métadonnées relues. Le connecteur ne fournit pas de code de processus. |
| `google_drive_batch_update_document` sur l’index 00 et le contexte 17 | Les deux opérations ont été refusées par Google Docs parce que les fichiers sont de type Markdown. Aucun document n’a été modifié par ces requêtes. | `HTTP 400`, `FAILED_PRECONDITION`, message indiquant que l’opération ne prend pas en charge les documents Markdown. Repli par remplacement du fichier via Drive. |
| `google_drive_update_file` sur les ID `1W8C-_aAfawkC3JB5EIUZO7iFqOFW1LsR` et `1Vv39gqTyKkcKKCDNYxsbD5evgPv8i3Gu`, puis `google_drive_fetch` | Les deux fichiers Markdown ont été remplacés en gardant leurs ID. Relecture des deux contenus confirme le SHA FINAL9, la taille `19 625 708` octets et les `52 fichiers texte scannés` dans l’index. | Index `success=true`, taille `4528`; contexte `success=true`, taille `6073`. Les deux fetch confirment les valeurs finales. Une première invocation du contexte n’a pas fourni de résultat structuré exploitable; reprise avec le chemin corrigé réussie. |

## Audit ciblé de `carte.mjs` — 15 décembre 2026

| Commande ou opération | Entrées et stdout observés | stderr et code |
|---|---|---|
| Inspection des branches MapLibre et Leaflet dans `TD5\carte.mjs` | Avant correction, l’instance MapLibre était créée dans `creerControleurMapLibre`, mais le contrôleur n’était affecté qu’après résolution de son attente de chargement. En cas de rejet avant résolution, `controleur` restait vide dans le repli et ne pouvait pas appeler `remove()`. Le tooltip Leaflet recevait directement `point.nom`, une chaîne externe interprétée comme HTML. | Lecture seule. |
| `node .\TD5\tests\carte-securite.mjs` — premier essai | Le scénario MapLibre simulé a confirmé le repli. La fixture utilisait `role="destination"`, qui affiche l’étiquette fixe « Arrivée »; l’assertion n’atteignait donc pas le nom externe. | Assertion attendait le nom injecté et obtenait `Arrivée`; code `1`. Défaut de fixture, corrigé en utilisant une étape nommée. Reçu `logs/raw/carte-securite-20261215.*`. |
| `node .\TD5\tests\carte-securite.mjs` — exécution finale | stdout : `[TEST] Échec d’initialisation MapLibre simulé, instance libérée une fois, repli Leaflet créé.` puis `[TEST] Nom de lieu hostile rendu comme texte avec textContent, sans élément injecté ni code exécuté.` Le test confirme que `remove()` intervient avant le chargement du secours. | stderr vide; code `0`. Reçu `logs/raw/carte-securite-20261215-final.*`. Les deux bibliothèques sont simulées, aucune requête publique n’est émise. |
| Documentation officielle consultée | Leaflet 1.9.4 précise que les chaînes de tooltip sont rendues comme HTML et recommande un `HTMLElement` rempli par `textContent` pour une entrée non fiable : https://leafletjs.com/reference-1.9.4.html#layer-bindtooltip. MapLibre décrit `Map.remove()` comme libérant les éléments DOM, événements, workers et ressources WebGL : https://maplibre.org/maplibre-gl-js/docs/API/classes/Map/. | Références officielles consultées pour ces deux points. |
| `pwsh.exe -NoProfile -File TD5\logs\raw\build-archive16-final10.ps1` et scan `scan-archive16.ps1` | Paquet présent avant le correctif : 118 fichiers, 118 empreintes, 119 entrées ZIP, zéro entrée interdite, zéro écart; taille `19626834`; SHA-256 `cc0964235bb0143401ce7b383380dcfa6124e87755d30155302fa6fb2717661a`. Scan : 52 textes, zéro motif sensible. | Code `0` pour les deux. FINAL10 est antérieure aux corrections applicatives. |

Le code applicatif ayant été corrigé, un seul nouveau paquet final est construit après cette section. L’empreinte et la taille finales sont consignées dans les deux documents Drive externes.

## Résultat final FINAL11 et contrôle documentaire — 15 décembre 2026

| Commande ou opération | Entrées et sortie observée | stderr et code |
|---|---|---|
| `pwsh.exe -NoProfile -File TD5\logs\raw\build-archive16-final11.ps1` | Entrée : sources TD5, dont le correctif `carte.mjs` et son test ciblé. La sortie stdout était `PACKAGE_SOURCE_FILES=119`, `MANIFEST_ENTRIES_VERIFIED=119`, `ZIP_FILE_ENTRIES=120`, `FORBIDDEN_ENTRIES=0`, `SHA256_MISMATCHES=0`, `ARCHIVE_BYTES=19631565`, `ARCHIVE_SHA256=d0b838df38fd3a7f2cb487adff1368a7de1fce5cff0ad4945190eb0c6e3ef1d5`. Le ZIP est `TD5\logs\raw\16 - TD5 - Stabilisation mobile - 15 decembre 2026 FINAL11.zip`. Reçu brut : `logs/raw/archive16-final11-build.stdout.txt`. | stderr vide, code `0`, consigné dans `archive16-final11-build.exit.txt`. |
| `pwsh.exe -NoProfile -File TD5\logs\raw\scan-archive16.ps1 -ArchivePath 'TD5\logs\raw\16 - TD5 - Stabilisation mobile - 15 decembre 2026 FINAL11.zip'` | La sortie stdout était `ZIP_ENTRIES=120`, `TEXT_FILES_SCANNED=53`, `FORBIDDEN_ENTRIES=0`, `SENSITIVE_PATTERN_FILES=0`. Reçu brut : `logs/raw/archive16-final11-scan.stdout.txt`. | stderr vide, code `0`, consigné dans `archive16-final11-scan.exit.txt`. |
| `google_drive_update_file` puis `google_drive_get_file_metadata({fileId:"1GqYw3xtKGyotQUDK_sBvNz0AALoxBseh"})` | L’archive a remplacé le fichier sous le même ID. Relecture actuelle confirme le titre `16 - TD5 - Stabilisation mobile - 15 decembre 2026 FINAL.zip`, type `application/zip`, taille `19631565` octets, MD5 `4eb5feee5b63423ad2fee141941778ed` et URL Drive inchangée. | Métadonnées Drive relues le 15 décembre. Le connecteur ne fournit pas de code de processus. |
| `google_drive_fetch` sur l’index 00 et le contexte 17 | Les deux fichiers relus mentionnent FINAL11, 119 fichiers, 119 empreintes, 120 entrées ZIP, 53 fichiers texte, la taille et le SHA-256 ci-dessus. Le contexte contient aussi les limites physiques et le statut Pages non publié. | Lectures Drive réussies. Le connecteur ne fournit pas stdout de processus ni code de sortie. |
| Clarification documentaire via `apply_patch`, puis `git diff --check` | Correction des références historiques de commit, du nombre de fichiers texte et des métadonnées FINAL11 dans README, VALIDATION, ETAT_PROJET, COMMANDES et JOURNAL. `git diff --check` n’a produit aucune sortie. | `git diff --check` code `0`. Aucune recette applicative relancée car aucun code n’a changé. Aucun nouvel ZIP construit pour ces corrections documentaires. |

## Publication de la version mobile — 15 décembre 2026

### Commit et périmètre

| Commande | Entrée / stdout observé | stderr / code |
|---|---|---|
| `git ls-remote origin refs/heads/main` | Avant commit, la branche distante était `1670d024c3bf57ebf1872f53263d890d72987eab`. | stderr vide, code `0`. |
| `git add -- TD5/AGENTS.md TD5/CHANGELOG.md TD5/README.md TD5/VALIDATION.md TD5/app.js TD5/carte.mjs TD5/index.html TD5/navigator.css TD5/docs/COMMANDES.md TD5/docs/ETAT_PROJET.md TD5/docs/JOURNAL.md TD5/tests/essentielle.mjs TD5/tests/responsive-visuel.mjs TD5/tests/stabilisation.mjs TD5/tests/transitions-ciblees.mjs TD5/tests/carte-securite.mjs TD5/docs/preuves/TD5-RESPONSIVE-320x568-20261214230619.png TD5/docs/preuves/TD5-RESPONSIVE-390x844-20261214230619.png TD5/docs/preuves/TD5-RESPONSIVE-844x390-20261214230619.png` | `git diff --cached --name-status` listait 19 chemins, tous sous `TD5/`. `git diff --cached --check` n’a produit aucune sortie; `OUT_OF_SCOPE_OR_FORBIDDEN=0`. Le scan de 16 fichiers texte a retourné `SENSITIVE_PATTERN_MATCHES=0`. `.codex-attachments`, les captures antérieures doublonnées et `logs/raw` sont restés hors index. | stderr vide, code `0`. |
| `git commit -m "TD5 : adapter l’interface mobile et sécuriser la carte"` | Commit applicatif `634b1f946b88011131f66a8a91f003224c35dac1`; parent `1670d024c3bf57ebf1872f53263d890d72987eab`; 19 fichiers, 895 insertions et 266 suppressions. L’auteur utilise l’adresse GitHub noreply afin de ne pas publier l’adresse e-mail configurée localement. | code `0`. |
| `git push origin main` | `1670d02..634b1f9 main -> main`. | stderr vide, code `0`. |

### Déploiement et octets servis

Le workflow Pages run `49519168600` a reçu le SHA `634b1f946b88011131f66a8a91f003224c35dac1`, statut `completed`, conclusion `success`. URL : https://github.com/Ayoub-regd/r506-multimedia/actions/runs/49519168600.

Commande du parcours : `node .\TD5\tests\lancer.mjs https://ayoub-regd.github.io/r506-multimedia/TD5/ --essentiel`. Sortie stdout, Chromium `159.0.8154.59` :

```text
[TEST] Navigateur chromium 159.0.8154.59.
[TEST] Interface mobile standard : simulation disponible, fixture locale chargée seulement en repli, carte Leaflet limitée au plan.
[TEST] Recherche IGN simulée et nom hostile affiché sans injection HTML.
[TEST] Réponse OSRM piéton simulée : géométrie, consigne, distance et durée visibles; une seule requête.
[TEST] Géolocalisation Chromium : arrêt/redémarrage, recentrage et sélection comme départ vérifiés; un seul recalcul après le changement.
[TEST] Simulation sur la géométrie OSRM, restauration du plan et absence de redémarrage capteur vérifiées.
```

stderr vide, code `0`. Reçu brut : `logs/raw/publication-pages-mobile-20261215.stdout.txt`, `.stderr.txt` et `.exit.txt`.

La vérification de contenu a utilisé Node.js `fetch` avec `cache: 'no-store'` pour comparer les réponses de `raw.githubusercontent.com/<commit>/TD5/<fichier>` et GitHub Pages. HTML, CSS, JS et MJS ont tous répondu HTTP 200; les octets et empreintes SHA-256 correspondaient : `index.html` 8 638 octets (`87d59a50ef934a964932f9c53205402ab8a45714270dd8091609773c3e9068fc`), `navigator.css` 8 746 octets (`eb6b2917a3a86daa9d81e3cbdeaaa68fdc9f6c49a3fb7ff0552d0b830a288d14`), `app.js` 53 369 octets (`5bbfa5f31aa5eecb0e61e457b8521b25032799b7d94eef74899b61f4fdec4bb1`) et `carte.mjs` 18 044 octets (`1bb3ad60e352536f269340b00f7938f4ecca71c2fb8f7fb4b51735741c43f769`). `ASSETS=4 MISMATCHES=0`, stderr vide, code `0`. Reçus : `logs/raw/publication-assets-20261215.stdout.txt`, `.stderr.txt` et `.exit.txt`.

Deux appels initiaux du wrapper n’ont pas atteint Node.js : le chemin du répertoire de travail était mal recopié dans les appels d’outil et Windows a renvoyé `OpenError: Could not find a part of the path`. Aucun test n’a tourné pendant ces tentatives. Le même parcours a réussi depuis le répertoire correct; ce n’était pas une erreur applicative.

La recette responsive locale aux dimensions 320×568, 390×844 et 844×390 avait déjà réussi avec tuiles fictives. Cela ne valide pas un téléphone physique. L’archive FINAL11 n’a pas été reconstruite.

## Ajustements d’ergonomie après retour mobile — 15 décembre 2026

**Objectif.** Retirer les vues indisponibles des menus Leaflet, rendre la sortie de simulation visible, clarifier la portée du prototype de monument et réaligner les tests sur les fonctions effectivement livrées. Aucun service public n’a été sollicité en charge; les positions, réponses IGN/OSRM et tuiles des recettes concernées sont simulées.

| Commande exacte | Entrées et stdout observés | stderr / code |
|---|---|---|
| `node .\TD5\tests\lancer.mjs --avance` | Chromium `159.0.8154.59`. La sortie finale confirme 500 fixes GPS, un timestamp ancien et un ancien watcher ignorés, deux destinations recherchées pendant une réponse de routage lente, annonce vocale simulée, arrêt/reprise de la simulation après masquage, sortie visible à 320×568 (bouton 44 px, sans débordement horizontal) et minuterie libérée. L’interface indique AR/boussole en préparation et aucun appel caméra, permission d’orientation ou requête Babylon n’est observé. La page monument refuse le Colisée dans le catalogue local, charge le GLB Eiffel et active rotation/zoom. stdout complet : `logs/raw/ergonomie-options-final8-20261215.stdout.txt`. | stderr vide; code `0`. Première tentative : le sélecteur `.carte-monument > p` correspondait à deux paragraphes; resserré à `#titre-carte-monument + p`. Une seconde tentative vérifiait Leaflet avant la fin de son initialisation; le test attend maintenant son état prêt. Ces deux erreurs provenaient du banc de test. |
| `npm.cmd --prefix TD5/tests run test:essentiel` | `19/19` tests unitaires réussis, puis scénario Chromium de recherche IGN simulée, réponse piétonne OSRM simulée, géolocalisation, simulation et transitions. stdout complet : `logs/raw/ergonomie-essentiel-retry-20261215.stdout.txt`. | stderr vide; code `0`. Première exécution : un ancien test attendait trois options désactivées. Il vérifie maintenant le menu masqué et l’explication affichée. |
| `node .\TD5\tests\responsive-visuel.mjs` | Chromium mobile émulé, tuiles SVG vides, dimensions `320×568`, `390×844`, `844×390`. Largeurs de document égales aux fenêtres; actions principales visibles dans les trois formats; zones tactiles contrôlées toutes au moins 44 px. Carte visible `216`, `321` et `128` px. Captures finales : `docs/preuves/TD5-RESPONSIVE-320x568-20261215123314.png`, `...390x844-20261215123314.png`, `...844x390-20261215123314.png`. stdout : `logs/raw/ergonomie-responsive-retry1-20261215.stdout.txt`. | stderr vide; code `0`. Première exécution : un statut Leaflet placé sous la carte masquait les actions en paysage (`coreActionsVisible=false`). L’explication a été déplacée dans « Options »; le statut de carte reste vide à l’accueil. |
| `node .\TD5\tests\lancer.mjs --stabilisation` | Chromium `159.0.8154.59`; itinéraire multi-points, zoom, quatre vues MapLibre, simulation de route et restauration du cadrage passent. stdout : `logs/raw/ergonomie-maplibre-20261215.stdout.txt`. | stderr vide; code `0`. |

Échecs enregistrés avant correction : `ergonomie-options-20261215.*` (sélecteur de test trop large), `ergonomie-options-retry1-20261215.*` (initialisation Leaflet non attendue), `ergonomie-essentiel-20261215.*` (assertion de test sur les anciennes options grisées) et `ergonomie-responsive-20261215.*` (régression paysage repérée puis corrigée). Les sorties brutes et codes sont conservés dans `logs/raw/`, exclus de Git. Les captures responsive générées lors des exécutions échouées sont conservées séparément des trois captures finales.

Modifications applicatives locales limitées à l’ergonomie des options et à la correction d’une description inexacte du repère Eiffel. Aucun commit ni push n’a été effectué et aucune nouvelle archive n’a été construite. Les changements ne sont donc pas présents sur GitHub Pages. L’émulation Chromium ne prouve ni le rendu des vraies tuiles sur mobile, ni les permissions ou performances d’un téléphone physique.

Le contrôle statique initial `git diff --check` a renvoyé le code `2` à cause d’un espace final dans la ligne du premier scénario Playwright; cet espace a été supprimé, puis le contrôle final a répondu code `0`. `node --check TD5\app.js`, `node --check TD5\monuments.js`, `node --check TD5\tests\avances.mjs` et `node --check TD5\tests\essentielle.mjs` ont chacun répondu code `0`; stderr vide pour l’ensemble. Sortie finale : `logs/raw/ergonomie-static-final2-20261215.stdout.txt`, `.stderr.txt`, `.exit.txt`.

L’ajout de la vérification du bandeau en 320 px a d’abord échoué à cause du défilement automatique effectué par le clic Playwright. Après retour en haut, une deuxième assertion attendait à tort une propriété `right` dans le résultat `boundingBox`; Playwright fournit `x`, `y`, `width` et `height`. Les mesures observées après retour en haut étaient `x=18.58`, `y=436.11`, `width=162.36`, `height=44`, document de `320` px pour une fenêtre de `320` px. L’assertion utilise maintenant `x + width`, vérifie que le bouton tient dans le premier écran et réussit. La dernière sortie `--avance`, code `0`, est `logs/raw/ergonomie-options-final8-20261215.stdout.txt`; les échecs intermédiaires sont `ergonomie-options-final4-20261215.*`, `ergonomie-options-debug-20261215.*` et `ergonomie-options-final6-20261215.*`.

## Contrôle S25 et recette essentielle — 15 décembre 2026

| Commande ou action | Entrée et résultat stdout observé | stderr et code |
|---|---|---|
| `adb devices` via `adb.exe` (chemin temporaire local omis) | Un appareil était en état `device`. Son numéro de série a été omis. | stderr vide, code `0`. |
| `adb forward tcp:9223 localabstract:chrome_devtools_remote` | Tunnel USB temporaire créé. Ensuite `adb forward --remove tcp:9223` a réussi et les listes forward/reverse étaient vides. | Code `0` à la création et à la suppression. |
| `npm.cmd --prefix TD5/tests run test:essentiel` | 19 tests unitaires réussis. Chromium 159.0.8154.59 vérifie recherche/routage simulés, GPS du navigateur, arrêt/redémarrage et boussole activée puis arrêtée. Reçus `../logs/raw/s25-final-essential-20261215.*`. | stderr vide, code `0`. |
| Tentative `Start-Process` du serveur local | La politique a bloqué la création du processus avant lancement. Le fix GPS localhost n’a pas pu être vérifié. | Aucun code de processus, celui-ci n’a pas été créé. La protection n’a pas été contournée. |
| `node .\TD5\tests\lancer.mjs --avance` après les changements d’interface | La sortie observée confirme les parcours avancés GPS, destinations, simulation et ressources. | Code `0`, stderr vide. Cette recette précède la recette essentielle finale. |

## Publication finale TD5 — commit f0c1c62 — 15 décembre 2026

| Commande ou action | stdout / résultat | stderr et code |
|---|---|---|
| `npm.cmd --prefix TD5/tests run test:essentiel` | `tests 19`, `pass 19`, `fail 0`; Chromium `159.0.8154.59` : interface mobile Leaflet, recherche IGN simulée avec protection HTML, routage OSRM simulé à une requête, GPS arrêt/redémarré, départ GPS, simulation, boussole activée puis arrêtée. | stderr vide, code `0`. Sorties exactes : `../logs/raw/release-candidate-essential-20261215.stdout.txt`, `.stderr.txt`, `.exit.txt`. |
| `git diff --check` avant commit | Aucune erreur de whitespace. | Code `0`. |
| `git diff --cached --name-only` et scans du diff indexé | 14 fichiers, tous sous `TD5/`; `OUTSIDE_TD5=0`, `PERSONAL_PATH_ADDITIONS=0`, `HIGH_CONFIDENCE_SECRET_MATCHES=0`, `RAW_LOGS_STAGED=0`. | Code `0`. `.codex-attachments/` et les captures responsive non indexées sont restés hors commit. |
| `git -c user.name='Ayoub Reggad' -c user.email='114032462+Ayoub-regd@users.noreply.github.com' commit -m "TD5 : réactiver la boussole et la vue AR"` | Commit créé : `f0c1c62c5bcbaef724c527c0de8fad67514a018e`; 14 fichiers modifiés. | Code `0`. |
| `git push origin main` | `a7fdd45..f0c1c62 main -> main`. | stderr vide, code `0`. Reçu brut : `../logs/raw/push-f0c1c62-20261215.*`. |
| Vérification des ressources publiques | GET HTTPS avec `?verify=f0c1c62`, octets lus via `HttpClient`, SHA-256 calculé en mémoire et comparé aux fichiers locaux. Toutes les lignes de la table ci-dessous ont HTTP 200 et `SHA256_MATCH=True`; `ASSETS=12 MISMATCHES=0`. | Code `0`. Reçus exacts : `../logs/raw/pages-assets-f0c1c62-20261215.stdout.txt`, `.stderr.txt`, `.exit.txt`. |
| `node .\TD5\tests\lancer.mjs 'https://ayoub-regd.github.io/r506-multimedia/TD5/' --essentiel` | Chromium `159.0.8154.59`; carte Leaflet mobile, recherche avec sélection, réponse de route simulée, distance/durée, géolocalisation simulée avec arrêt/redémarrage et simulation vérifiés. | stderr vide, code `0`. Reçus : `../logs/raw/publication-f0c1c62-mobile-20261215.*`. |

### Empreintes des octets servis par GitHub Pages

| Fichier | Octets local/public | SHA-256 |
|---|---:|---|
| `index.html` | 9 163 | `1e3dc762d9d4b90113b21ce24d61013f6c6e51c55993ed27e78287ffbb1fec61` |
| `navigator.css` | 9 044 | `872821d5c7894cffb0618d8e09590b6d42c299148490af9ff87fe8b768756f13` |
| `app.js` | 54 375 | `081da2aab1ce413718b6a27bbe2e2a5dbb652914735356b9464ec36ed33f302c` |
| `ar.js` | 13 668 | `a78dc0ae771a5d7aaae8b630eb73874301c0787f9d2abae7e5b8e7779408e11e` |
| `navigation.mjs` | 11 402 | `e1cc397b892bb74ba53776ce023d06a462cd2748cd8b7f1bd6fa06e9c17da021` |
| `carte.mjs` | 18 044 | `1bb3ad60e352536f269340b00f7938f4ecca71c2fb8f7fb4b51735741c43f769` |
| `demo-route.mjs` | 6 852 | `5d2e64115f454411093b20ee2d2a0fd9e4f93b010f51ba123c09982afa49012c` |
| `annonces.mjs` | 2 188 | `e8d88b8d314252deaaead435b183bd4dec8eaff302e3ca5b5cb05789e8f1898f` |
| `monuments.html` | 3 926 | `636c480f6163ab5557346d1456740fdc78259944873f71fbdbe4ba0a8fb70b42` |
| `monuments.js` | 10 782 | `b8ab9a919e58f0e7634b3fb3b8b1259d31bf67b6c7e95c6c220ec1f9d5daaea9` |
| `assets/eiffel-tower-light.glb` | 1 593 236 | `cee63bda7eec9a00e98fe00897c250491416522f8358e6919dfcd5f9fc8591f3` |
| `assets/eiffel-tower-LICENSE.txt` | 746 | `7eadc5fb0cb42587b98d59cfa3f43c91fe90faa25ca58640b08681a8c2f4e52d` |

The API URLs, GPS fixes, routes and tiles in the automated public recipe are intercepted or simulated. The static files above were fetched from the live public site. The S25 camera and orientation observations are documented separately and were made on the corresponding local code before publication; final compass calibration remains an on-device check.

Deux appels d’essai antérieurs n’ont pas lancé Playwright car le chemin du répertoire de travail comportait une faute dans `multimédia`. Le premier a échoué avant création du processus avec l’erreur système 267. Le second a renvoyé npm `ENOENT` pour `TD5/tests/package.json`, code `-4058`. Aucun scénario n’a tourné. La commande a ensuite été exécutée depuis la racine correcte et a réussi.

**Correction de journalisation des empreintes.** Une première enveloppe PowerShell a trouvé `ASSETS=12 MISMATCHES=0`, mais a renvoyé `1` car la redirection de la fonction supprimait sa valeur de retour utilisée pour fixer le code. Les douze comparaisons elles-mêmes étaient toutes positives. L’enveloppe a été corrigée : elle décide à partir de la dernière ligne `ASSETS=12 MISMATCHES=0` et d’un stderr vide. La relance enregistre code `0` dans `../logs/raw/pages-assets-f0c1c62-20261215.exit.txt`; aucune différence d’empreinte n’a été masquée.

## Ergonomie vocale, carte et modèles 3D — 15 décembre 2026

Les commandes ci-dessous ont été lancées à la racine du dépôt. Les requêtes IGN/routage et les événements de navigateur sont simulés dans Playwright, sauf quand une recette indique explicitement une ressource locale chargée. Les logs bruts sont conservés dans `TD5/logs/raw/` et exclus de Git.

### Recherche vocale et mobile

Commande : `npm.cmd --prefix TD5/tests run test:voix` (stdout/stderr/code enregistrés sous `logs/raw/ux-voix-relance2-20261215.*`). Entrées : Chromium simulé, transcription « Tour Eiffel », réponses IGN fictives, arrêt/redémarrage avec callback tardif. stdout : transcription simulée, deux résultats IGN, choix manuel, transcription absente des logs; callback de l’ancienne session ignoré; `Erreurs JavaScript non gérées : 0`; deux captures créées. stderr vide, code `0`. Les captures montrent le bouton SVG près du champ, le texte reconnu et le sélecteur de carte au-dessus du plan.

Commande initiale : `node .\TD5\tests\responsive-visuel.mjs`. Entrées : Chromium mobile simulé 320×568, 390×844, 844×390; tuiles OSM remplacées par une image SVG vide. stdout mesuré : 320×568 et 390×844 avaient les actions visibles; 844×390 donnait `coreActionsVisible=false`, carte 834×128, puis `[TEST][ERROR] AssertionError: Les commandes principales sortent du premier écran.` Code `1`. L’outil a fourni la sortie de processus combinée; aucun stderr distinct n’a été enregistré. La capture avant correction est `docs/preuves/TD5-RESPONSIVE-844x390-20261215195135.png`.

Après ajout d’un layout compact pour paysage tactile court, même commande et entrées : stdout indique 320×568 (document 320, carte 306×216, actions visibles), 390×844 (document 390, carte 376×321, actions visibles), 844×390 (document 844, carte 526×286, actions visibles); `smallTargets=[]`, volets vides masqués et moteur Leaflet sur les trois formats. Trois captures finales sous `docs/preuves/TD5-RESPONSIVE-*-20261215195332.png`; zéro `pageerror`; code `0`. La sortie n’a pas été redirigée vers un fichier brut, elle a été observée dans la sortie de commande.

### Catalogue de modèles

Commande : `npm.cmd --prefix TD5/tests run test:monument-cible`, lancée avec sorties séparées dans `logs/raw/ux-monuments-cibles-20261215.*`, puis `ux-monuments-cibles-diagnostic-20261215.*`, `ux-monuments-cibles-correctif1-20261215.*` et `ux-monuments-cibles-correctif2-20261215.*`. Entrées : serveur HTTP local de tests, Chromium 159.0.8154.59, contrôleur Leaflet, ressources cartographiques et Babylon.js téléchargées selon disponibilité, fichiers GLB servis localement, réponse GLB retardée simulée pour le cas concurrent. Aucun appel de géocodage IGN ou de routage n’est fait par cette recette.

- Premier lancement, code `1` : cache/visibilité et chargements GLB retardés passaient, mais la carte de transfert échouait à attendre l’élément `.leaflet-container`; le scénario de visibilité expirait aussi. Stderr donne les deux timeouts.
- Lancement de diagnostic, code `1` : l’état désignait l’attente de carte monument puis la vérification du centre du Colisée. Cause confirmée : sélecteur test incorrect pour la classe Leaflet portée par le conteneur lui-même et absence d’`await` sur l’état asynchrone de la carte. Le titre attendu incluait par erreur la ville, absente du titre de modèle.
- Première correction, code `1` : carte/lien passent; une assertion de test compare encore « Colisée · Rome » au titre réellement affiché « Aperçu 3D · Colisée ».
- Deuxième correction, code `0`, stderr vide. stdout : `CARTE_MONUMENT_DESTINATION=PASS`; `CACHE_MODELE_ABSENT_HIDDEN_RETURN=PASS` avec 0 boucle de rendu; `CATALOGUE_GLBS=PASS` pour Colisée, Pyramide de Gizeh et Tour de Pise chargés localement, carte et lien actualisés; `SELECTIONS_RAPIDES_GLB_RETARDE=PASS` avec 2 requêtes et 1 boucle finale; `MONUMENT_BUREAU=PASS` à 1440×950 sans débordement; `PAGE_ERRORS=[]`.

Les erreurs de ce groupe étaient des assertions Playwright mal ajustées, pas des défauts avérés des fonctionnalités. Les affirmations n’ont été retenues qu’après le passage final code `0`.

### Recette essentielle et contrôles de syntaxe

Commande : `npm.cmd --prefix TD5/tests run test:essentiel` (sorties séparées sous `logs/raw/ux-essentiel-mise-a-jour-20261215.*`). Entrées : 19 tests Node, Chromium 159.0.8154.59, recherche IGN/route OSRM et position GPS simulées. stdout : `tests 19`, `pass 19`, `fail 0`; recherche et réponse OSRM simulées avec géométrie/distance/durée; arrêt/redémarrage GPS et boussole; navigation/simulation locale vérifiées. stderr vide, code `0`.

Contrôles exécutés : `git diff --check`, `node --check TD5\app.js`, `node --check TD5\monuments.js`, `node --check TD5\tests\monuments-cibles.mjs`; stdout et stderr vides, code `0` pour chacun.

Contrôle des nouveaux modèles : `Get-ChildItem 'TD5\assets\colosseum*','TD5\assets\egyptian-pyramid*','TD5\assets\leaning-tower*' | ForEach-Object { $hash = Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256; '{0} | {1} | {2}' -f $_.Name,$_.Length,$hash.Hash }`. La sortie confirme trois licences de 760 octets et les tailles suivantes. SHA-256 des GLB :

| Fichier | Octets | SHA-256 |
|---|---:|---|
| `colosseum-light.glb` | 1 564 772 | `0382096c258422778c4e81ac1075722622a33f74c098d071493a2c48b995e95f` |
| `egyptian-pyramid.glb` | 976 904 | `6cd1a948227977b237d72bf299d5712c34ad09334176ad143cb5475233d7d1f4` |
| `leaning-tower-of-pisa-light.glb` | 1 658 504 | `6d28ef13488734f13791125efd8968062f1cb8042083ab8c14a071cb778ac31f` |

Leur poids combiné est de 4 200 180 octets, chargés un par un après sélection. Les trois textes de licence CC0 copiés avec les modèles font chacun 760 octets. Aucun test de rendu ou performance physique n’est déduit de ces tailles.

## Vérification des fonds de carte mobiles — 15 décembre 2026

### Vérification réelle des métadonnées et tuiles IGN

La requête officielle `GetCapabilities` et deux tuiles à Nice ont été demandées avec `Invoke-WebRequest`. Coordonnées publiques de test : 43.700°, 7.2706°; matrice 13, colonne 4261, ligne 2988.

```powershell
Invoke-WebRequest -Uri 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetCapabilities&VERSION=1.0.0' -TimeoutSec 30 -UseBasicParsing
Invoke-WebRequest -Uri 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM_0_19&TILEMATRIX=13&TILEROW=2988&TILECOL=4261' -TimeoutSec 30 -UseBasicParsing
Invoke-WebRequest -Uri 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ELEVATION.SLOPES&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM_6_14&TILEMATRIX=13&TILEROW=2988&TILECOL=4261' -TimeoutSec 30 -UseBasicParsing
```

Sortie observée, code de sortie `0`; stderr vide.

```text
HTTP 200 application/xml
LAYER ELEVATION.SLOPES | TITLE=Relief du terrain (MNT BD ALTI®) | FORMAT=image/jpeg
LAYER GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2 | TITLE=Plan IGN | FORMAT=image/png
LAYER ORTHOIMAGERY.ORTHOPHOTOS | TITLE=Photographies aériennes | FORMAT=image/jpeg
SAMPLE TILE nice z=13 x=4261 y=2988
satellite: HTTP 200 type=image/jpeg bytes=12611
relief: HTTP 200 type=image/jpeg bytes=4482
```

L’intitulé « Relief du terrain (MNT BD ALTI®) » vient des métadonnées retournées, et non d’une déduction basée sur l’identifiant `ELEVATION.SLOPES`. Une tuile par couche a été vérifiée. Le plan OSM reste la couche de base lors de l’affichage du relief, et les tuiles OSM ne sont ni préchargées ni téléchargées en lot.

### Recettes Playwright finales

| Commande exacte | Sortie observée | stderr | Code |
|---|---|---|---:|
| `npm.cmd --prefix TD5/tests run test:essentiel` | `tests 19`, `pass 19`, `fail 0`; Chromium 159.0.8154.59; sélecteur Leaflet, bascule satellite/relief, tracé préservé, une seule requête OSRM, GPS simulé et transitions. | Vide | 0 |
| `node .\TD5\tests\lancer.mjs --stabilisation` | Cinq vues MapLibre vérifiées; le passage à Relief préserve route et jalons, l’interaction zoom reste cliquable, le changement de fond ne recalcule pas l’itinéraire. WMTS IGN intercepté par le test. | Vide | 0 |
| `node .\TD5\tests\responsive-visuel.mjs` | Trois formats réussis : 320×568, 390×844, 844×390; aucun débordement; les commandes principales sont visibles; le menu n’empiète pas sur les commandes zoom; bouton vocal 44×46 px à 320 px. | Vide | 0 |

Les sorties réelles sont enregistrées dans `logs/raw/ux-fonds-essentiel-20261215-release-check.*`, `logs/raw/ux-maplibre-relief-20261215-final.*` et `logs/raw/ux-responsive-fonds-20261215-release-check.*`. Les captures correspondantes sont `docs/preuves/TD5-RESPONSIVE-320x568-20261215202845.png`, `TD5-RESPONSIVE-390x844-20261215202845.png` et `TD5-RESPONSIVE-844x390-20261215202845.png`.

### Échecs et corrections

| Commande | Échec observé | Cause et correction |
|---|---|---|
| `npm.cmd --prefix TD5/tests run test:essentiel` (première tentative) | Code `1`; assertion du texte d’aide, texte réel `Fonds IGN disponibles en France métropolitaine.` | Le test attendait un ancien libellé. Après examen des métadonnées WMTS, l’interface et le test ont été nommés « Satellite et relief IGN ». Deux exécutions ultérieures de la recette essentielle ont réussi, la dernière étant celle du tableau. Logs `ux-fonds-essentiel-20261215.*` et `ux-fonds-essentiel-20261215-final.*`. |
| `node .\TD5\tests\responsive-visuel.mjs` (deux tentatives) | Code `1`; l’assertion de placement échouait alors que les captures montraient le menu correctement placé. | La mesure renvoyait `undefined` pour `bottom`, car cette coordonnée n’était pas incluse dans l’objet de géométrie. Ajout de `bottom`, ajout d’un contrôle d’absence de chevauchement avec le zoom, puis recette finale code `0`. Logs `ux-responsive-fonds-20261215.*`. |
| `node .\TD5\tests\lancer.mjs --stabilisation` (première tentative) | Code `1`; clic zoom MapLibre timeoutait, le sélecteur recevait le clic. | Les deux éléments étaient au même angle supérieur en mode MapLibre mobile. La classe `maplibre-active` déplace maintenant le sélecteur à gauche; le contrôle zoom à droite est ensuite cliquable. Relance finale code `0`; WMTS intercepté. Logs `ux-maplibre-relief-20261215-attempt2.*` et `ux-maplibre-relief-20261215-final.*`. |

Les API de géocodage/routage Playwright restent simulées. L’appel WMTS réel ci-dessus vérifie les métadonnées et les réponses HTTP de deux tuiles, pas la fiabilité future, l’intégralité de la couverture ni une session sur téléphone.

## Carte agrandissable — 15 décembre 2026

| Commande exacte | Entrées et stdout observés | stderr | Code |
|---|---|---|---:|
| `node .\TD5\tests\responsive-visuel.mjs` | Viewports simulés 320×568, 390×844, 844×390. Hauteurs carte compacte/agrandie/réduite : `216/500/216`, `321/743/321`, `286/343/286` px. Recherche et panneaux masqués, zoom et sélecteur accessibles, aucun chevauchement testé. Trois captures créées. | Vide | 0 |
| `node .\TD5\tests\lancer.mjs --stabilisation` | Chromium 159.0.8154.59. MapLibre agrandie puis réduite, tracé préservé, hauteur compacte restaurée, aucune nouvelle requête OSRM. Cinq vues et simulation d’itinéraire ensuite vérifiées. | Vide | 0 |

Logs complets : `logs/raw/ux-carte-agrandie-responsive-final.stdout.log`, `ux-carte-agrandie-responsive-final.stderr.log`, `ux-carte-agrandie-maplibre-final.stdout.log`, `ux-carte-agrandie-maplibre-final.stderr.log`. Capture agrandie : `logs/raw/carte-agrandie-20261215205023.png`.

**Échecs du test MapLibre avant validation finale.** La première exécution a échoué sur un état asynchrone imbriqué non attendu. La deuxième comparait le nombre OSRM à `1` au lieu du nombre relevé avant agrandissement, déjà porté à `2` par l’étape du parcours. La troisième a lu l’état de simulation avant la fin de sa transition asynchrone. Les corrections ont été ajoutées aux assertions et attentes. Les sorties des tentatives 2 et 3 sont conservées dans `logs/raw/ux-carte-agrandie-maplibre-correctif.*` et `ux-carte-agrandie-maplibre-correctif2.*`. La première tentative partageait le nom de log de la dernière validation, qui l’a remplacé. Son assertion observée est consignée ci-dessus, mais son stdout/stderr brut n’est plus disponible. La tentative de diagnostic réussie est dans `ux-carte-agrandie-maplibre-diagnostic.*`. Le test final est réussi, code `0`.

**Contrôles statiques.** `node --check .\TD5\app.js`, `node --check .\TD5\carte.mjs`, `node --check .\TD5\tests\responsive-visuel.mjs`, `node --check .\TD5\tests\stabilisation.mjs` et `git diff --check` terminent chacun en code `0`. stdout regroupé dans `logs/raw/ux-carte-agrandie-static-final.stdout.log`; aucune erreur syntaxique ou whitespace en stderr.

**Échec documentaire corrigé.** Le premier `git diff --check` a renvoyé le code `2` et signalé la fin de ligne CRLF des derniers paragraphes ajoutés dans quatre fichiers Markdown. Les fichiers ont été normalisés en LF, puis `git diff --check` a terminé en code `0`. L’erreur initiale est reproduite dans cette entrée, mais sa sortie brute n’a pas été conservée.


## Guide de démarrage pas à pas — 15 décembre 2026

| Commande exacte | Entrées et stdout observés | stderr | Code |
|---|---|---|---:|
| `node .\TD5\tests\lancer.mjs --essentiel` | Chromium 159.0.8154.59. Guide vérifié sur destination, point bleu distinct du départ, départ GPS et manuel, calcul du chemin et permission refusée. Recherche IGN, géométrie OSRM, GPS, changement de départ et simulation testés. | Vide | 0 |
| `node .\TD5\tests\responsive-visuel.mjs` | Viewports 320×568, 390×844, 844×390. Guide ouvert et entièrement dans le viewport; panneaux défilants internes. Aucun débordement. Mesures popover 294×398, 359×544 et 416×273 px. Contrôles d’agrandissement existants toujours réussis. | Vide | 0 |
| `node .\TD5\tests\lancer.mjs` | Chromium 159.0.8154.59. Après le parcours de navigation et de refus GPS, la recette s’arrête au test caméra lorsque Playwright tente de cliquer `#ouvrir-ar`, qui est désactivé. | Timeout Playwright, bouton désactivé | 1 |

Logs stdout/stderr : `logs/raw/ux-guide-demarrage-essentiel-final.*`, `ux-guide-demarrage-responsive-final.*`, `ux-guide-demarrage-parcours-final.*`. Les captures responsive finales portent le suffixe `20261215215449`.

**Échecs corrigés durant la recette générale.** Le test appelait `assert.match` sur son assertion personnalisée, qui ne la prend pas en charge; remplacé par `includes`. Une assertion attendait « Arrivée probable » alors que l’itinéraire simulé s’arrêtait à 63 m de la destination et que l’application signalait correctement l’absence de segment piéton vérifié. Deux libellés d’état GPS obsolètes ont été remplacés par les textes actuels. Le test caméra a aussi été préparé en ouvrant « Options » et en activant explicitement la boussole avant de demander la caméra. L’exécution finale demeure bloquée car le bouton caméra est désactivé dans le contexte Playwright. Tentatives et sorties conservées sous `logs/raw/ux-guide-demarrage-parcours*`.

## Publication GitHub Pages — 15 décembre 2026

| Commande ou contrôle | Entrée et stdout observés | stderr | Code |
|---|---|---|---:|
| `git fetch origin` | `origin/main` était à `bb06e23074f68f765bfffa312f3a7ca895612aa2`, comme `HEAD`, avant publication. | Vide | 0 |
| `git diff --cached --check` | Premier contrôle code `2` à cause des fins de ligne CRLF des trois licences nouvellement ajoutées. Licences normalisées en UTF-8/LF, contrôle suivant sans sortie. | Les lignes CRLF ont été signalées avant correction | 0 après correction |
| `git commit -m "TD5 : améliorer la navigation mobile et enrichir les monuments 3D"` | `6fadcd8 TD5 : améliorer la navigation mobile et enrichir les monuments 3D`; 32 fichiers TD5, 937 insertions et 158 suppressions. | Vide | 0 |
| `git push origin main` | `bb06e23..6fadcd8 main -> main`. | Vide | 0 |
| `git ls-remote origin refs/heads/main` | `6fadcd8e4e5e5078fb71af36588c6295afc008a6 refs/heads/main`. | Vide | 0 |
| `Invoke-RestMethod https://api.github.com/repos/Ayoub-regd/r506-multimedia/actions/runs?per_page=4` | Workflow `pages build and deployment`, SHA `6fadcd8e4e5e5078fb71af36588c6295afc008a6`, statut final `completed`, conclusion `success`. Premier contrôle pendant `in_progress`; le HTML HTTP 200 initial était encore ancien. Après propagation, le contenu a été comparé à nouveau. | Vide | 0 |
| `Invoke-WebRequest https://ayoub-regd.github.io/r506-multimedia/TD5/?v=6fadcd8` | Première réponse HTTP 200, 9 163 octets, sans le nouveau guide. C’était une réponse antérieure à la fin du déploiement. Nouvelle lecture après succès du workflow : HTML local et servi identiques, 11 344 octets, guide et microphone présents. | Vide | 0 |
| Playwright Chromium public, viewport 390×844, guide, microphone, menu de carte, agrandissement puis réduction | `[PUBLIC-MOBILE] HTTP 200, 390x844, guide/étapes GPS, recherche vocale, sélecteur de carte et agrandissement/réduction OK; JS errors=0.` | Vide | 0 |

**Comparaison des ressources publiées.** La commande `HttpClient` télécharge les ressources de la page avec une valeur anti-cache unique, normalise les fins de ligne pour les textes et compare les octets pour les modèles. Chaque URL ci-dessous a répondu HTTP 200 et le contenu local correspondait au contenu servi.

| Ressource | Taille en octets | SHA-256 normalisé/local |
|---|---:|---|
| `index.html` | 11 344 | `feff91a578cd9b69e54b8f2f0aca593246b130dd2b006e0aa583f83e564e8ef5` |
| `navigator.css` | 14 341 | `6ded13192cbe7068e490c20bf1fa912476c6c4df182364169fd665e558c3def6` |
| `app.js` | 56 437 | `a91c7816c17c2031b8f2db9ef74cef6457664a68d01c50c0c71ede5babfd3d4d` |
| `carte.mjs` | 20 258 | `514299cf800bc0c46befbe17638deff94342920a752050fa9d033ca4f041c237` |
| `monuments.html` | 3 933 | `326485b8a258e2801a2522200b1eac2827b2c7dc4335aa486c81ce62ddb7dedc` |
| `monuments.js` | 13 613 | `5da503454ed71ca77880a2442ec657c3403d1bbc9110bc953d06854c28f4b45c` |
| `assets/eiffel-tower-light.glb` | 1 593 236 | `cee63bda7eec9a00e98fe00897c250491416522f8358e6919dfcd5f9fc8591f3` |
| `assets/colosseum-light.glb` | 1 564 772 | `0382096c258422778c4e81ac1075722622a33f74c098d071493a2c48b995e95f` |
| `assets/egyptian-pyramid.glb` | 976 904 | `6cd1a948227977b237d72bf299d5712c34ad09334176ad143cb5475233d7d1f4` |
| `assets/leaning-tower-of-pisa-light.glb` | 1 658 504 | `6d28ef13488734f13791125efd8968062f1cb8042083ab8c14a071cb778ac31f` |

Les sorties réelles ont été observées dans la console de la session de publication; aucun journal brut n’a été ajouté au dépôt. L’état final de Git est contrôlé après l’ajout de cette entrée.

### Diagnostic ciblé des fonds IGN et du favicon — 16 décembre 2026

| Commande exacte | Entrée et stdout observés | stderr | Code |
|---|---|---|---:|
| `npm.cmd --prefix TD5/tests run test:finalisation` | 19/19 tests unitaires et groupes navigateur de finalisation réussis; aucune erreur de recette. | Vide | 0 |
| `node .\TD5\tests\lancer.mjs --stabilisation` | MapLibre : départ manuel, étape, destination et itinéraire recalculé; cinq vues conservent le trajet; satellite/hybride conservent le fond vectoriel; changement de vue sans nouvel appel OSRM. Tuiles WMTS simulées. | Vide | 0 |
| `node .\TD5\tests\lancer.mjs --essentiel` | Parcours essentiel de l’application, après ajout du favicon; tuiles OSM simulées. | Vide | 0 |
| `node --check .\TD5\carte.mjs` | Syntaxe du module cartographique; stdout vide. | Vide | 0 |
| `node --check .\TD5\app.js` | Syntaxe du contrôleur principal; stdout vide. | Vide | 0 |
| `node --check .\TD5\monuments.js` | Syntaxe du contrôleur de monuments; stdout vide. | Vide | 0 |
| `node --check .\TD5\tests\stabilisation.mjs` | Syntaxe du test de régression cartographique; stdout vide. | Vide | 0 |
| `node --check .\TD5\tests\lancer.mjs` | Syntaxe du serveur de test; stdout vide. | Vide | 0 |
| `git diff --check` | Vérification des espaces/fins de ligne des changements suivis; stdout vide. | Vide | 0 |

**Régression d’intégration ajoutée après cette recette :** `node .\TD5\tests\lancer.mjs --monument-cible --maplibre` a terminé avec le code `0`. Dans la page monument de production, Chromium 159.0.8154.59 a sélectionné la Tour de Pise, puis Satellite et Hybride. Le statut indiquait « Hors couverture », le fond vectoriel et le libellé du monument restaient visibles et aucune requête `data.geopf.fr/wmts` n’a été émise. Sortie : `logs/raw/ign-fallback-monument-maplibre.stdout.txt`; stderr vide; code dans `ign-fallback-monument-maplibre.exit.txt`. Le test avait d’abord été essayé en viewport mobile, où le choix automatique Leaflet rendait le cas MapLibre non applicable; l’essai définitif utilise un viewport bureau et demande explicitement MapLibre.

**Contrôle direct reproductible des services publics, faible volume :**

| Commande exacte | stdout et captures | stderr | Code |
|---|---|---|---:|
| `node .\TD5\tests\cartographie-p0-reel.mjs --paris` | Chromium 159.0.8154.59, MapLibre 6.22.0; satellite/hybride visibles, route et repère préservés; 24 réponses WMTS HTTP 200; après stabilisation `styleLoaded=true`, `tilesLoaded=true`, `imageryLoaded=true`; `browserErrors=0`. Captures `p0-paris-desktop-satellite.png`, `p0-paris-desktop-hybrid.png`. | Vide | 0 |
| `node .\TD5\tests\cartographie-p0-reel.mjs --pisa` | Satellite/hybride sans tuile IGN demandée; 109 couches de fond vectoriel visibles sur 111 avant les couches de test; route et destination conservées; `browserErrors=0`. Captures `p0-pisa-desktop-satellite.png`, `p0-pisa-desktop-hybrid.png`. | Vide | 0 |
| `node --check .\TD5\tests\monuments-cibles.mjs` | Syntaxe du nouveau scénario d’intégration; stdout vide. | Vide | 0 |

Les commandes P0 testent directement un petit banc MapLibre et utilisent les services externes à Paris seulement; le scénario d’intégration séparé confirme le contrôleur réel à Pise. Les sorties et réponses sont dans les fichiers `maplibre-ign-idle-paris.*`, `maplibre-ign-idle-pisa.*` et `ign-fallback-monument-maplibre.*` sous `logs/raw/`. Les PNG bruts sont locaux et ignorés par Git.

**Réserve de données :** le contrôle stabilisé résout l’ancienne incertitude sur les indicateurs de chargement à Paris dans cette mesure. Une tuile d’image de qualité différente reste visible sur la capture parisienne malgré HTTP 200; la cause relève du contenu ou de la couverture renvoyée et n’est pas identifiée. L’application conserve le plan OSM comme solution de repli, mais ne peut pas réparer une tuile IGN qui répond sans image exploitable.

**Contrôle HTTP du site publié après la correction locale — 16 décembre 2026.** Commande PowerShell exécutée :

```powershell
$base='https://ayoub-regd.github.io/r506-multimedia/TD5/'; $h=Invoke-WebRequest -Uri ($base + '?audit=20261216') -TimeoutSec 20; $j=Invoke-WebRequest -Uri ($base + 'carte.mjs?audit=20261216') -TimeoutSec 20; [pscustomobject]@{Http=$h.StatusCode; HtmlBytes=[Text.Encoding]::UTF8.GetByteCount($h.Content); CarteBytes=[Text.Encoding]::UTF8.GetByteCount($j.Content); BoundsConstant=($j.Content -match 'LIMITES_IGN'); HasVectorFallback=($j.Content -match 'fondVectorielVisible')} | Format-List
```

Entrées : URL publique et paramètre anti-cache `audit=20261216`. Sortie observée : `Http=200`, `HtmlBytes=11344`, `CarteBytes=20258`, `BoundsConstant=False`, `HasVectorFallback=False`. La ressource de travail contient ces marqueurs, la ressource publique ne les contient pas. Code de sortie `0`; aucune sortie d’erreur observée. Conclusion limitée : le site répond HTTP 200, mais ne sert pas la correction locale. Aucun commit ni push n’a été fait.

**Comparaison exacte des ressources cartographiques — code de travail contre site public.** Commande PowerShell exécutée :

```powershell
$url='https://ayoub-regd.github.io/r506-multimedia/TD5/carte.mjs?audit=sha-20261216'; $client=[System.Net.Http.HttpClient]::new(); $response=$client.GetAsync($url).GetAwaiter().GetResult(); $response.EnsureSuccessStatusCode(); $remoteBytes=$response.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult(); $localBytes=[System.IO.File]::ReadAllBytes((Resolve-Path 'TD5\carte.mjs')); $sha=[System.Security.Cryptography.SHA256]::Create(); $remoteHash=[Convert]::ToHexString($sha.ComputeHash($remoteBytes)).ToLowerInvariant(); $localHash=[Convert]::ToHexString($sha.ComputeHash($localBytes)).ToLowerInvariant(); [pscustomobject]@{Http=[int]$response.StatusCode; RemoteBytes=$remoteBytes.Length; LocalBytes=$localBytes.Length; RemoteSha256=$remoteHash; LocalSha256=$localHash; ExactMatch=($remoteHash -eq $localHash)} | Format-List; $client.Dispose()
```

Sortie utile : `Http=200`, `RemoteBytes=20258`, `LocalBytes=22248`, `RemoteSha256=514299cf800bc0c46befbe17638deff94342920a752050fa9d033ca4f041c237`, `LocalSha256=3d1b83e458fa5b05d8e3d68920990757c16843bf01e0e1796bf76e52c76ae7b2`, `ExactMatch=False`. Code de sortie `0`; aucune erreur d’exécution observée. Le serveur fournit les octets de l’ancienne version, pas ceux du fichier local.
stdout, stderr et code de sortie conservés dans `logs/raw/ign-public-compare-20261216.stdout.txt`, `.stderr.txt` et `.exit.txt`; les fichiers sont ignorés par Git.

## Publication finale des correctifs IGN — commit `e1c322f`

**Push.** `git push origin main` — stdout : `8bd38a9..e1c322f main -> main`; stderr vide; code `0`. Le commit publié est `e1c322fb34b69d03f55b80188775e5e0b494261a` et ne contient que 16 fichiers de TD5.

**Workflow.** `Invoke-RestMethod https://api.github.com/repos/Ayoub-regd/r506-multimedia/actions/runs?per_page=6` a retourné `TOTAL=43`; le plus récent est `pages build and deployment`, SHA `e1c322fb34b69d03f55b80188775e5e0b494261a`, `completed`, conclusion `success`. Run : https://github.com/Ayoub-regd/r506-multimedia/actions/runs/49699048776.

**Comparaison des ressources publiées.** Pour chacune des URL sous `https://ayoub-regd.github.io/r506-multimedia/TD5/`, `HttpClient.GetAsync(url + '?audit=e1c322f')` a obtenu les octets publics, comparés par SHA-256 aux fichiers locaux. Résultat : HTTP 200 et `MATCH=True` pour `index.html`, `navigator.css`, `app.js`, `carte.mjs`, `monuments.html`, `monuments.js` et `assets/favicon.svg`. Les tailles et empreintes exactes figurent dans `VALIDATION.md`. Reçu brut : `logs/raw/pages-assets-e1c322f-20261216.stdout.txt`, `.stderr.txt`, `.exit.txt`; stderr vide; code `0`.

**Recette mobile publique ciblée.** Commande : `node .\TD5\tests\lancer.mjs 'https://ayoub-regd.github.io/r506-multimedia/TD5/' --essentiel`. Entrée : site publié, Chromium 159.0.8154.59, viewport mobile et API/positions/routage simulés. Sortie : interface mobile, micro adjacent à la recherche, choix de fond près de la carte, guide pas à pas, recherche simulée sans injection, itinéraire piéton affichant géométrie/distance/durée, arrêt/redémarrage GPS et simulation locale vérifiés. Code `0`, stderr vide. Reçu brut : `logs/raw/pages-mobile-e1c322f-20261216.stdout.txt`, `.stderr.txt`, `.exit.txt`.
