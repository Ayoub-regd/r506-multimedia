import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { chromium } from "playwright";
import verifier from "./parcours.mjs";

const racine = resolve(import.meta.dirname, "..");
const prefixe = "/r506-multimedia/TD5/";
const types = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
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
const base = process.argv[2] ?? `http://127.0.0.1:${adresse.port}${prefixe}`;
let browser;
try {
    try {
        browser = await chromium.launch(process.platform === "win32" ? { channel: "chrome" } : {});
    } catch (erreur) {
        if (process.platform !== "win32" || !String(erreur.message).includes("Executable doesn't exist")) {
            throw erreur;
        }
        browser = await chromium.launch();
    }
    console.log("[TEST] Navigateur " + browser.browserType().name() + " " + browser.version() + ".");
    const resultats = await verifier(browser, base);
    for (const resultat of resultats) console.log("[TEST]", resultat);
} finally {
    await browser?.close();
    if (serveur.listening) {
        await new Promise(resolveServeur => serveur.close(resolveServeur));
    }
}
