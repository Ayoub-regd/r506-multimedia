import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { chromium } from "playwright";

const racine = resolve(import.meta.dirname, "..");
const prefixe = "/r506-multimedia/TD5/";
const types = { ".css": "text/css; charset=utf-8", ".mjs": "text/javascript; charset=utf-8" };
const fauxMapLibre = `
export class NavigationControl {}
export class Map {
    constructor() { window.__mapRemoveCount = 0; this.listeners = {}; this.oneShot = {}; }
    addControl() { return this; }
    on(name, callback) { (this.listeners[name] ??= []).push(callback); return this; }
    once(name, callback) {
        (this.oneShot[name] ??= []).push(callback);
        if (name === "error") queueMicrotask(() => {
            const event = { error: new Error("Échec simulé pendant l'initialisation") };
            for (const listener of this.listeners.error ?? []) listener(event);
            for (const listener of this.oneShot.error ?? []) listener(event);
            this.oneShot.error = [];
        });
        return this;
    }
    loaded() { return false; }
    remove() {
        window.__mapRemoveCount += 1;
        window.__mapRemovedBeforeLeaflet = !window.__leafletMockLoaded;
    }
}
`;
const fauxLeaflet = `
window.__leafletMockLoaded = true;
const couche = () => ({
    addTo() { return this; },
    bindTooltip(content) {
        window.__tooltipContent = content;
        const rendu = document.createElement("div");
        if (content instanceof HTMLElement) rendu.append(content.cloneNode(true));
        else rendu.innerHTML = String(content);
        document.body.append(rendu);
        window.__tooltipRendered = rendu;
        return this;
    },
});
window.L = {
    map(element) {
        return {
            setView() { return this; },
            on() { return this; },
            getCenter() { return { lat: 43.7, lng: 7.27 }; },
            getZoom() { return 13; },
            getSize() { return { x: element.clientWidth, y: element.clientHeight }; },
            latLngToContainerPoint() { return { x: 10, y: 10 }; },
        };
    },
    tileLayer() { return { addTo() { return this; }, on() { return this; } }; },
    layerGroup() { return { addTo() { return this; }, clearLayers() {} }; },
    circleMarker: couche,
    circle: couche,
    polyline: couche,
};
`;

const serveur = createServer(async (requete, reponse) => {
    let url;
    try { url = new URL(requete.url, "http://127.0.0.1"); }
    catch { reponse.writeHead(400).end(); return; }
    if (url.pathname === `${prefixe}__carte-securite.html`) {
        reponse.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        reponse.end("<!doctype html><meta charset=utf-8><div id=carte style='width:400px;height:300px'></div>");
        return;
    }
    if (!url.pathname.startsWith(prefixe)) { reponse.writeHead(404).end(); return; }
    const chemin = resolve(racine, decodeURIComponent(url.pathname.slice(prefixe.length)));
    if (!chemin.startsWith(racine + sep)) { reponse.writeHead(404).end(); return; }
    try {
        const contenu = await readFile(chemin);
        reponse.writeHead(200, { "Content-Type": types[extname(chemin)] ?? "application/octet-stream" });
        reponse.end(contenu);
    } catch { reponse.writeHead(404).end(); }
});

const adresse = await new Promise((resolveAdresse, rejeter) => {
    serveur.once("error", rejeter);
    serveur.listen(0, "127.0.0.1", () => resolveAdresse(serveur.address()));
});
let navigateur;
try {
    try {
        navigateur = await chromium.launch(process.platform === "win32" ? { channel: "chrome" } : {});
    } catch (erreur) {
        if (process.platform !== "win32" || !String(erreur.message).includes("Executable doesn't exist")) throw erreur;
        navigateur = await chromium.launch();
    }
    const page = await navigateur.newPage();
    await page.route("https://unpkg.com/maplibre-gl@6.22.0/dist/maplibre-gl.css", route =>
        route.fulfill({ status: 200, contentType: "text/css", body: "" }));
    await page.route("https://unpkg.com/maplibre-gl@6.22.0/dist/maplibre-gl.mjs", route =>
        route.fulfill({ status: 200, contentType: "text/javascript", headers: { "Access-Control-Allow-Origin": "*" }, body: fauxMapLibre }));
    await page.route("https://unpkg.com/leaflet@1.9.4/dist/leaflet.css", route =>
        route.fulfill({ status: 200, contentType: "text/css", body: "" }));
    await page.route("https://unpkg.com/leaflet@1.9.4/dist/leaflet.js", route =>
        route.fulfill({ status: 200, contentType: "text/javascript", body: fauxLeaflet }));
    await page.goto(`http://127.0.0.1:${adresse.port}${prefixe}__carte-securite.html?carte=maplibre`);

    const initialisation = await page.evaluate(async () => {
        const { creerCarte } = await import("./carte.mjs");
        const carte = await creerCarte({
            element: document.querySelector("#carte"),
            centre: { lat: 43.7, lng: 7.27 },
            journaliser() {},
            onSelection() {},
        });
        const nomExterne = '<img id="td5-xss" src="invalide" onerror="window.__td5XssExecuted=true"><svg onload="window.__td5XssExecuted=true"></svg>';
        carte.setPoints([{ lat: 43.7, lng: 7.27, role: "etape", nom: nomExterne }]);
        return {
            moteur: carte.moteur,
            mapsLiberees: window.__mapRemoveCount,
            mapLibereeAvantLeaflet: window.__mapRemovedBeforeLeaflet,
            tooltipEstElement: window.__tooltipContent instanceof HTMLElement,
            texteTooltip: window.__tooltipContent?.textContent,
            enfantsTooltip: window.__tooltipContent?.childElementCount,
            texteRendu: window.__tooltipRendered?.textContent,
            elementInjecte: Boolean(document.querySelector("#td5-xss")),
            codeExecute: Boolean(window.__td5XssExecuted),
            nomExterne,
        };
    });

    assert.equal(initialisation.moteur, "Leaflet 1.9.4 (secours)");
    assert.equal(initialisation.mapsLiberees, 1, "L’instance MapLibre échouée doit être libérée avant le repli.");
    assert.equal(initialisation.mapLibereeAvantLeaflet, true, "La libération doit précéder le chargement du secours Leaflet.");
    console.log("[TEST] Échec d’initialisation MapLibre simulé, instance libérée une fois, repli Leaflet créé.");

    assert.equal(initialisation.tooltipEstElement, true, "Le tooltip doit recevoir un élément, pas une chaîne HTML.");
    assert.equal(initialisation.texteTooltip, initialisation.nomExterne);
    assert.equal(initialisation.enfantsTooltip, 0, "Le nom externe doit rester un nœud texte.");
    assert.equal(initialisation.texteRendu, initialisation.nomExterne);
    assert.equal(initialisation.elementInjecte, false, "Le nom externe ne doit pas créer d’élément HTML.");
    assert.equal(initialisation.codeExecute, false, "Le nom externe ne doit pas exécuter d’attribut événement.");
    console.log("[TEST] Nom de lieu hostile rendu comme texte avec textContent, sans élément injecté ni code exécuté.");
} finally {
    await navigateur?.close();
    if (serveur.listening) await new Promise(resolveServeur => serveur.close(resolveServeur));
}
