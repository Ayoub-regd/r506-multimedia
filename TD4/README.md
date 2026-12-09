# TD4 - Réalité augmentée

Travail réalisé à partir du script Babylon.js fourni par Christophe Vestri pour R506 (2026-2027).

- [Énoncé officiel du TD4](https://github.com/vestri/initiation-multimedia/blob/main/TD4/Sensibilisation-multimedia-2026-2027-TD4.pdf)
- [Script source du professeur](https://github.com/vestri/initiation-multimedia/blob/main/TD4/index.html)
- [Tester le TD4](https://ayoub-regd.github.io/r506-multimedia/TD4/)

## Évolutions

- Le flux de la caméra arrière et l'orientation absolue du téléphone sont conservés.
- Récupération ponctuelle de la position GPS avec `getCurrentPosition()`, reprise du TD1 (exercice 1) : latitude, longitude et précision affichées en haut à gauche.
- Le cube nord est remplacé par le modèle `../TD2/robot.glb`.
- Un appui sur le robot affiche le renard ; un appui sur le renard fait revenir le robot. Les deux modèles conservent le même emplacement.
- Est : canard 3D (`duck.glb`).
- Sud : casque 3D (chargé depuis le dépôt Khronos, version fixée).
- Ouest : camion 3D (`truck.glb`).
- Les cubes restent visibles si le chargement du modèle correspondant échoue.
- Le renard est agrandi et tourné de 90° pour être présenté de profil.

## Test sur téléphone

Autoriser la caméra, les capteurs de mouvement et la localisation dans le navigateur. Activer également la localisation dans les paramètres du téléphone. Tourner vers le cap proche de 0°, puis toucher le robot et le renard. Tourner ensuite dans les autres directions pour retrouver le canard, le casque et le camion.

## Validation du 9 décembre 2026

- Les cinq modèles ont été observés sur smartphone ; l'interaction robot/renard a été validée lors des essais précédents.
- Le GPS a été ajouté dans le commit `fe1ac55`. Après activation de la localisation du téléphone, la latitude, la longitude et une précision de 26,4 m ont été affichées en même temps que la caméra, le cap et le casque.
- En cas de refus de localisation, un message s'affiche sans interrompre la scène 3D.
- Les coordonnées sont récupérées une fois à l'ouverture de la page. Les modèles restent positionnés selon des directions fixes : ils ne sont pas ancrés à des coordonnées GPS.
- Le code Babylon.js est conservé. D'après la précision orale du professeur rapportée en cours, les essais de Three.js ou LocAR.js et l'ancrage GPS constituent des pistes facultatives.

## Crédits du renard

[Fox - Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Fox).

- Modèle : PixelMannen (2014), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
- Rigging et animation : tomkranis (2014), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Conversion glTF : AsoboStudio et scurest (2017), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Le fichier GLB est conservé sans modification. Sa taille et sa position sont ajustées dans la scène.

## Crédits des autres modèles

- [Duck](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Duck) : Sony (2006), SCEA Shared Source License 1.0, texte dans [LICENSE-SCEA.txt](LICENSE-SCEA.txt). Le fichier GLB est inchangé.
- [DamagedHelmet](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/e124e8d8d7330a5372bc2b4d00d39a4a9d7997ea/Models/DamagedHelmet) : ctxwing (2018), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) ; version antérieure de theblueturtle_ (2016), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Usage pédagogique non commercial. Modèle chargé à distance sans modification.
- [CesiumMilkTruck](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CesiumMilkTruck) : Cesium (2017), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) ; logo Cesium (2015). Le fichier GLB est inchangé.

Les transformations appliquées aux modèles dans Babylon.js servent uniquement à adapter leur taille, leur orientation et leur position dans la scène.
