import { angleRelatif, rotationBabylon } from "./navigation.mjs";

const BABYLON_URL = "https://cdn.jsdelivr.net/npm/babylonjs@8.32.0/babylon.js";
let chargementBabylon;

function chargerBabylon() {
    if (!chargementBabylon) {
        chargementBabylon = new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = BABYLON_URL;
            const minuterie = setTimeout(echec, 12000);
            function echec() {
                clearTimeout(minuterie);
                script.remove();
                reject(new Error("Babylon.js indisponible"));
            }
            script.onload = () => {
                if (!window.BABYLON) return echec();
                clearTimeout(minuterie);
                resolve(window.BABYLON);
            };
            script.onerror = echec;
            document.head.append(script);
        }).catch(erreur => {
            chargementBabylon = null;
            throw erreur;
        });
    }
    return chargementBabylon;
}

export function preparerAR({ dialogue, video, canvas, journaliser, actualiser }) {
    let session = null;
    let angle = null;
    let derniereCamera = "";

    function gererVisibilite(courante) {
        if (session !== courante) return;
        if (document.hidden) {
            courante.enArrierePlan = true;
            courante.generationCamera = (courante.generationCamera ?? 0) + 1;
            courante.cameraPending = false;
            if (courante.boucleActive) {
                courante.moteur?.stopRenderLoop(courante.boucle);
                courante.boucleActive = false;
            }
            video.pause();
            if (courante.flux) {
                courante.flux.getTracks().forEach(piste => piste.stop());
                courante.flux = null;
                video.srcObject = null;
                courante.camera = "Caméra suspendue en arrière-plan.";
            }
            if (courante.moteur) courante.rendu = "Rendu suspendu en arrière-plan.";
            journaliser("AR", "info", "Rendu et caméra suspendus en arrière-plan.");
            actualiser();
            return;
        }
        courante.enArrierePlan = false;
        if (courante.moteur && !courante.contextePerdu && !courante.boucleActive) {
            courante.moteur.resize();
            courante.moteur.runRenderLoop(courante.boucle);
            courante.boucleActive = true;
            courante.rendu = "Flèche 3D active";
        }
        if (!courante.simulation && !courante.flux) {
            courante.reprendreCamera = false;
            if (courante.cameraPending) courante.reprendreCamera = true;
            else demarrerCamera(courante);
        }
        actualiser();
    }

    async function demarrerCamera(courante) {
        if (courante.cameraPending || courante.flux) return;
        const generation = courante.generationCamera = (courante.generationCamera ?? 0) + 1;
        try {
            if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
                courante.camera = "Caméra indisponible. Utilisez HTTPS et un navigateur compatible.";
                journaliser("CAMERA", "warn", "API caméra indisponible.");
                return;
            }
            journaliser("CAMERA", "info", "Demande d’accès à la caméra arrière.");
            courante.cameraPending = true;
            const flux = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: "environment" } }, audio: false,
            });
            if (session !== courante || generation !== courante.generationCamera) {
                flux.getTracks().forEach(piste => piste.stop());
                return;
            }
            courante.cameraPending = false;
            if (session !== courante || courante.enArrierePlan || document.hidden) {
                flux.getTracks().forEach(piste => piste.stop());
                courante.reprendreCamera = session === courante;
                return;
            }
            courante.flux = flux;
            video.srcObject = flux;
            await video.play();
            if (session !== courante || generation !== courante.generationCamera
                || courante.enArrierePlan || document.hidden) {
                flux.getTracks().forEach(piste => piste.stop());
                if (session === courante) {
                    if (courante.flux === flux) courante.flux = null;
                    if (video.srcObject === flux) video.srcObject = null;
                    courante.reprendreCamera = true;
                }
                return;
            }
            const orientation = flux.getVideoTracks()[0]?.getSettings().facingMode;
            courante.camera = orientation === "user" ? "Caméra avant active · arrière indisponible" : "Caméra active";
            journaliser("CAMERA", "info", "Caméra active.");
            for (const piste of flux.getVideoTracks()) {
                piste.addEventListener("ended", () => {
                    if (session !== courante || courante.flux !== flux || video.srcObject !== flux) return;
                    courante.flux = null;
                    video.pause();
                    video.srcObject = null;
                    courante.camera = "Flux caméra interrompu.";
                    journaliser("CAMERA", "warn", "Flux caméra interrompu.");
                    actualiser();
                });
            }
        } catch (erreur) {
            if (session !== courante || generation !== courante.generationCamera) return;
            courante.cameraPending = false;
            courante.flux?.getTracks().forEach(piste => piste.stop());
            video.srcObject = null;
            courante.camera = {
                NotAllowedError: "Accès à la caméra refusé.",
                NotFoundError: "Aucune caméra disponible.",
                NotReadableError: "Caméra occupée ou inaccessible.",
            }[erreur.name] ?? "Impossible d’afficher la caméra.";
            journaliser("CAMERA", "warn", courante.camera);
        } finally {
            if (session === courante && generation === courante.generationCamera) {
                const reprendre = courante.reprendreCamera && !document.hidden && !courante.enArrierePlan;
                courante.reprendreCamera = false;
                if (reprendre) demarrerCamera(courante);
                actualiser();
            }
        }
    }

    async function demarrerRendu(courante) {
        try {
            const B = await chargerBabylon();
            if (session !== courante) return;
            if (!B.Engine.isSupported()) throw new Error("WebGL indisponible");
            const moteur = new B.Engine(canvas, true, { alpha: true });
            courante.moteur = moteur;
            moteur.onContextLostObservable.add(() => {
                if (session !== courante) return;
                courante.contextePerdu = true;
                moteur.stopRenderLoop(courante.boucle);
                courante.boucleActive = false;
                courante.rendu = "Contexte WebGL perdu. Guidage 2D affiché.";
                courante.secours = true;
                journaliser("AR", "warn", "Contexte WebGL perdu.");
                actualiser();
            });
            moteur.onContextRestoredObservable.add(() => {
                if (session !== courante) return;
                courante.contextePerdu = false;
                courante.rendu = "Flèche 3D active";
                if (!document.hidden && !courante.enArrierePlan && !courante.boucleActive) {
                    moteur.runRenderLoop(courante.boucle);
                    courante.boucleActive = true;
                }
                courante.secours = false;
                journaliser("AR", "info", "Contexte WebGL restauré.");
                actualiser();
            });
            const scene = new B.Scene(moteur);
            courante.scene = scene;
            scene.clearColor = new B.Color4(0, 0, 0, 0);
            const camera = new B.FreeCamera("camera", new B.Vector3(0, 0, -8), scene);
            camera.setTarget(B.Vector3.Zero());
            camera.mode = B.Camera.ORTHOGRAPHIC_CAMERA;
            const redimensionner = () => {
                moteur.resize();
                const aspect = moteur.getRenderWidth() / Math.max(1, moteur.getRenderHeight());
                const hauteur = Math.max(4.5, 3 / aspect);
                camera.orthoTop = hauteur;
                camera.orthoBottom = -hauteur;
                camera.orthoLeft = -hauteur * aspect;
                camera.orthoRight = hauteur * aspect;
            };
            courante.redimensionner = redimensionner;
            window.addEventListener("resize", redimensionner);
            redimensionner();
            const lumiere = new B.HemisphericLight("lumiere", new B.Vector3(-0.5, 1, -1), scene);
            lumiere.intensity = 0.9;
            const materiau = new B.StandardMaterial("vert", scene);
            materiau.diffuseColor = B.Color3.FromHexString("#46F0B6");
            materiau.emissiveColor = B.Color3.FromHexString("#145139");
            const pivot = new B.TransformNode("rotation", scene);
            const fleche = new B.TransformNode("fleche", scene);
            fleche.parent = pivot;
            fleche.rotation.x = -0.3;
            const tige = B.MeshBuilder.CreateBox("tige", { width: .43, height: .95, depth: .28 }, scene);
            tige.parent = fleche;
            tige.position.y = -.4;
            tige.material = materiau;
            const pointe = B.MeshBuilder.CreateCylinder("pointe",
                { diameterTop: 0, diameterBottom: 1.16, height: .85, tessellation: 4 }, scene);
            pointe.parent = fleche;
            pointe.position.y = .49;
            pointe.rotation.y = Math.PI / 4;
            pointe.material = materiau;
            let precedent = null;
            courante.boucle = () => {
                pivot.setEnabled(angle !== null);
                if (angle !== null) {
                    const mesure = precedent === null ? angle : precedent + angleRelatif(angle, precedent) * .22;
                    precedent = angleRelatif(mesure, 0);
                    pivot.rotation.z = rotationBabylon(precedent);
                } else {
                    precedent = null;
                }
                scene.render();
            };
            if (!document.hidden && !courante.enArrierePlan) {
                moteur.runRenderLoop(courante.boucle);
                courante.boucleActive = true;
            }
            courante.rendu = document.hidden || courante.enArrierePlan
                ? "Rendu suspendu en arrière-plan." : "Flèche 3D active";
            journaliser("AR", "info", "Moteur 3D initialisé.");
        } catch {
            if (session !== courante) return;
            libererRendu(courante);
            courante.rendu = "3D indisponible. Guidage 2D affiché.";
            courante.secours = true;
            journaliser("AR", "warn", "Rendu 3D indisponible : Babylon.js ou WebGL.");
        }
        if (session === courante) actualiser();
    }

    function libererRendu(courante) {
        if (courante.redimensionner) window.removeEventListener("resize", courante.redimensionner);
        courante.moteur?.stopRenderLoop(courante.boucle);
        courante.boucleActive = false;
        courante.scene?.dispose();
        courante.scene = null;
        courante.moteur?.dispose();
        courante.moteur = null;
    }

    function fermer() {
        const courante = session;
        if (!courante) return;
        session = null;
        if (courante.gererVisibilite) {
            document.removeEventListener("visibilitychange", courante.gererVisibilite);
            courante.gererVisibilite = null;
        }
        courante.generationCamera = (courante.generationCamera ?? 0) + 1;
        courante.cameraPending = false;
        if (courante.camera !== "Autorisation caméra en attente…") derniereCamera = courante.camera;
        courante.flux?.getTracks().forEach(piste => piste.stop());
        video.pause();
        video.srcObject = null;
        libererRendu(courante);
        if (dialogue.open) dialogue.close();
        journaliser("AR", "info", "Vue fermée. Ressources libérées.");
        actualiser();
    }

    dialogue.addEventListener("cancel", event => {
        event.preventDefault();
        fermer();
    });
    dialogue.addEventListener("close", () => {
        if (!dialogue.open) fermer();
    });

    return {
        ouvrir(simulation) {
            if (session) return;
            session = {
                camera: simulation ? "Simulation sans caméra" : "Autorisation caméra en attente…",
                rendu: "Chargement 3D…",
                secours: false,
            };
            dialogue.showModal();
            journaliser("AR", "info", "Vue ouverte.");
            const courante = session;
            courante.simulation = simulation;
            courante.enArrierePlan = document.hidden;
            courante.gererVisibilite = () => gererVisibilite(courante);
            document.addEventListener("visibilitychange", courante.gererVisibilite);
            if (!simulation && !document.hidden) demarrerCamera(courante);
            demarrerRendu(courante);
            actualiser();
        },
        fermer,
        angle(valeur) { angle = valeur; },
        etat() { return session; },
        diagnosticCamera() {
            return session?.camera ?? (derniereCamera ? "Inactive · dernier état : " + derniereCamera : "Inactive");
        },
    };
}
