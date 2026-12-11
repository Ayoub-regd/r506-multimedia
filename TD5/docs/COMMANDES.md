# Commandes et preuves de validation

Les commandes ci-dessous distinguent la reproduction exacte enregistrée des instructions pratiques. Pour une opération dont les métadonnées ne contiennent qu’un libellé, celui-ci est présenté comme tel et non comme ligne shell reconstituée. Les sorties brutes restent localement dans `../logs/raw/`, ignorées par Git. Des extraits expurgés sont dans `preuves/`.

## Dernière recette complète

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
