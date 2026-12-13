import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname, resolve, sep } from "node:path";
import { chromium } from "playwright";

const racine = resolve(import.meta.dirname, "..");
const preuves = resolve(racine, "docs", "preuves");
const suffixe = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
const preuve = resolve(preuves, `TD5-ANNONCES-SIMULEES-${suffixe}.png`);
assert(!existsSync(preuve), `La preuve existe deja : ${preuve}`);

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
let codeSortie = 0;
const erreurs = [];
try {
    const adresse = await new Promise((ok, ko) => {
        serveur.once("error", ko);
        serveur.listen(0, "127.0.0.1", () => ok(serveur.address()));
    });
    browser = await chromium.launch(process.platform === "win32" ? { channel: "chrome" } : {});
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await context.addInitScript(() => {
        window.testSpeechSpoken = [];
        window.testSpeechCancelled = 0;
        class Utterance {
            constructor(text) { this.text = text; }
        }
        const speech = {
            cancel() { window.testSpeechCancelled++; },
            speak(utterance) { window.testSpeechSpoken.push({ text: utterance.text, lang: utterance.lang }); },
        };
        Object.defineProperty(window, "SpeechSynthesisUtterance", { configurable: true, value: Utterance });
        Object.defineProperty(window, "speechSynthesis", { configurable: true, value: speech });
    });
    const page = await context.newPage();
    page.on("pageerror", erreur => erreurs.push(erreur.message));
    await page.route("https://tile.openstreetmap.org/**", route => route.fulfill({
        contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>',
    }));
    await page.route("https://data.geopf.fr/geocodage/search**", async route => {
        const url = new URL(route.request().url());
        const query = url.searchParams.get("q") ?? "";
        const index = url.searchParams.get("index") ?? "address";
        const features = index === "poi" ? [] : [{
            geometry: { type: "Point", coordinates: query.includes("Arrivée") ? [7.2717, 43.6970] : [7.2706, 43.6973] },
            properties: { label: query.includes("Arrivée") ? "Arrivée test · Nice" : "Départ test · Nice" },
        }];
        await route.fulfill({ json: { features } });
    });
    let appelsRoutage = 0;
    await page.route("https://routing.openstreetmap.de/routed-foot/**", async route => {
        appelsRoutage++;
        const url = new URL(route.request().url());
        const segment = url.pathname.split("/route/v1/driving/")[1]?.split("?")[0] ?? "";
        const coordinates = segment.split(";").map(point => point.split(",").map(Number));
        await route.fulfill({ status: 200, json: {
            code: "Ok",
            routes: [{
                distance: 134, duration: 105,
                geometry: { type: "LineString", coordinates },
                legs: [{ distance: 134, duration: 105, steps: [{ mode: "walking", distance: 134, duration: 105,
                    name: "Voie simulée", maneuver: { type: "depart" } }] }],
            }],
        } });
    });

    await page.goto(`http://127.0.0.1:${adresse.port}/index.html?carte=leaflet`, { waitUntil: "domcontentloaded" });
    const bouton = page.locator("#annonces-vocales");
    assert.equal(await bouton.getAttribute("aria-pressed"), "false");
    await bouton.click();
    assert.equal(await bouton.getAttribute("aria-pressed"), "true");
    assert.equal(await bouton.innerText(), "Désactiver les annonces vocales");

    await page.locator("#type-point").selectOption("depart");
    await page.locator("#adresse").fill("Départ test");
    await page.locator("#chercher").click();
    await page.locator("#resultats button").first().waitFor();
    await page.locator("#resultats button").first().click();
    await page.waitForTimeout(1100);
    await page.locator("#type-point").selectOption("destination");
    await page.locator("#adresse").fill("Arrivée test");
    await page.locator("#chercher").click();
    await page.locator("#resultats button").first().waitFor();
    await page.locator("#resultats button").first().click();
    assert.equal(await page.locator("#calculer").isEnabled(), true);
    await page.locator("#calculer").click();
    await page.waitForFunction(() => document.querySelector("#statut-trajet").textContent.includes("Itinéraire piéton · OSRM/FOSSGIS"));

    const parlees = await page.evaluate(() => window.testSpeechSpoken);
    assert.equal(appelsRoutage, 1);
    assert(parlees.some(entree => entree.text === "Itinéraire piéton calculé."));
    assert(parlees.every(entree => entree.lang === "fr-FR"));
    assert.equal(await bouton.getAttribute("aria-pressed"), "true");
    await bouton.scrollIntoViewIfNeeded();
    await page.screenshot({ path: preuve });
    await bouton.click();
    assert.equal(await bouton.getAttribute("aria-pressed"), "false");
    assert.equal(await bouton.innerText(), "Activer les annonces vocales");
    const annulations = await page.evaluate(() => window.testSpeechCancelled);
    assert(annulations >= 3, "La désactivation doit annuler toute lecture en cours.");
    assert.deepEqual(erreurs, []);

    console.log("[TEST] Bouton annonces vocales : activation/desactivation et aria-pressed conformes.");
    console.log("[TEST] Itineraire OSRM simule : annonce unique 'Itinéraire piéton calculé.' en fr-FR.");
    console.log("[TEST] Desactivation : annulation SpeechSynthesis confirmee; erreurs JavaScript non gerees : 0.");
    console.log(`[TEST] Capture : ${preuve.split(sep).slice(-1)[0]}.`);
    await context.close();
} catch (erreur) {
    codeSortie = 1;
    console.error("[TEST][ERROR]", erreur.stack ?? erreur);
} finally {
    await browser?.close();
    await new Promise(resolve => serveur.close(resolve));
}
process.exitCode = codeSortie;
