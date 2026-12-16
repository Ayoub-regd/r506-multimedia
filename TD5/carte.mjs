const VERSION_MAPLIBRE = "6.22.0";
const STYLE = "https://tiles.openfreemap.org/styles/liberty";
const LIMITES_IGN = [-5.2, 41.3, 9.6, 51.1];
const IGN_WMTS = "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM_0_19&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}";
const IGN_RELIEF = "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ELEVATION.SLOPES&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM_6_14&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}";
const vide = () => ({ type: "FeatureCollection", features: [] });

function chargerCSS(id, url) {
    if (document.getElementById(id)?.sheet) return Promise.resolve();
    return new Promise((resolve, reject) => {
        const link = document.getElementById(id) ?? document.createElement("link");
        link.id = id;
        link.rel = "stylesheet";
        link.href = url;
        link.onload = () => resolve();
        link.onerror = () => reject(new Error("Feuille de style cartographique indisponible."));
        if (!link.isConnected) document.head.append(link);
    });
}

function chargerScript(id, url) {
    if (window.L && id === "leaflet-js") return Promise.resolve();
    return new Promise((resolve, reject) => {
        const script = document.getElementById(id) ?? document.createElement("script");
        script.id = id;
        script.src = url;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("Bibliothèque cartographique indisponible."));
        if (!script.isConnected) document.head.append(script);
    });
}

function cerclePrecision(point, rayon) {
    const coords = [];
    const r = 6371000;
    const lat = point.lat * Math.PI / 180;
    const lng = point.lng * Math.PI / 180;
    const angulaire = Math.max(0, rayon) / r;
    for (let i = 0; i <= 48; i++) {
        const angle = 2 * Math.PI * i / 48;
        const lat2 = Math.asin(Math.sin(lat) * Math.cos(angulaire)
            + Math.cos(lat) * Math.sin(angulaire) * Math.cos(angle));
        const lng2 = lng + Math.atan2(Math.sin(angle) * Math.sin(angulaire) * Math.cos(lat),
            Math.cos(angulaire) - Math.sin(lat) * Math.sin(lat2));
        coords.push([lng2 * 180 / Math.PI, lat2 * 180 / Math.PI]);
    }
    return { type: "Polygon", coordinates: [coords] };
}

function donneesGeoJSON(route, points, position) {
    const features = [];
    if (route?.points?.length >= 2) {
        features.push({ type: "Feature", properties: { type: "route", fictif: Boolean(route.fictif) },
            geometry: { type: "LineString", coordinates: route.points.map(p => [p.lng, p.lat]) } });
    }
    for (const point of points) {
        if (!point) continue;
        features.push({ type: "Feature", properties: { type: "etape", role: point.role,
            label: point.role === "depart" ? "Départ" : point.nom || "Arrivée" },
        geometry: { type: "Point", coordinates: [point.lng, point.lat] } });
    }
    if (position) {
        if (Number.isFinite(position.accuracy)) features.push({ type: "Feature", properties: { type: "precision" },
            geometry: cerclePrecision(position, position.accuracy) });
        features.push({ type: "Feature", properties: { type: "position" },
            geometry: { type: "Point", coordinates: [position.lng, position.lat] } });
    }
    return { type: "FeatureCollection", features };
}

function attendreChargement(map, delai = 18000) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("Délai de chargement de la carte dépassé.")), delai);
        map.once("load", () => { clearTimeout(timer); resolve(); });
        map.once("error", event => {
            if (event.error && !map.loaded()) {
                clearTimeout(timer);
                reject(event.error);
            }
        });
    });
}

function attendreRenduStable(map, sourceRequise = null, delai = 1800) {
    const estStable = () => map.isStyleLoaded() && map.areTilesLoaded() && !map.isMoving()
        && (!sourceRequise || map.isSourceLoaded(sourceRequise));
    if (estStable()) return Promise.resolve(true);
    return new Promise(resolve => {
        let termine = false;
        let timer;
        const finir = stable => {
            if (termine) return;
            termine = true;
            clearTimeout(timer);
            map.off("idle", auRepos);
            resolve(stable);
        };
        const auRepos = () => { if (estStable()) finir(true); };
        map.on("idle", auRepos);
        timer = setTimeout(() => finir(false), delai);
    });
}

