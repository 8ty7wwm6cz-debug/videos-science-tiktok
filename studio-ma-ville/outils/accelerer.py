"""Raccourcit une voix déjà calée sans la recalculer : python3 outils/accelerer.py histoires/x.json 59 (secondes voulues)"""
import sys, json, os, subprocess
f = os.path.abspath(sys.argv[1]); R = os.path.dirname(os.path.dirname(f)); h = json.load(open(f)); k = h['duree'] / float(sys.argv[2])
if k <= 1.001: sys.exit(0)
if k > 1.1: sys.exit(f'Trop long ({h["duree"]} s) : raccourcir le texte')
m = f'{R}/{h["voix"]}'
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', m, '-af', f'atempo={k:.5f}', '-b:a', '128k', m + '.tmp.mp3'], check=True); os.replace(m + '.tmp.mp3', m)
h.update(duree=round(h['duree'] / k, 2), debuts=[round(x / k, 2) for x in h['debuts']], mots=[[a, round(b / k, 2), round(c / k, 2)] for a, b, c in h['mots']])
json.dump(h, open(f, 'w'), ensure_ascii=False, indent=1); print('Accéléré', round(k, 3), '→', h['duree'], 's')
