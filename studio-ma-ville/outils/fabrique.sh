#!/bin/bash
# bash outils/fabrique.sh nom1 nom2 ... : histoires/nom.txt -> voix, calage, vidéo dans videos/
cd "$(dirname "$0")/.." || exit 1
for i in "$@"; do python3 outils/ecrire.py histoires/$i.txt && python3 outils/voix.py histoires/$i.json && node outils/rendu.js histoires/$i.json videos/$i.mp4 | tail -1 && echo "PRÊTE $i" || echo "ÉCHEC $i"; done