function creerControleurMapLibre(element, centre, journaliser, onSelection, maplibregl) {
    let map;
    try {
        map = new maplibregl.Map({
            container: element,
            style: STYLE,
            center: [centre.lng, centre.lat],
            zoom: 13,
            maxPitch: 60,
            attributionControl: true,
            cooperativeGestures: true,
        });
    } catch (erreur) {
        throw new Error("WebGL2 indisponible : " + (erreur?.message || "initialisation impossible."));
    }
    try {
        map.addControl(new maplibregl.NavigationControl({ showCompass: true }), "top-right");
        map.on("error", event => journaliser("MAP", "warn", "Erreur de chargement d’une ressource cartographique.", 10000));
    } catch (erreur) {
        try { map.remove(); } catch {}
        throw erreur;
    }

    return attendreChargement(map).then(() => {
        const couchesBase = map.getStyle().layers.map(layer => layer.id);
        map.addSource("ar-orthophoto", { type: "raster", tiles: [IGN_WMTS], tileSize: 256,
            minzoom: 0, maxzoom: 19, bounds: LIMITES_IGN,
            attribution: '© <a href="https://www.ign.fr/">IGN</a>' });
        map.addSource("ar-relief", { type: "raster", tiles: [IGN_RELIEF], tileSize: 256,
            minzoom: 6, maxzoom: 14, bounds: LIMITES_IGN,
            attribution: '© <a href="https://www.ign.fr/">IGN</a>' });
        const premiereEtiquette = map.getStyle().layers.find(layer => layer.type === "symbol")?.id;
        map.addLayer({ id: "ar-orthophoto-layer", type: "raster", source: "ar-orthophoto",
            layout: { visibility: "none" }, paint: { "raster-opacity": 1 } }, premiereEtiquette);
        map.addLayer({ id: "ar-relief-layer", type: "raster", source: "ar-relief",
            layout: { visibility: "none" }, paint: { "raster-opacity": 0.38 } }, premiereEtiquette);
        map.addSource("ar-overlays", { type: "geojson", data: vide() });
        const route = ["==", ["get", "type"], "route"];
        map.addLayer({ id: "ar-route-shadow", type: "line", source: "ar-overlays", filter: route,
            layout: { "line-cap": "round", "line-join": "round" },
            paint: { "line-color": "#152346", "line-width": 12, "line-opacity": 0.88 } });
        map.addLayer({ id: "ar-route-halo", type: "line", source: "ar-overlays", filter: route,
            layout: { "line-cap": "round", "line-join": "round" },
            paint: { "line-color": "#ffffff", "line-width": 8, "line-opacity": 0.98 } });
        map.addLayer({ id: "ar-route", type: "line", source: "ar-overlays", filter: route,
            layout: { "line-cap": "round", "line-join": "round" },
            paint: { "line-color": ["case", ["get", "fictif"], "#c2410c", "#224de8"],
                "line-width": 5, "line-opacity": 1 } });
        map.addLayer({ id: "ar-precision-fill", type: "fill", source: "ar-overlays",
            filter: ["==", ["get", "type"], "precision"],
            paint: { "fill-color": "#08795e", "fill-opacity": 0.1 } });
        map.addLayer({ id: "ar-precision-line", type: "line", source: "ar-overlays",
            filter: ["==", ["get", "type"], "precision"],
            paint: { "line-color": "#08795e", "line-width": 2, "line-opacity": 0.75 } });
        map.addLayer({ id: "ar-waypoints", type: "circle", source: "ar-overlays",
            filter: ["==", ["get", "type"], "etape"],
            paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 5, 18, 8],
                "circle-color": ["match", ["get", "role"], "depart", "#07805d", "destination", "#d43d38", "#7742df"],
                "circle-stroke-color": "#fff", "circle-stroke-width": 2 } });
        map.addLayer({ id: "ar-waypoint-labels", type: "symbol", source: "ar-overlays",
            filter: ["==", ["get", "type"], "etape"],
            layout: { "text-field": ["get", "label"], "text-font": ["Noto Sans Regular"], "text-size": 12, "text-offset": [0, 1.6],
                "text-anchor": "top", "text-allow-overlap": true },
            paint: { "text-color": "#142235", "text-halo-color": "#fff", "text-halo-width": 2 } });
        map.addLayer({ id: "ar-position", type: "circle", source: "ar-overlays",
            filter: ["==", ["get", "type"], "position"],
            paint: { "circle-radius": 7, "circle-color": "#0667d8", "circle-stroke-color": "#fff", "circle-stroke-width": 2 } });
        map.on("click", event => onSelection({ lat: event.lngLat.lat, lng: event.lngLat.lng }));
        let points = [];
        let currentRoute = null;
        let currentPosition = null;
        let currentMode = "plan";
        function raf() { return new Promise(resolve => requestAnimationFrame(() => resolve())); }
        return {
            moteur: "MapLibre GL JS " + VERSION_MAPLIBRE,
            map,
            setRoute(data, routePoints, fitted = false) {
                currentRoute = data;
                points = routePoints;
                map.getSource("ar-overlays").setData(donneesGeoJSON(currentRoute, points, currentPosition));
                if (fitted && data?.points?.length > 1) {
                    const coords = data.points.map(point => [point.lng, point.lat]);
                    const mobile = map.getContainer().clientWidth < 560;
                    map.fitBounds(coords.reduce((bounds, point) => bounds.extend(point),
                        new maplibregl.LngLatBounds(coords[0], coords[0])), {
                        padding: mobile ? { top: 56, bottom: 96, left: 56, right: 72 }
                            : { top: 48, bottom: 64, left: 56, right: 64 },
                        maxZoom: 17, duration: 0,
                    });
                }
            },
            setPoints(value, focus = null) {
                points = value;
                map.getSource("ar-overlays").setData(donneesGeoJSON(currentRoute, points, currentPosition));
                if (focus) map.easeTo({ center: [focus.lng, focus.lat], zoom: Math.max(15, map.getZoom()), duration: 250 });
            },
            setPosition(value) {
                currentPosition = value;
                map.getSource("ar-overlays").setData(donneesGeoJSON(currentRoute, points, currentPosition));
            },
            setView(point, zoom) { map.easeTo({ center: [point.lng, point.lat], zoom, duration: 250 }); },
            resize() { map.resize(); },
            setMode(mode) {
                currentMode = mode;
                const satellite = mode === "satellite" || mode === "hybride";
                const relief = mode === "relief";
                const definirVisibilite = (id, visible) => {
                    if (!map.getLayer(id)) return;
                    const valeur = visible ? "visible" : "none";
                    if ((map.getLayoutProperty(id, "visibility") ?? "visible") !== valeur) {
                        map.setLayoutProperty(id, "visibility", valeur);
                    }
                };
                definirVisibilite("ar-orthophoto-layer", satellite);
                definirVisibilite("ar-relief-layer", relief);
                for (const id of couchesBase) {
                    if (!map.getLayer(id)) continue;
                    const visible = id === "building-3d" ? mode === "3d" : true;
                    definirVisibilite(id, visible);
                }
                const avant = mode === "satellite" ? "ar-route-shadow" : premiereEtiquette;
                if (avant) {
                    const couches = map.getStyle().layers.map(layer => layer.id);
                    const indexRaster = couches.indexOf("ar-orthophoto-layer");
                    const indexCible = couches.indexOf(avant);
                    if (indexRaster !== indexCible - 1) map.moveLayer("ar-orthophoto-layer", avant);
                }
                const pitch = mode === "3d" ? 55 : 0;
                const bearing = mode === "3d" ? 25 : 0;
                if (map.getPitch() !== pitch || map.getBearing() !== bearing) {
                    map.easeTo({ pitch, bearing, duration: 250 });
                }
                const centre = map.getCenter();
                const sourceRequise = satellite && centre.lng >= LIMITES_IGN[0] && centre.lng <= LIMITES_IGN[2]
                    && centre.lat >= LIMITES_IGN[1] && centre.lat <= LIMITES_IGN[3] ? "ar-orthophoto" : null;
                return raf().then(() => attendreRenduStable(map, sourceRequise)).then(stable => {
                    if (!stable) journaliser("MAP", "warn", "Le fond continue de charger après le délai d’attente.");
                    return true;
                });
            },
            async state() {
                await raf();
                const largeur = map.getContainer().clientWidth;
                const hauteur = map.getContainer().clientHeight;
                const routeDansCadre = Boolean(currentRoute?.points?.length) && currentRoute.points.every(point => {
                    const pixel = map.project([point.lng, point.lat]);
                    return pixel.x >= 0 && pixel.x <= largeur && pixel.y >= 0 && pixel.y <= hauteur;
                });
                return { moteur: "MapLibre", zoom: map.getZoom(), vue: currentMode,
                    centre: { lat: map.getCenter().lat, lng: map.getCenter().lng },
                    orthophoto: map.getLayoutProperty("ar-orthophoto-layer", "visibility"),
                    fondVectorielVisible: couchesBase.some(id => map.getLayer(id)?.type !== "background"
                        && map.getLayoutProperty(id, "visibility") !== "none"),
                    relief: map.getLayoutProperty("ar-relief-layer", "visibility"),
                    routeVisible: map.getLayoutProperty("ar-route", "visibility") !== "none",
                    route: Boolean(currentRoute), routeDansCadre,
                    points: points.length, routePoints: currentRoute?.points?.length ?? 0,
                    labels: points.map(point => point.role === "depart" ? "Départ" : point.nom || "Arrivée"),
                    position: Boolean(currentPosition), precision: Number.isFinite(currentPosition?.accuracy),
                    pitch: map.getPitch() };
            },
            remove() { map.remove(); },
        };
    }).catch(erreur => {
        try { map.remove(); } catch {}
        throw erreur;
    });
}

