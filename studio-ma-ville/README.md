# Studio « Dans ma ville »

Fabrique des vidéos verticales en 3D à partir d'une histoire en JSON.

- `index.html`, `studio.js` : l'interface (idée, plans, habitants, voix, export)
- `moteur.js` : décors, personnages, caméras, sous-titres et bruitages
- `histoires/`, `voix/`, `videos/` : une histoire, sa voix, la vidéo finie

Rendu sans interface (60 images par seconde, environ 10 minutes pour 1 minute de vidéo) :

    node outils/rendu.js histoires/cinq-minutes.json videos/cinq-minutes.mp4
    node outils/rendu.js histoires/cinq-minutes.json --planche planche.jpg

La seconde commande sort une image par plan, pour vérifier avant le rendu.

## Voix gratuites (sans clé, sans abonnement, sans quota)

- **Dans le studio** : `voix-gratuite.js` prépare le texte et cale plans et sous-titres, `voix-ouvrier.js` calcule la voix sur l'appareil avec Supertonic 3 (licence OpenRAIL-M, copie dans `modele/LICENCE.txt`) et ONNX Runtime (MIT).
- **Pour les vidéos fabriquées ici** : `outils/voix.py`, Qwen3-TTS (Apache 2.0), voix inventées dans `outils/voix-libres/`.
- `modele/` (103 Mo) n'est pas dans le dépôt : télécharger `Supertone/supertonic-3` sur Hugging Face, alléger chaque fichier avec `outils/alleger.py entrée sortie 8`, puis lancer `outils/modele_voix.py`.
