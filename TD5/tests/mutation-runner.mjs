import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const dossierTests = dirname(fileURLToPath(import.meta.url));
const racineTd5 = resolve(dossierTests, "..");
const dossierLogs = join(racineTd5, "logs", "raw");
const nomsTests = ["navigation.test.mjs", "fuzz.test.mjs"];

function classerResultat(resultat) {
    if (resultat.error || resultat.status === null || resultat.signal) return "erreur-execution";
    if (resultat.status === 0) return "reussi";

    const sortie = `${resultat.stdout ?? ""}\n${resultat.stderr ?? ""}`;
    const assertion = /\bAssertionError\b|\bERR_ASSERTION\b/.test(sortie);
    const erreurExecution = /\b(?:SyntaxError|TypeError|ReferenceError|RangeError|URIError|EvalError)\b/.test(sortie)
        || /\bError:\s/.test(sortie);
    return assertion && !erreurExecution ? "echec-assertion" : "erreur-execution";
}

function exécuterNode(argumentsNode, cwd) {
    return spawnSync(process.execPath, argumentsNode, {
        cwd,
        encoding: "utf8",
        maxBuffer: 8 * 1024 * 1024,
        windowsHide: true,
    });
}

function remplacerUneFois(source, ancien, nouveau, nom) {
    const premier = source.indexOf(ancien);
    if (premier < 0 || source.indexOf(ancien, premier + ancien.length) >= 0) {
        throw new Error(`Opérateur de mutation ${nom}: motif absent ou ambigu.`);
    }
    return source.slice(0, premier) + nouveau + source.slice(premier + ancien.length);
}

const mutations = [
    {
        nom: "normalisation-identite",
        ancien: "export const normaliser = angle => ((angle % 360) + 360) % 360;",
        nouveau: "export const normaliser = angle => angle % 360;",
    },
    {
        nom: "signe-angle-relatif",
        ancien: "normaliser(normaliser(direction) - normaliser(cap) + 180) - 180",
        nouveau: "normaliser(normaliser(cap) - normaliser(direction) + 180) - 180",
    },
    {
        nom: "signe-rotation-babylon",
        ancien: "Number.isFinite(angle) ? -radians(angle) : null",
        nouveau: "Number.isFinite(angle) ? radians(angle) : null",
    },
    {
        nom: "borne-latitude",
        ancien: "Math.abs(point.lat) <= 90",
        nouveau: "Math.abs(point.lat) < 90",
    },
    {
        nom: "axes-geojson-inverses",
        ancien: "const point = { lng: coordonnees[0], lat: coordonnees[1] };",
        nouveau: "const point = { lng: coordonnees[1], lat: coordonnees[0] };",
    },
    {
        nom: "rayon-terrestre-reduit",
        ancien: "const RAYON_TERRE = 6371000;",
        nouveau: "const RAYON_TERRE = 637100;",
    },
    {
        nom: "cap-est-inverse",
        ancien: "Math.sin(delta) * Math.cos(latB),",
        nouveau: "-Math.sin(delta) * Math.cos(latB),",
    },
    {
        nom: "segments-degeneres-conserves",
        ancien: "if (metres < 0.01) continue;",
        nouveau: "if (false) continue;",
    },
    {
        nom: "candidat-local-ignore",
        ancien: "if (!local || score(candidat) < score(local)) local = candidat;",
        nouveau: "if (!local) local = candidat;",
    },
    {
        nom: "confirmation-gps-dix-minutes",
        ancien: "export const DELAI_CONFIRMATION_GPS_MAX_MS = 15_000;",
        nouveau: "export const DELAI_CONFIRMATION_GPS_MAX_MS = 600_000;",
    },
];

const repertoireTemp = await mkdtemp(join(tmpdir(), "ar-navigator-mutations-"));
const compteRendu = [];