function creerControleurLeaflet(element, centre, journaliser, onSelection) {
    if (!window.L || !document.querySelector("#leaflet-css")?.sheet) throw new Error("Leaflet indisponible.");
    const L = window.L;
    const map = L.map(element).setView(centre, 13);
    const fondPlan = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    const limitesIGN = L.latLngBounds([LIMITES_IGN[1], LIMITES_IGN[0]], [LIMITES_IGN[3], LIMITES_IGN[2]]);
    const fondSatellite = L.tileLayer(IGN_WMTS, { maxZoom: 19, maxNativeZoom: 19,
        bounds: limitesIGN,
        attribution: '© <a href="https://www.ign.fr/">IGN</a>' });
    const relief = L.tileLayer(IGN_RELIEF, { minZoom: 6, maxZoom: 19, maxNativeZoom: 14, opacity: 0.38,
        bounds: limitesIGN,
        attribution: '© <a href="https://www.ign.fr/">IGN</a>' });
    let couches = L.layerGroup().addTo(map);
    let currentRoute = null;
    let points = [];
    let currentPosition = null;
    for (const [layer, nom] of [[fondPlan, "OSM"], [fondSatellite, "Satellite IGN"], [relief, "Relief IGN"]]) {
        layer.on("tileerror", () => journaliser("MAP", "warn", `Une tuile du fond ${nom} est indisponible.`, 10000));
    }
    map.on("click", event => onSelection({ lat: event.latlng.lat, lng: event.latlng.lng }));
    const actualiser = fitted => {
        couches.clearLayers();
        if (currentRoute?.points?.length > 1) {
            const options = currentRoute.fictif ? { dashArray: "8 7" } : {};
            L.polyline(currentRoute.points, { color: "#152346", weight: 12, opacity: .88, lineCap: "round", lineJoin: "round", interactive: false }).addTo(couches);
            L.polyline(currentRoute.points, { color: "white", weight: 8, opacity: 1, lineCap: "round", lineJoin: "round", interactive: false }).addTo(couches);
            L.polyline(currentRoute.points, { color: currentRoute.fictif ? "#c2410c" : "#224de8", weight: 5,
                opacity: 1, lineCap: "round", lineJoin: "round", interactive: false, ...options }).addTo(couches);
            if (fitted) map.fitBounds(L.latLngBounds(currentRoute.points), { padding: [32, 32], maxZoom: 17 });
        }
        for (const point of points) {
            const contenu = document.createElement("span");
            contenu.textContent = String(point.role === "depart" ? "Départ"
                : point.role === "destination" ? "Arrivée" : point.nom ?? "");
            L.circleMarker(point, { radius: 8, color: "white", weight: 2,
                fillColor: point.role === "depart" ? "#07805d" : point.role === "destination" ? "#d43d38" : "#7742df",
                fillOpacity: 1, interactive: false }).bindTooltip(contenu).addTo(couches);
        }
        if (currentPosition) {
            L.circle(currentPosition, { radius: currentPosition.accuracy ?? 0, color: "#08795e", weight: 2,
                fillOpacity: .1, interactive: false }).addTo(couches);
            L.circleMarker(currentPosition, { radius: 7, color: "white", weight: 2, fillColor: "#0667d8",
                fillOpacity: 1, interactive: false }).addTo(couches);
        }
    };
    return {
        moteur: "Leaflet 1.9.4 (secours)", map,
        setRoute(data, values, fitted = false) { currentRoute = data; points = values; actualiser(fitted); },
        setPoints(value, focus = null) { points = value; actualiser(false); if (focus) map.setView(focus, Math.max(15, map.getZoom())); },
        setPosition(value) { currentPosition = value; actualiser(false); },
        setView(point, zoom) { map.setView(point, zoom); },
        resize() { map.invalidateSize({ pan: false }); },
        setMode(mode) {
            if (!["plan", "satellite", "relief"].includes(mode)) return Promise.resolve(false);
            if (!map.hasLayer(fondPlan)) map.addLayer(fondPlan);
            if (mode === "satellite") {
                if (!map.hasLayer(fondSatellite)) map.addLayer(fondSatellite);
            } else if (map.hasLayer(fondSatellite)) map.removeLayer(fondSatellite);
            if (mode === "relief") {
                if (!map.hasLayer(relief)) map.addLayer(relief);
            } else if (map.hasLayer(relief)) {
                map.removeLayer(relief);
            }
            map.invalidateSize();
            return Promise.resolve(true);
        },
        async state() {
            const taille = map.getSize();
            const routeDansCadre = Boolean(currentRoute?.points?.length) && currentRoute.points.every(point => {
                const pixel = map.latLngToContainerPoint([point.lat, point.lng]);
                return pixel.x >= 0 && pixel.x <= taille.x && pixel.y >= 0 && pixel.y <= taille.y;
            });
            return { moteur: "Leaflet", zoom: map.getZoom(), route: Boolean(currentRoute), routeDansCadre, points: points.length,
                centre: { lat: map.getCenter().lat, lng: map.getCenter().lng },
                routePoints: currentRoute?.points?.length ?? 0, position: Boolean(currentPosition),
                labels: points.map(point => point.role === "depart" ? "Départ" : point.nom || "Arrivée"),
                precision: Number.isFinite(currentPosition?.accuracy) };
        },
        remove() { map.remove(); },
    };
}

