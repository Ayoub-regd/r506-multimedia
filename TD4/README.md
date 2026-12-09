# TD4 - Réalité augmentée

Travail réalisé à partir du script Babylon.js fourni par Christophe Vestri pour R506 (2026-2027).

- [Script source du professeur](https://github.com/vestri/initiation-multimedia/blob/main/TD4/index.html)
- [Tester le TD4](https://ayoub-regd.github.io/r506-multimedia/TD4/)

## Évolutions

- Le flux de la caméra arrière et l'orientation absolue du téléphone sont conservés.
- Le cube nord est remplacé par le modèle `../TD2/robot.glb`.
- Un appui sur le robot affiche le renard ; un appui sur le renard fait revenir le robot. Les deux modèles conservent le même emplacement.
- Les trois autres cubes restent inchangés.

## Test sur téléphone

Autoriser la caméra et les capteurs de mouvement. Tourner vers le cap affiché proche de 0°, puis toucher successivement le robot et le renard.

## Crédits du renard

[Fox - Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Fox).

- Modèle : PixelMannen (2014), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
- Rigging et animation : tomkranis (2014), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Conversion glTF : AsoboStudio et scurest (2017), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Le fichier GLB est conservé sans modification. Sa taille et sa position sont ajustées dans la scène.
