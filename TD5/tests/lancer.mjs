import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { chromium, firefox, webkit } from "playwright";
import verifier from "./parcours.mjs";
import verifierAvance from "./avances.mjs";
import verifierCompatibilite from "./compatibilite.mjs";
import verifierMonument from "./monument.mjs";
import verifierMonumentsCibles from "./monuments-cibles.mjs";
import verifierTransitions from "./transitions-ciblees.mjs";
import verifierStabilisation from "./stabilisation.mjs";
import verifierEssentiel from "./essentielle.mjs";

const racine = resolve(import.meta.dirname, "..");
const prefixe = "/r506-multimedia/TD5/";
const types = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".glb": "model/gltf-binary",
    ".svg": "image/svg+xml",
    ".txt": "text/plain; charset=utf-8",
};
const serveur = createServer(async (requete, reponse) => {
    let chemin;
    try {
        chemin = decodeURIComponent(new URL(requete.url, "http://localhost").pathname);
    } catch {
        reponse.writeHead(400).end();
        return;
    }

    if (!chemin.startsWith(prefixe)) {
        reponse.writeHead(404).end();
        return;
    }
    const relatif = chemin.slice(prefixe.length) || "index.html";
    const fichier = resolve(racine, relatif);
    if (!fichier.startsWith(racine + sep)) {
        reponse.writeHead(404).end();
        return;
    }
    try {
        const contenu = await readFile(fichier);
        reponse.writeHead(200, {
            "Content-Type": types[extname(fichier)] ?? "application/octet-stream",
            "Cache-Control": "no-store",
        });
        reponse.end(contenu);
    } catch {
        reponse.writeHead(404).end();
    }
});

const adresse = await new Promise((resolveAdresse, rejeter) => {
    serveur.once("error", rejeter);
    serveur.listen(0, "127.0.0.1", () => resolveAdresse(serveur.address()));
});
let base = process.argv.slice(2).find(argument => !argument.startsWith("--"))
    ?? `http://127.0.0.1:${adresse.port}${prefixe}`;
if (!process.argv.includes("--stabilisation") && !process.argv.includes("--maplibre")) {
    const url = new URL(base);
    url.searchParams.set("carte", "leaflet");
    base = url.href;
}
let browser;
try {
    if (process.argv.includes("--matrice")) {
        const types = process.argv.includes("--webkit") ? [webkit] : [chromium, firefox, webkit];
        for (const type of types) {
            try {
                browser = await type.launch(type === chromium && process.platform === "win32" ? { channel: "chrome" } : {});
            } catch (erreur) {
                if (type === chromium) throw erreur;
                console.error("[TEST] Navigateur " + type.name() + " indisponible : " + erreur.message);
                process.exitCode = 2;
                continue;
            }
            try {
                console.log("[TEST] Navigateur " + browser.browserType().name() + " " + browser.version() + ".");
                const resultats = await verifierCompatibilite(browser, base);
                for (const resultat of resultats) console.log("[TEST]", resultat);
            } finally {
                await browser.close();
                browser = null;
            }
        }
    } else {
        try {
            browser = await chromium.launch(process.platform === "win32" ? { channel: "chrome" } : {});
        } catch (erreur) {
            if (process.platform !== "win32" || !String(erreur.message).includes("Executable doesn't exist")) throw erreur;
            browser = await chromium.launch();
        }
        console.log("[TEST] Navigateur " + browser.browserType().name() + " " + browser.version() + ".");
        const resultats = process.argv.includes("--transitions-ciblees") ? await verifierTransitions(browser, base)
            : process.argv.includes("--essentiel") ? await verifierEssentiel(browser, base)
            : process.argv.includes("--stabilisation") ? await verifierStabilisation(browser, base)
            : process.argv.includes("--monument-cible") ? await verifierMonumentsCibles(browser, base)
            : process.argv.includes("--monument") ? await verifierMonument(browser, base)
            : process.argv.includes("--avance") ? await verifierAvance(browser, base) : await verifier(browser, base);
        for (const resultat of resultats) console.log("[TEST]", resultat);
    }
} finally {
    await browser?.close();
    if (serveur.listening) {
        await new Promise(resolveServeur => serveur.close(resolveServeur));
    }
}
