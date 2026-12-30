# Studio « Dans ma ville »

Fabrique des vidéos verticales en 3D à partir d'une histoire en JSON.

- `index.html`, `studio.js` : l'interface (idée, plans, habitants, voix, export)
- `moteur.js` : décors, personnages, caméras, sous-titres et bruitages
- `histoires/`, `voix/`, `videos/` : une histoire, sa voix, la vidéo finie

Rendu sans interface (60 images par seconde, environ 10 minutes pour 1 minute de vidéo) :

    node outils/rendu.js histoires/cinq-minutes.json videos/cinq-minutes.mp4
    node outils/rendu.js histoires/cinq-minutes.json --planche planche.jpg

La seconde commande sort une image par plan, pour vérifier avant le rendu.
