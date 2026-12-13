const RAYON_TERRE = 6371000;
const radians = angle => angle * Math.PI / 180;
const degres = angle => angle * 180 / Math.PI;

export const normaliser = angle => ((angle % 360) + 360) % 360;
export const angleRelatif = (direction, cap) => normaliser(normaliser(direction) - normaliser(cap) + 180) - 180;
export const rotationBabylon = angle => Number.isFinite(angle) ? -radians(angle) : null;
export function pointValide(point) {
    return Number.isFinite(point?.lat) && Math.abs(point.lat) <= 90
        && Number.isFinite(point.lng) && Math.abs(point.lng) <= 180;
}

export function depuisGeoJSON(coordonnees) {
    if (!Array.isArray(coordonnees)) return null;
    const point = { lng: coordonnees[0], lat: coordonnees[1] };
    return pointValide(point) ? point : null;
}

export function analyserRoutePietonne(data, pointsDemandes) {
    if (!Array.isArray(pointsDemandes) || pointsDemandes.length < 2
        || pointsDemandes.some(point => !pointValide(point))) throw new Error("Points de trajet invalides.");
    if (data?.code === "NoRoute" || data?.code === "NoSegment") throw new Error("Aucun itinéraire piéton trouvé.");
    const route = data?.code === "Ok" ? data.routes?.[0] : null;
    const coordonnees = route?.geometry?.type === "LineString" ? route.geometry.coordinates : null;
    const points = Array.isArray(coordonnees) ? coordonnees.map(depuisGeoJSON) : [];
    if (points.length < 2 || points.some(point => !point)
        || !Number.isFinite(route.distance) || route.distance <= 0
        || !Number.isFinite(route.duration) || route.duration < 0) {
        throw new Error("Format d’itinéraire inattendu.");
    }

    if (Array.isArray(data.waypoints)) {
        if (data.waypoints.length !== pointsDemandes.length) throw new Error("Les points intermédiaires reçus ne correspondent pas à la demande.");
        const accroches = [];
        for (let i = 0; i < data.waypoints.length; i++) {
            const lieu = depuisGeoJSON(data.waypoints[i]?.location);
            const ecart = Number(data.waypoints[i]?.distance);
            if (!lieu || !Number.isFinite(ecart) || ecart < 0) throw new Error("Accrochage OSRM invalide.");
            if (ecart > 1000) throw new Error("Un point demandé se trouve à plus d’un kilomètre du réseau piéton. Ajustez le point.");
            const ecartCalcule = distance(pointsDemandes[i], lieu);
            if (Math.abs(ecartCalcule - ecart) > Math.max(100, ecart * 0.1)) {
                throw new Error("Ordre latitude/longitude ou distance d’accrochage incohérent.");
            }
            accroches.push(lieu);
        }
        if (distance(points[0], accroches[0]) > 50 || distance(points.at(-1), accroches.at(-1)) > 50) {
            throw new Error("Les extrémités de la géométrie OSRM ne correspondent pas aux points demandés.");
        }
    }

    if (!Array.isArray(route.legs) || route.legs.length !== pointsDemandes.length - 1) {
        throw new Error("Détails OSRM incomplets pour les points intermédiaires demandés.");
    }
    const instructions = [];
    for (const leg of route.legs) {
        if (!Number.isFinite(leg?.distance) || leg.distance < 0
            || !Number.isFinite(leg?.duration) || leg.duration < 0 || !Array.isArray(leg.steps) || !leg.steps.length) {
            throw new Error("Détails d’étape OSRM invalides.");
        }
        for (const step of leg.steps) {
            if (step?.mode !== "walking") throw new Error("Le serveur ne confirme pas que chaque étape est à pied.");
            if (!Number.isFinite(step?.distance) || step.distance < 0
                || !Number.isFinite(step?.duration) || step.duration < 0) throw new Error("Étape OSRM invalide.");
            const maneuver = step.maneuver;
            instructions.push({
                nom: typeof step.name === "string" && step.name.trim() ? step.name.trim() : "Voie sans nom",
                distance: step.distance,
                duree: step.duration,
                type: typeof maneuver?.type === "string" ? maneuver.type : "continue",
                direction: typeof maneuver?.modifier === "string" ? maneuver.modifier : "",
                mode: step.mode,
            });
        }
    }
    return { points, distance: route.distance, duree: route.duration, instructions };
}

export function distance(a, b) {
    const dLat = radians(b.lat - a.lat);
    const dLng = radians(angleRelatif(b.lng, a.lng));
    const h = Math.sin(dLat / 2) ** 2
        + Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * RAYON_TERRE * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}

export function direction(a, b) {
    if (distance(a, b) < 0.1) return null;
    const latA = radians(a.lat);
    const latB = radians(b.lat);
    const delta = radians(angleRelatif(b.lng, a.lng));
    return normaliser(degres(Math.atan2(
        Math.sin(delta) * Math.cos(latB),
        Math.cos(latA) * Math.sin(latB) - Math.sin(latA) * Math.cos(latB) * Math.cos(delta),
    )));
}

export function decrireTrajet(points) {
    let longueur = 0;
    const segments = [];
    for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        const metres = distance(a, b);
        if (metres < 0.01) continue;
        segments.push({ a, b, depart: longueur, metres, index: i - 1 });
        longueur += metres;
    }
    return { points, segments, longueur };
}

function interpoler(a, b, fraction) {
    const lng = a.lng + fraction * angleRelatif(b.lng, a.lng);
    return { lat: a.lat + fraction * (b.lat - a.lat), lng: angleRelatif(lng, 0) };
}

export function pointSurTrajet(trajet, metres) {
    const segment = trajet.segments.find(s => metres <= s.depart + s.metres);
    return segment
        ? interpoler(segment.a, segment.b, Math.max(0, (metres - segment.depart) / segment.metres))
        : trajet.points.at(-1);
}

