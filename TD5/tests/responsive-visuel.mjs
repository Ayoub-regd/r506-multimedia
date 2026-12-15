import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname, resolve, sep } from "node:path";
import { chromium } from "playwright";

const racine = resolve(import.meta.dirname, "..");
const preuves = resolve(racine, "docs", "preuves");
const suffixe = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
const tailles = [
    { largeur: 320, hauteur: 568, nom: "320x568" },
    { largeur: 390, hauteur: 844, nom: "390x844" },
    { largeur: 844, hauteur: 390, nom: "844x390" },
];
const captures = tailles.map(({ nom }) => resolve(preuves, `TD5-RESPONSIVE-${nom}-${suffixe}.png`));
for (const capture of captures) assert(!existsSync(capture), `La preuve existe deja : ${capture}`);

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
const observations = [];
try {
    const adresse = await new Promise((ok, ko) => {
        serveur.once("error", ko);
        serveur.listen(0, "127.0.0.1", () => ok(serveur.address()));
    });
    browser = await chromium.launch(process.platform === "win32" ? { channel: "chrome" } : {});
    for (let index = 0; index < tailles.length; index++) {
        const taille = tailles[index];
        const context = await browser.newContext({
            viewport: { width: taille.largeur, height: taille.hauteur }, isMobile: true, hasTouch: true,
        });
        const page = await context.newPage();
        page.on("pageerror", erreur => erreurs.push(`${taille.nom}: ${erreur.message}`));
        await page.route("https://tile.openstreetmap.org/**", route => route.fulfill({
            contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>',
        }));
        await page.goto(`http://127.0.0.1:${adresse.port}/index.html`, { waitUntil: "domcontentloaded" });
        await page.locator("#carte .leaflet-control-zoom").waitFor({ timeout: 15000 });
        const mesure = await page.evaluate(() => {
            const rect = selecteur => {
                const r = document.querySelector(selecteur).getBoundingClientRect();
                return { top: Math.round(r.top + scrollY), left: Math.round(r.left), right: Math.round(r.right),
                    bottom: Math.round(r.bottom + scrollY), width: Math.round(r.width), height: Math.round(r.height) };
            };
            const controles = [...document.querySelectorAll("button, input, select")]
                .filter(element => !element.disabled && element.getBoundingClientRect().width > 0)
                .map(element => ({ element, zone: element.type === "checkbox" ? element.closest("label") : element }));
            return {
                innerWidth, documentWidth: document.documentElement.scrollWidth,
                mapEngine: document.querySelector("#carte.leaflet-container") ? "Leaflet"
                    : document.querySelector("#carte .maplibregl-canvas") ? "MapLibre" : "indisponible",
                guideOpen: document.querySelector("#guide-utilisation").open,
                guideHeight: Math.round(document.querySelector("#guide-utilisation").getBoundingClientRect().height),
                search: rect("#recherche"), searchInputWidth: Math.round(document.querySelector("#adresse").getBoundingClientRect().width), map: rect("#carte"),
                mapToolbar: rect(".carte-toolbar"), mapZoom: rect("#carte .leaflet-control-zoom"), voice: rect("#voix"),
                emptyRoutePanelsHidden: document.querySelector("#points-panel").hidden && document.querySelector("#consignes-trajet").hidden,
                coreActionsVisible: ["#demarrer", "#calculer"].every(selecteur => {
                    const r = document.querySelector(selecteur).getBoundingClientRect();
                    return r.top >= 0 && r.bottom <= innerHeight;
                }),
                smallTargets: controles.filter(({ zone }) => zone && zone.getBoundingClientRect().height < 44)
                    .map(({ element, zone }) => ({ tag: element.tagName, type: element.type ?? "", id: element.id,
                        label: element.closest("label")?.innerText ?? element.innerText,
                        height: Math.round(zone.getBoundingClientRect().height) })),
            };
        });
        const visibleMapHeight = Math.max(0, Math.min(mesure.map.top + mesure.map.height, taille.hauteur) - Math.max(mesure.map.top, 0));
        observations.push({ ...taille, ...mesure, visibleMapHeight });
        await page.screenshot({ path: captures[index] });

        await page.locator("#guide-utilisation > summary").click();
        const guideOuvert = await page.locator("#guide-contenu").evaluate(element => {
            const rect = element.getBoundingClientRect();
            return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom,
                width: rect.width, height: rect.height, scrollHeight: element.scrollHeight,
                viewportWidth: innerWidth, viewportHeight: innerHeight };
        });
        assert.ok(guideOuvert.left >= 0 && guideOuvert.right <= guideOuvert.viewportWidth
            && guideOuvert.top >= 0 && guideOuvert.bottom <= guideOuvert.viewportHeight,
        `${taille.nom}: le guide ouvert doit rester entièrement accessible dans l’écran.`);
        assert.ok(guideOuvert.width <= guideOuvert.viewportWidth && guideOuvert.height > 100,
            `${taille.nom}: le panneau du guide est trop étroit ou trop petit.`);
        observations[index].guidePopover = { width: Math.round(guideOuvert.width), height: Math.round(guideOuvert.height),
            scrollHeight: guideOuvert.scrollHeight };
        await page.locator("#guide-utilisation > summary").click();

        await page.locator("#agrandir-carte").click();
        await page.waitForFunction(() => document.body.classList.contains("carte-agrandie"));
        const agrandie = await page.evaluate(() => {
            const rect = selecteur => {
                const r = document.querySelector(selecteur).getBoundingClientRect();
                return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
            };
            const visible = selecteur => document.querySelector(selecteur).getClientRects().length > 0;
            return { width: document.documentElement.scrollWidth, viewport: innerWidth, height: rect("#carte").height,
                map: rect("#carte"), toolbar: rect(".carte-toolbar"), zoom: rect("#carte .leaflet-control-zoom"),
                toggle: rect("#agrandir-carte"), attribution: rect("#carte .leaflet-control-attribution"),
                searchVisible: visible("#recherche"), optionsVisible: visible("#options-avancees"),
                diagnosticsVisible: visible("#diagnostic"), mapControlsVisible: visible("#vue-carte") && visible("#agrandir-carte"),
                toggleLabel: document.querySelector("#agrandir-carte").getAttribute("aria-label") };
        });
        assert.ok(agrandie.width <= agrandie.viewport, `${taille.nom}: la carte agrandie déborde horizontalement.`);
        assert.ok(agrandie.height >= taille.hauteur * 0.85, `${taille.nom}: la carte agrandie n’occupe pas assez de hauteur.`);
        assert.ok(agrandie.height >= mesure.map.height + 40, `${taille.nom}: l’agrandissement n’ajoute pas au moins 40 px.`);
        assert.equal(agrandie.searchVisible, false, `${taille.nom}: la recherche doit disparaître en mode carte agrandie.`);
        assert.equal(agrandie.optionsVisible, false, `${taille.nom}: les options doivent disparaître en mode carte agrandie.`);
        assert.equal(agrandie.diagnosticsVisible, false, `${taille.nom}: le diagnostic doit disparaître en mode carte agrandie.`);
        assert.equal(agrandie.mapControlsVisible, true, `${taille.nom}: les commandes de carte doivent rester accessibles.`);
        assert.equal(agrandie.toggleLabel, "Réduire la carte");
        assert.ok(agrandie.toolbar.left >= agrandie.zoom.right,
            `${taille.nom}: le sélecteur recouvre le zoom en mode carte agrandie.`);
        assert.ok(agrandie.toggle.left >= agrandie.map.left && agrandie.toggle.right <= agrandie.map.right
            && agrandie.toggle.bottom < agrandie.attribution.top,
        `${taille.nom}: le bouton Réduire sort de la carte ou recouvre son attribution.`);
        if (taille.nom === "390x844") {
            await page.screenshot({ path: resolve(racine, "logs", "raw", `carte-agrandie-${suffixe}.png`) });
        }
        if (taille.nom === "844x390") {
            await page.keyboard.press("Escape");
        } else {
            await page.locator("#agrandir-carte").click();
        }
        await page.waitForFunction(() => !document.body.classList.contains("carte-agrandie"));
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const hauteurReduite = await page.locator("#carte").evaluate(element => element.getBoundingClientRect().height);
        assert.ok(Math.abs(hauteurReduite - mesure.map.height) <= 4,
            `${taille.nom}: la carte ne retrouve pas sa taille compacte initiale.`);
        assert.ok(await page.locator("#recherche").isVisible(), `${taille.nom}: la recherche ne réapparaît pas après réduction.`);
        observations[index].expandedHeight = Math.round(agrandie.height);
        observations[index].collapsedAgainHeight = Math.round(hauteurReduite);
        await context.close();
    }
    for (const o of observations) {
        console.log(`[TEST] ${o.nom}: viewport=${o.largeur}x${o.hauteur}, documentWidth=${o.documentWidth}, engine=${o.mapEngine}, guideOpen=${o.guideOpen}, guideHeight=${o.guideHeight}, guidePopover=${JSON.stringify(o.guidePopover)}, searchTop=${o.search.top}, searchInputWidth=${o.searchInputWidth}, voice=${o.voice.width}x${o.voice.height}, map=${JSON.stringify(o.map)}, toolbar=${JSON.stringify(o.mapToolbar)}, zoom=${JSON.stringify(o.mapZoom)}, compact=${o.map.height}, expanded=${o.expandedHeight}, reducedAgain=${o.collapsedAgainHeight}, visibleMapHeight=${o.visibleMapHeight}, coreActionsVisible=${o.coreActionsVisible}, emptyRoutePanelsHidden=${o.emptyRoutePanelsHidden}, smallTargets=${JSON.stringify(o.smallTargets)}.`);
    }
    assert(observations.every(o => o.documentWidth <= o.innerWidth), "Débordement horizontal sur au moins un viewport.");
    assert(observations.filter(o => o.largeur < o.hauteur).every(o => !o.guideOpen && o.search.top < o.hauteur), "Le guide masque la recherche au chargement sur un viewport portrait.");
    assert(observations.every(o => o.mapEngine === "Leaflet"), "Un écran tactile n’utilise pas le moteur cartographique léger.");
    assert(observations.every(o => o.coreActionsVisible), "Les commandes principales sortent du premier écran.");
    assert(observations.filter(o => o.largeur < o.hauteur).every(o => o.searchInputWidth >= 120), "Le champ de recherche est trop étroit sur téléphone.");
    assert(observations.every(o => o.voice.height >= 44), "Le bouton micro a une zone tactile trop petite.");
    assert(observations.every(o => o.mapToolbar.left >= o.map.left && o.mapToolbar.right <= o.map.right
        && o.mapToolbar.top >= o.map.top && o.mapToolbar.bottom < o.map.top + 110),
    "Le sélecteur de fond n'est pas placé compactement en haut de la carte.");
    assert(observations.every(o => o.mapToolbar.left >= o.mapZoom.right),
        "Le sélecteur recouvre les commandes tactiles de zoom.");
    assert(observations.every(o => o.emptyRoutePanelsHidden), "Des volets de trajet vides occupent l’écran initial.");
    assert(observations.find(o => o.nom === "844x390")?.visibleMapHeight >= 120, "La carte est hors écran en paysage téléphone.");
    assert(observations.every(o => o.smallTargets.length === 0), "Une zone tactile active mesure moins de 44 px.");
    assert.deepEqual(erreurs, [], "Erreur JavaScript non gérée pendant le contrôle responsive.");
    console.log(`[TEST] Captures : ${captures.map(path => path.split(sep).at(-1)).join(", ")}.`);
} catch (erreur) {
    codeSortie = 1;
    console.error("[TEST][ERROR]", erreur.stack ?? erreur);
} finally {
    await browser?.close();
    await new Promise(resolve => serveur.close(resolve));
}
process.exitCode = codeSortie;
