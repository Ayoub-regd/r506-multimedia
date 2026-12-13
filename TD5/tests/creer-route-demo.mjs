import { writeFile } from "node:fs/promises";
import { analyserRoutePietonne } from "../navigation.mjs";

const lieux = [
    { requete: "UNPI 06 Nice, 21 Rue Alberti, 06000 Nice", attendu: "rue alberti", nom: "UNPI 06 Nice", index: "address" },
    { requete: "Jardin Albert 1er Nice", attendu: "jardin albert", nom: "Jardin Albert 1er", index: "address" },
    { requete: "Musée de la Photographie Charles Nègre, Nice", attendu: "musée de la photographie", nom: "Musée de la Photographie Charles Nègre", index: "poi" },
];
const normaliser = valeur => valeur.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr-FR");

async function lireJSON(url) {
    const response = await fetch(url, { signal: AbortSignal.timeout(30000), credentials: "omit" });
    if (!response.ok) throw new Error("Service public indisponible : HTTP " + response.status);
    return response.json();
}

const points = [];
const labels = [];
for (const [index, lieu] of lieux.entries()) {
    if (index) await new Promise(resolve => setTimeout(resolve, 1100));
    const url = new URL("https://data.geopf.fr/geocodage/search");
    url.search = new URLSearchParams({ q: lieu.requete, limit: "5", ...(lieu.index === "poi" ? { index: "poi" } : {}) });
    const data = await lireJSON(url);
    const candidats = Array.isArray(data?.features) ? data.features : [];
    const resultat = candidats.find(feature => {
        const props = feature?.properties ?? {};
        const noms = [props.label, props.toponym, props.name, props.name_en].filter(value => typeof value === "string").join(" ");
        const ville = Array.isArray(props.city) ? props.city.join(" ") : String(props.city ?? "");
        return normaliser(noms).includes(normaliser(lieu.attendu))
            && normaliser(ville + " " + noms).includes("nice")
            && feature?.geometry?.type === "Point";
    });
    console.log(`GEOCODING_${index + 1}_RESULTS=${Array.isArray(data?.features) ? data.features.length : 0} MATCH=${Boolean(resultat)}`);
    if (!resultat) throw new Error("Le géocodeur n’a pas confirmé le lieu public " + (index + 1) + ".");
    const [lng, lat] = resultat.geometry.coordinates;
    if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lng) || Math.abs(lng) > 180) {
        throw new Error("Coordonnées IGN invalides pour le lieu public " + (index + 1) + ".");
    }
    points.push({ lat, lng });
    labels.push(lieu.nom);
}

const coord = point => `${point.lng.toFixed(6)},${point.lat.toFixed(6)}`;
const routeUrl = new URL("https://routing.openstreetmap.de/routed-foot/route/v1/driving/"
    + points.map(coord).join(";"));
routeUrl.search = new URLSearchParams({ overview: "full", steps: "true", geometries: "geojson" });
const routeResponse = await lireJSON(routeUrl);
const route = analyserRoutePietonne(routeResponse, points);
const sortie = {
    source: "IGN Géoplateforme + FOSSGIS routed-foot; OSRM profile walking",
    date: new Date().toISOString().slice(0, 10),
    labels,
    jalons: points.map((point, index) => ({ ...point, nom: labels[index],
        role: index === 0 ? "depart" : index === points.length - 1 ? "destination" : "etape" })),
    points: route.points,
    distance: route.distance,
    duree: route.duree,
    instructions: route.instructions,
    attribution: "© OpenStreetMap contributors, données sous ODbL; géocodage IGN.",
};
await writeFile(new URL("../demo-route.mjs", import.meta.url),
    `export const ITINERAIRE_DEMO = Object.freeze(${JSON.stringify(sortie)});\n`, "utf8");
console.log(`ROUTING=HTTP_200 WALKING_STEPS=${route.instructions.length} WAYPOINTS=${points.length}`);
console.log(`DEMO_ROUTE=WRITTEN POINTS=${route.points.length} DISTANCE_M=${Math.round(route.distance)} DURATION_S=${Math.round(route.duree)}`);
