import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname, resolve, sep } from "node:path";
import { chromium } from "playwright";

const racine = resolve(import.meta.dirname, "..");
const preuves = resolve(racine, "docs", "preuves");
const suffixe = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
const images = [
    resolve(preuves, `TD5-VOIX-RECHERCHE-SIMULEE-RESULTATS-${suffixe}.png`),
    resolve(preuves, `TD5-VOIX-RECHERCHE-SIMULEE-CHOIX-${suffixe}.png`),
];
for (const image of images) assert(!existsSync(image), `La preuve existe deja : ${image}`);

const types = {
    ".css": "text/css; charset=utf-8", ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
};
const serveur = createServer(async (req, res) => {
    const chemin = resolve(racine, decodeURIComponent(new URL(req.url, "http://localhost").pathname.slice(1)) || "index.html");
    if (!chemin.startsWith(racine + sep)) return res.writeHead(404).end();
    try {
        res.writeHead(200, { "Content-Type": types[extname(chemin)] ?? "application/octet-stream", "Cache-Control": "no-store" });
        res.end(await readFile(chemin));
    } catch { res.writeHead(404).end(); }
});

let browser;
const erreurs = [];
let codeSortie = 0;
try {
    const adresse = await new Promise((ok, ko) => {
        serveur.once("error", ko);
        serveur.listen(0, "127.0.0.1", () => ok(serveur.address()));
    });
    browser = await chromium.launch(process.platform === "win32" ? { channel: "chrome" } : {});
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await context.addInitScript(() => {
        window.testVoiceSessions = [];
        window.SpeechRecognition = class {
            constructor() { window.testVoiceSessions.push(this); }
            start() { queueMicrotask(() => this.onstart?.()); }
            stop() { queueMicrotask(() => this.onend?.()); }
            abort() { queueMicrotask(() => this.onend?.()); }
        };
    });
    const page = await context.newPage();
    page.on("pageerror", erreur => erreurs.push(erreur.message));
    await page.route("https://tile.openstreetmap.org/**", route => route.fulfill({
        contentType: "image/svg+xml",
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>',
    }));
    const requetesIGN = [];
    await page.route("https://data.geopf.fr/geocodage/search**", async route => {
        const url = new URL(route.request().url());
        const index = url.searchParams.get("index") ?? "address";
        requetesIGN.push({ q: url.searchParams.get("q"), index });
        const features = index === "poi" ? [{
            geometry: { type: "Point", coordinates: [2.29424, 48.858264] },
            properties: { toponym: "Tour Eiffel", city: ["Paris"], category: ["monument"], score: 0.91 },
        }] : [{
            geometry: { type: "Point", coordinates: [2.295, 48.8585] },
            properties: { label: "Avenue Gustave Eiffel, Paris" },
        }];
        await route.fulfill({ json: { features } });
    });

    await page.goto(`http://127.0.0.1:${adresse.port}/index.html?carte=leaflet`, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.querySelector("#vue-carte")
        && !document.querySelector("#vue-carte").disabled);
    assert.equal(await page.locator("#voix").getAttribute("aria-label"), "Recherche vocale");
    assert.equal(await page.locator("#voix svg").count(), 1, "Le bouton voix porte son icône SVG intégrée.");
    assert.equal(await page.locator("#voix").evaluate(el => el.closest("form")?.id), "recherche",
        "La commande vocale est voisine du champ de recherche.");
    const barreRecherche = await page.evaluate(() => {
        const input = document.querySelector("#adresse").getBoundingClientRect();
        const micro = document.querySelector("#voix").getBoundingClientRect();
        const carte = document.querySelector("#carte").getBoundingClientRect();
        const fond = document.querySelector("#vue-carte").getBoundingClientRect();
        return { inputTop: input.top, microTop: micro.top, fondTop: fond.top, carteTop: carte.top };
    });
    assert(Math.abs(barreRecherche.inputTop - barreRecherche.microTop) < 3,
        "Champ de saisie et bouton micro sont sur la même ligne.");
    assert(Math.abs(barreRecherche.carteTop - barreRecherche.fondTop) < 50,
        "Le sélecteur de fond se trouve directement sur la carte mobile.");
    await page.locator("#voix").click();
    await page.waitForFunction(() => document.querySelector("#statut-recherche").textContent.includes("Écoute active"));
    const session1 = await page.evaluate(() => window.testVoiceSessions.length - 1);
    await page.evaluate(i => window.testVoiceSessions[i].onresult({ results: [[{ transcript: "Tour Eiffel" }]] }), session1);
    await page.evaluate(i => window.testVoiceSessions[i].onend(), session1);
    await page.waitForFunction(() => document.querySelectorAll("#resultats button").length === 2);

    assert.equal(await page.locator("#adresse").inputValue(), "Tour Eiffel");
    assert.match(await page.locator("#statut-recherche").innerText(), /Entendu « Tour Eiffel »/,
        "Le statut confirme visuellement le texte reconnu et le résultat de la recherche.");
    assert(requetesIGN.length === 2 && requetesIGN.every(r => r.q === "Tour Eiffel"));
    assert(requetesIGN.some(r => r.index === "address") && requetesIGN.some(r => r.index === "poi"));
    const destinations = await page.locator("#destination").innerText();
    assert(destinations.includes("Aucune destination choisie"), "La voix ne doit pas choisir le lieu automatiquement.");
    await page.locator("#resultats").scrollIntoViewIfNeeded();
    await page.screenshot({ path: images[0] });

    await page.getByRole("button", { name: /Tour Eiffel · Paris · monument/ }).click();
    assert((await page.locator("#destination").innerText()).includes("Tour Eiffel · Paris · monument"));
    await page.locator("#diagnostic summary").click();
    assert(!(await page.locator("#journal").innerText()).includes("Tour Eiffel"), "La transcription ne doit pas apparaître dans les logs.");
    await page.screenshot({ path: images[1], fullPage: true });

    await page.locator("#voix").click();
    await page.waitForFunction(() => document.querySelector("#statut-recherche").textContent.includes("Écoute active"));
    const ancienne = await page.evaluate(() => window.testVoiceSessions.length - 1);
    await page.locator("#voix").click();
    await page.waitForFunction(() => document.querySelector("#voix").getAttribute("aria-pressed") === "false");
    await page.locator("#voix").click();
    await page.waitForFunction(() => document.querySelector("#statut-recherche").textContent.includes("Écoute active"));
    const active = await page.evaluate(() => window.testVoiceSessions.length - 1);
    await page.evaluate(i => window.testVoiceSessions[i].onend(), ancienne);
    assert.equal(await page.locator("#voix").getAttribute("aria-pressed"), "true");
    assert((await page.locator("#statut-recherche").innerText()).includes("Écoute active"));
    await page.evaluate(i => window.testVoiceSessions[i].onend(), active);
    await page.waitForFunction(() => document.querySelector("#voix").getAttribute("aria-pressed") === "false");
    assert.deepEqual(erreurs, []);

    console.log("[TEST] Recherche vocale simulée : transcription, deux résultats IGN, choix manuel, transcription absente des logs.");
    console.log("[TEST] Arrêt/redémarrage : callback tardif d’une ancienne session sans effet sur la session active.");
    console.log("[TEST] Erreurs JavaScript non gérées : 0.");
    console.log(`[TEST] Captures : ${images.map(x => x.split(sep).slice(-1)[0]).join(", ")}.`);
    await context.close();
} catch (erreur) {
    codeSortie = 1;
    console.error("[TEST][ERROR]", erreur.stack ?? erreur);
} finally {
    await browser?.close();
    await new Promise(resolve => serveur.close(resolve));
}
process.exitCode = codeSortie;