try {
    await mkdir(dossierLogs, { recursive: true });
    const assertionProbe = join(repertoireTemp, "probe-assertion.test.mjs");
    const executionProbe = join(repertoireTemp, "probe-execution.test.mjs");
    await writeFile(assertionProbe,
        'import assert from "node:assert/strict"; import test from "node:test"; test("assertion probe", () => assert.equal(1, 2));\n');
    await writeFile(executionProbe,
        'import test from "node:test"; test("execution probe", () => { throw new TypeError("runtime probe"); });\n');

    const sortieAssertion = exécuterNode(["--test", assertionProbe], repertoireTemp);
    const sortieExecution = exécuterNode(["--test", executionProbe], repertoireTemp);
    assert.equal(classerResultat(sortieAssertion), "echec-assertion",
        "Le détecteur doit reconnaître une assertion réellement échouée.");
    assert.equal(classerResultat(sortieExecution), "erreur-execution",
        "Le détecteur ne doit pas compter une exception TypeError comme mutation tuée.");
    assert.equal(classerResultat({ status: null, error: new Error("spawn probe") }), "erreur-execution",
        "Un échec de démarrage ne doit pas être compté comme une assertion.");
    console.log(`[TEST] MUTATION_CLASSIFIER=PASS assertionExit=${sortieAssertion.status} runtimeExit=${sortieExecution.status}`);

    const sourceOriginal = await readFile(join(racineTd5, "navigation.mjs"), "utf8");
    for (let index = 0; index < mutations.length; index++) {
        const mutation = mutations[index];
        const dossierVariante = join(repertoireTemp, `variante-${String(index + 1).padStart(2, "0")}`);
        const dossierVarianteTests = join(dossierVariante, "tests");
        await mkdir(dossierVarianteTests, { recursive: true });
        const sourceMutant = remplacerUneFois(sourceOriginal, mutation.ancien, mutation.nouveau, mutation.nom);
        await writeFile(join(dossierVariante, "navigation.mjs"), sourceMutant);
        for (const nomTest of nomsTests) {
            await writeFile(join(dossierVarianteTests, nomTest), await readFile(join(dossierTests, nomTest)));
        }

        const resultat = exécuterNode([
            "--test",
            "tests/navigation.test.mjs",
            "tests/fuzz.test.mjs",
        ], dossierVariante);
        const classification = classerResultat(resultat);
        const etiquette = String(index + 1).padStart(2, "0");
        await writeFile(join(dossierLogs, `mutation-${etiquette}-${mutation.nom}.stdout.txt`), resultat.stdout ?? "");
        await writeFile(join(dossierLogs, `mutation-${etiquette}-${mutation.nom}.stderr.txt`), resultat.stderr ?? "");
        await writeFile(join(dossierLogs, `mutation-${etiquette}-${mutation.nom}.exit.txt`),
            `${resultat.status ?? "null"}${resultat.signal ? ` signal=${resultat.signal}` : ""}\n`);

        const detectee = classification === "echec-assertion" && resultat.status !== 0;
        compteRendu.push({
            index: index + 1,
            nom: mutation.nom,
            exitCode: resultat.status,
            classification,
            detectee,
            spawnError: resultat.error?.message ?? null,
            stdoutFile: `mutation-${etiquette}-${mutation.nom}.stdout.txt`,
            stderrFile: `mutation-${etiquette}-${mutation.nom}.stderr.txt`,
            exitFile: `mutation-${etiquette}-${mutation.nom}.exit.txt`,
        });
        console.log(`[TEST] MUTATION_${etiquette}=${mutation.nom} exit=${resultat.status ?? "null"} classification=${classification} détectée=${detectee ? "OUI" : "NON"}`);

        if (!detectee) {
            await writeFile(join(dossierLogs, "mutation-summary-failed.json"),
                JSON.stringify({ mutations: compteRendu }, null, 2) + "\n");
            throw new Error(`Mutation ${mutation.nom}: échec non attribuable à une assertion de test.`);
        }
    }

    const resume = {
        commandeEnfant: "node --test tests/navigation.test.mjs tests/fuzz.test.mjs",
        testsMutation: nomsTests,
        detection: "une mutation est tuée seulement si le processus échoue avec AssertionError/ERR_ASSERTION, sans erreur d’exécution",
        nombreMutations: mutations.length,
        score: `${compteRendu.filter(item => item.detectee).length}/${mutations.length}`,
        mutations: compteRendu,
    };
    assert.equal(resume.score, `${mutations.length}/${mutations.length}`,
        "La recette doit échouer si le score agrégé des mutations n’atteint pas 100 %.");
    await writeFile(join(dossierLogs, "targeted-mutations-summary.json"), JSON.stringify(resume, null, 2) + "\n");
    console.log(`[TEST] MUTATION_SCORE=${resume.score}`);
} finally {
    const tempBase = resolve(tmpdir()) + sep;
    const cible = resolve(repertoireTemp);
    if (!cible.toLowerCase().startsWith(tempBase.toLowerCase())
        || !relative(tempBase, cible).startsWith("ar-navigator-mutations-")) {
        throw new Error(`Refus de supprimer hors du dossier temporaire prévu : ${cible}`);
    }
    await rm(cible, { recursive: true, force: true });
}
