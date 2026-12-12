import assert from "node:assert/strict";
import test from "node:test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const urlModuleAR = pathToFileURL(resolve(import.meta.dirname, "../ar.js")).href;
let numeroImport = 0;

function preparerEnvironnement({ lectureVideoDifferee = false } = {}) {
    const precedents = new Map(["document", "window", "navigator"].map(nom => [
        nom, Object.getOwnPropertyDescriptor(globalThis, nom),
    ]));
    const document = new EventTarget();
    document.hidden = false;
    let script;
    document.createElement = () => ({ remove() {} });
    document.head = { append(element) { script = element; } };

    const pistes = [];
    const flux = [];
    let resoudrePremiereLecture;
    let lectures = 0;
    const video = {
        srcObject: null,
        pause() {},
        play() {
            lectures++;
            if (lectureVideoDifferee && lectures === 1) {
                return new Promise(resolveLecture => { resoudrePremiereLecture = resolveLecture; });
            }
            return Promise.resolve();
        },
    };
    const dialogue = new EventTarget();
    dialogue.open = false;
    dialogue.showModal = () => { dialogue.open = true; };
    dialogue.close = () => { dialogue.open = false; };
    const window = {
        isSecureContext: true,
        addEventListener() {},
        removeEventListener() {},
    };
    const navigator = {
        mediaDevices: {
            async getUserMedia() {
                const piste = {
                    stopped: false,
                    stop() { this.stopped = true; },
                    getSettings() { return { facingMode: "environment" }; },
                    addEventListener() {},
                };
                const courant = { getTracks: () => [piste], getVideoTracks: () => [piste] };
                pistes.push(piste);
                flux.push(courant);
                return courant;
            },
        },
    };
    Object.defineProperty(globalThis, "document", { configurable: true, value: document });
    Object.defineProperty(globalThis, "window", { configurable: true, value: window });
    Object.defineProperty(globalThis, "navigator", { configurable: true, value: navigator });

    return {
        dialogue,
        document,
        flux,
        pistes,
        video,
        failBabylon() { script?.onerror?.(); },
        setHidden(hidden) {
            document.hidden = hidden;
            document.dispatchEvent(new Event("visibilitychange"));
        },
        resoudrePremiereLecture() { resoudrePremiereLecture?.(); },
        restaurerGlobales() {
            for (const [nom, descripteur] of precedents) {
                if (descripteur) Object.defineProperty(globalThis, nom, descripteur);
                else delete globalThis[nom];
            }
        },
    };
}

const prochainTour = () => new Promise(resolveTour => setImmediate(resolveTour));
const importerAR = () => import(`${urlModuleAR}?regression-camera-${++numeroImport}`);

test("le fallback 2D conserve la suspension de la caméra en arrière-plan", async t => {
    const env = preparerEnvironnement();
    t.after(env.restaurerGlobales);
    const { preparerAR } = await importerAR();
    const ar = preparerAR({
        dialogue: env.dialogue,
        video: env.video,
        canvas: {},
        journaliser() {},
        actualiser() {},
    });
    try {
        ar.ouvrir(false);
        await prochainTour();
        assert.equal(env.flux.length, 1, "La caméra doit être active avant la panne 3D.");
        env.failBabylon();
        await prochainTour();
        assert.match(ar.etat().rendu, /3D indisponible/);

        env.setHidden(true);
        assert.equal(env.pistes[0].stopped, true, "Le flux caméra doit être arrêté malgré le fallback 2D.");
        assert.equal(env.video.srcObject, null, "La vidéo doit être détachée en arrière-plan.");
        assert.equal(ar.etat().enArrierePlan, true);
    } finally {
        ar.fermer();
        env.failBabylon();
    }
});

test("une lecture video.play tardive ne détache pas le flux caméra courant", async t => {
    const env = preparerEnvironnement({ lectureVideoDifferee: true });
    t.after(env.restaurerGlobales);
    const { preparerAR } = await importerAR();
    const ar = preparerAR({
        dialogue: env.dialogue,
        video: env.video,
        canvas: {},
        journaliser() {},
        actualiser() {},
    });
    try {
        ar.ouvrir(false);
        await prochainTour();
        assert.equal(env.flux.length, 1);
        assert.equal(env.video.srcObject, env.flux[0]);

        env.setHidden(true);
        env.setHidden(false);
        await prochainTour();
        assert.equal(env.flux.length, 2);
        assert.equal(env.video.srcObject, env.flux[1], "Le second flux doit être attaché avant la résolution tardive.");
        assert.equal(ar.etat().flux, env.flux[1]);

        env.resoudrePremiereLecture();
        await prochainTour();
        assert.equal(env.pistes[0].stopped, true, "Le flux obsolète doit être arrêté.");
        assert.equal(env.video.srcObject, env.flux[1], "La résolution ancienne ne doit pas détacher la vidéo courante.");
        assert.equal(ar.etat().flux, env.flux[1], "La session doit conserver son flux courant.");
        assert.equal(env.pistes[1].stopped, false, "Le flux courant doit rester actif jusqu’à la fermeture.");
    } finally {
        ar.fermer();
        env.failBabylon();
    }
    assert.equal(env.pistes[1].stopped, true, "La fermeture doit arrêter le flux courant.");
});