export function progression(position, trajet, precedent = 0) {
    let local = null;
    let global = null;
    const score = candidat => candidat.ecart + Math.min(12, Math.abs(candidat.metres - precedent) * 0.03);
    const bas = Math.max(0, precedent - 120);
    const haut = precedent + 120;
    const projeter = ({ a, b, depart, metres, index }) => {
        const cos = Math.cos(radians(a.lat));
        const dx = angleRelatif(b.lng, a.lng) * cos;
        const dy = b.lat - a.lat;
        const produit = angleRelatif(position.lng, a.lng) * cos * dx + (position.lat - a.lat) * dy;
        const fraction = Math.min(1, Math.max(0, produit / (dx * dx + dy * dy)));
        return {
            metres: depart + fraction * metres,
            ecart: distance(position, interpoler(a, b, fraction)),
            index,
        };
    };
    // Fenêtre locale peu coûteuse; le score favorise la branche suivie dans un croisement.
    for (const segment of trajet.segments) {
        if (segment.depart + segment.metres < bas) continue;
        if (segment.depart > haut) break;
        const candidat = projeter(segment);
        if (candidat.metres < bas || candidat.metres > haut) continue;
        if (!local || score(candidat) < score(local)) local = candidat;
    }
    if (local && local.ecart <= 45) return local;

    // Si la position n'est proche d'aucune branche locale, cherche la branche la plus proche.
    for (const segment of trajet.segments) {
        const candidat = projeter(segment);
        if (!global || score(candidat) < score(global)) global = candidat;
    }
    return global ?? { metres: precedent, ecart: Infinity, index: null };
}

export const DELAI_CONFIRMATION_GPS_MAX_MS = 15_000;

export function mettreAJourProgression(precedent, estimation, precision = 10, enAttente = null, horodatage = Date.now()) {
    if (!Number.isFinite(precedent) || !Number.isFinite(estimation?.metres) || estimation.metres < 0
        || !Number.isFinite(estimation?.ecart) || estimation.ecart < 0
        || !Number.isFinite(horodatage) || horodatage < 0) {
        return { metres: precedent, enAttente: null, action: "mesure-invalide", confirmationExpiree: false };
    }
    const attenteValide = enAttente
        && Number.isFinite(enAttente.metres)
        && Number.isFinite(enAttente.horodatage)
        && horodatage >= enAttente.horodatage
        && horodatage - enAttente.horodatage <= DELAI_CONFIRMATION_GPS_MAX_MS;
    const confirmationExpiree = Boolean(enAttente && !attenteValide);
    const attente = attenteValide ? enAttente : null;
    const precisionValide = Number.isFinite(precision) && precision >= 0 ? precision : 10;
    const ecartMax = Math.max(25, precisionValide + 10);
    if (estimation.ecart > ecartMax) {
        return { metres: precedent, enAttente: null, action: "hors-trajet", confirmationExpiree };
    }

    const delta = estimation.metres - precedent;
    const seuilRetour = Math.max(8, Math.min(20, precisionValide * 0.75));
    const retour = delta < -seuilRetour;
    const grandSaut = Math.abs(delta) >= 80;
    if (!retour && !grandSaut) {
        return {
            metres: delta < 0 ? precedent : estimation.metres,
            enAttente: null,
            action: delta < 0 ? "fluctuation-gps" : "progression",
            confirmationExpiree,
        };
    }

    const tolerance = Math.max(15, Math.min(30, precisionValide * 1.5));
    if (attente && attente.horodatage === horodatage) {
        return { metres: precedent, enAttente: attente, action: "confirmation-requise", confirmationExpiree };
    }
    if (attente && Math.abs(attente.metres - estimation.metres) <= tolerance) {
        return {
            metres: estimation.metres,
            enAttente: null,
            action: retour ? "retour-confirme" : "saut-confirme",
            confirmationExpiree,
        };
    }
    return {
        metres: precedent,
        enAttente: { metres: estimation.metres, horodatage },
        action: "confirmation-requise",
        confirmationExpiree,
    };
}

export function distanceFinTrajet(trajet, destination) {
    const fin = trajet?.points?.at(-1);
    return pointValide(fin) && pointValide(destination) ? distance(fin, destination) : null;
}

export function capAppareil(evenement, angleEcran = 0) {
    const { alpha, beta, gamma, absolute, webkitCompassHeading, webkitCompassAccuracy } = evenement;
    const ecran = Number.isFinite(angleEcran) ? angleEcran : 0;
    if (Number.isFinite(webkitCompassHeading) && webkitCompassHeading >= 0
        && !(webkitCompassAccuracy < 0 || webkitCompassAccuracy > 45)) {
        // Safari fournit un cap du haut du téléphone; la rotation écran le convertit au repère affiché.
        return normaliser(webkitCompassHeading + ecran);
    }
    if (!(absolute || evenement.type === "deviceorientationabsolute")
        || ![alpha, beta, gamma].every(Number.isFinite)
        || alpha < 0 || alpha >= 360 || beta < -180 || beta >= 180 || gamma < -90 || gamma > 90) return null;
    const a = radians(alpha);
    const b = radians(beta);
    const g = radians(gamma);
    // Projection horizontale de l'axe optique arrière après les rotations Z, X et Y.
    const est = -Math.cos(a) * Math.sin(g) - Math.sin(a) * Math.sin(b) * Math.cos(g);
    const nord = -Math.sin(a) * Math.sin(g) + Math.cos(a) * Math.sin(b) * Math.cos(g);
    if (Math.hypot(est, nord) < 0.35) return null;
    return normaliser(degres(Math.atan2(est, nord)));
}
