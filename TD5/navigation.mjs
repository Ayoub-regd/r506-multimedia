const RAYON_TERRE = 6371000;
const radians = angle => angle * Math.PI / 180;
const degres = angle => angle * 180 / Math.PI;

export const normaliser = angle => ((angle % 360) + 360) % 360;
export const angleRelatif = (direction, cap) => normaliser(direction - cap + 180) - 180;
export function pointValide(point) {
    return Number.isFinite(point?.lat) && Math.abs(point.lat) <= 90
        && Number.isFinite(point.lng) && Math.abs(point.lng) <= 180;
}

export function depuisGeoJSON(coordonnees) {
    if (!Array.isArray(coordonnees)) return null;
    const point = { lng: coordonnees[0], lat: coordonnees[1] };
    return pointValide(point) ? point : null;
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
        segments.push({ a, b, depart: longueur, metres });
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
    let meilleur = { metres: precedent, ecart: Infinity };
    // Fenêtre locale pour éviter un saut à une autre branche lors d'un croisement.
    for (const { a, b, depart, metres } of trajet.segments) {
        if (depart > precedent + 120) break;
        if (depart + metres < precedent - 35) continue;
        const cos = Math.cos(radians(a.lat));
        const dx = angleRelatif(b.lng, a.lng) * cos;
        const dy = b.lat - a.lat;
        const produit = angleRelatif(position.lng, a.lng) * cos * dx + (position.lat - a.lat) * dy;
        const fraction = Math.min(1, Math.max(0, produit / (dx * dx + dy * dy)));
        const candidat = depart + fraction * metres;
        const ecart = distance(position, interpoler(a, b, fraction));
        if (ecart < meilleur.ecart) meilleur = { metres: candidat, ecart };
    }
    return meilleur;
}

export function capAppareil(evenement, angleEcran = 0) {
    const { alpha, beta, gamma, absolute, webkitCompassHeading, webkitCompassAccuracy } = evenement;
    if (Number.isFinite(webkitCompassHeading) && webkitCompassHeading >= 0
        && !(webkitCompassAccuracy < 0 || webkitCompassAccuracy > 45)) {
        // Safari fournit un cap de boussole en degrés dans le repère du téléphone.
        return normaliser(webkitCompassHeading + angleEcran);
    }
    if (!(absolute || evenement.type === "deviceorientationabsolute") || !Number.isFinite(alpha)) return null;
    if (![beta, gamma].every(Number.isFinite)) return normaliser(-alpha + angleEcran);
    const a = radians(alpha);
    const b = radians(beta);
    const g = radians(gamma);
    // Projection horizontale de l'axe optique arrière après les rotations Z, X et Y.
    const est = -Math.cos(a) * Math.sin(g) - Math.sin(a) * Math.sin(b) * Math.cos(g);
    const nord = -Math.sin(a) * Math.sin(g) + Math.cos(a) * Math.sin(b) * Math.cos(g);
    if (Math.hypot(est, nord) < 0.35) {
        // Téléphone à plat, cap du haut de l'écran.
        return normaliser(-alpha + angleEcran);
    }
    return normaliser(degres(Math.atan2(est, nord)));
}
