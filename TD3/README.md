# TD3 - Géolocalisation et 3D

TD de R506 - Sensibilisation à la programmation multimédia, Christophe Vestri, 2026-2027.

[Voir le TD3 sur GitHub Pages](https://ayoub-regd.github.io/r506-multimedia/TD3/)

## Fonctionnalités

- Scène Three.js avec caméra, lumière et renderer.
- Sphère de rayon 1 et texture de la Terre (`terre.jpg`).
- Conversion latitude/longitude en coordonnées cartésiennes Three.js.
- Marqueur rouge affiché après l'obtention de la position GPS du navigateur.
- Recherche des pays européens via REST Countries v5.
- Drapeaux appliqués à des sprites 3D placés aux coordonnées des pays. Les images sont demandées à l'API lorsqu'elle fonctionne ; si elles ne chargent pas, les SVG locaux prennent le relais.
- Affichage de secours à partir de `pays.json` (coordonnées réellement obtenues auprès de REST Countries) si la requête du navigateur est refusée.

## Exécution

Ouvrir `TD3/index.html` avec un serveur local, par exemple Live Server (`http://127.0.0.1:5500/TD3/`), ou avec GitHub Pages.

Pour voir le marqueur rouge, autoriser la géolocalisation du navigateur. Sur ordinateur, les coordonnées obtenues peuvent être approximatives. Le globe reste orienté vers l'Europe, et un point situé de l'autre côté peut ne pas être visible.

L'API REST Countries est appelée directement depuis `main.js` avec une clé dédiée à cet exercice. La clé y est publique, conformément à la tolérance pédagogique indiquée par l'enseignant. Ne pas réutiliser cette clé sur un autre projet.

Si l'API renvoie une erreur (par exemple HTTP 403 ou une erreur CORS), le programme affiche une copie locale `pays.json` de dix pays, obtenue depuis REST Countries le 4 décembre 2026, ainsi que des drapeaux SVG enregistrés dans le dépôt. Un texte en haut à gauche indique si les données proviennent de l'API ou du secours.

Pour autoriser l'appel API depuis le navigateur, configurer au besoin les domaines `127.0.0.1`, `localhost` et `ayoub-regd.github.io` dans les paramètres de la clé REST Countries.

## Sources

- [Sujet officiel du TD3](https://github.com/vestri/initiation-multimedia/blob/main/TD3/Sensibilisation-multimedia-2026-2027-TD3.pdf)
- [Documentation REST Countries v5](https://restcountries.com/docs/countries)
- [CDN de drapeaux REST Countries](https://restcountries.com/flags)
- [SVG de secours Flag Icons (licence MIT)](https://github.com/lipis/flag-icons) : voir [drapeaux/LICENSE.txt](drapeaux/LICENSE.txt).
- [Coordonnées des pays dans REST Countries](https://restcountries.com/docs/countries) : fichier local [`pays.json`](pays.json) extrait le 4 décembre 2026.