export async function creerCarte({ element, centre, journaliser, onSelection }) {
    const choix = new URLSearchParams(location.search).get("carte");
    const connexion = navigator.connection;
    const reseauEconome = connexion?.saveData === true || ["slow-2g", "2g"].includes(connexion?.effectiveType);
    const ecranTactile = matchMedia("(max-width: 730px)").matches
        || matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
    const prefereLeaflet = choix === "leaflet" || (choix !== "maplibre" && (ecranTactile || reseauEconome));
    if (!prefereLeaflet) {
        let controleur;
        try {
            await chargerCSS("maplibre-css", "https://unpkg.com/maplibre-gl@6.22.0/dist/maplibre-gl.css");
            const maplibregl = await import("https://unpkg.com/maplibre-gl@6.22.0/dist/maplibre-gl.mjs");
            controleur = await creerControleurMapLibre(element, centre, journaliser, onSelection, maplibregl);
            journaliser("MAP", "info", "Carte MapLibre et quatre fonds initialisés.");
            return controleur;
        } catch (erreur) {
            controleur?.remove?.();
            journaliser("MAP", "warn", "MapLibre indisponible; passage à Leaflet : " + String(erreur?.message || "erreur d’initialisation").slice(0, 100));
        }
    } else {
        journaliser("MAP", "info", choix === "leaflet" ? "Carte Leaflet sélectionnée explicitement." : "Carte Leaflet légère sélectionnée pour écran tactile ou connexion économe.");
    }
    await Promise.all([
        chargerCSS("leaflet-css", "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"),
        chargerScript("leaflet-js", "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"),
    ]);
    const secours = creerControleurLeaflet(element, centre, journaliser, onSelection);
    journaliser("MAP", "info", "Carte Leaflet de secours initialisée.");
    return secours;
}
