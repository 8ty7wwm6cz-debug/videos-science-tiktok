# Étape 3 : range les mesures dans lumiere/ (5 octets par point, racine carrée pour garder les ombres fines)
# python cuisson-range.py dossier nom…
import sys, json, os, numpy as np
D = sys.argv[1]; S = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lumiere'); os.makedirs(S, exist_ok=True); tout, j, pos = [], {}, 0
for nom in sys.argv[2:]:
    ms = json.load(open(f'{D}/{nom}.json')); v = np.load(f'{D}/{nom}.cuit.npy'); b = np.fromfile(f'{D}/{nom}.bin', dtype=np.uint8); o = 0; d = 0; j[nom] = {'debut': pos, 'n': [m['n'] for m in ms]}
    for m in ms:
        n, t = m['n'], m['t']; P = b[o:o + n * 12].view(np.float32).reshape(-1, 3); o += n * 24; I = b[o:o + t * 4].view(np.uint32).reshape(-1, 3); o += t * 4; x = np.nan_to_num(v[d:d + n].astype(np.float64)); d += n
        # Lissage léger entre voisins, et points enfermés dans un volume remplacés par leurs voisins
        for tour in range(3):
            w = np.where(x[:, 3] + x[:, 4] < .012, .02, 1.); s = x * w[:, None] * 2; q = w * 2
            for a, c in ((0, 1), (1, 2), (2, 0), (1, 0), (2, 1), (0, 2)): np.add.at(s, I[:, a], x[I[:, c]] * w[I[:, c], None] * .5); np.add.at(q, I[:, a], w[I[:, c]] * .5)
            x = s / q[:, None]
        y = (np.sqrt(np.clip(x, 0, 1)) * 255 + .5).astype(np.uint8); tout += [y[:, :4].tobytes(), y[:, 4].tobytes()]; pos += n * 5
# Un seul fichier JSON (données compressées, en texte) : les visiteurs d'une page publique ne reçoivent pas les .bin
import gzip, base64
j = {'lieux': j, 'donnees': base64.b64encode(gzip.compress(b''.join(tout), 9, mtime=0)).decode()}
json.dump(j, open(S + '/lumiere.json', 'w'), separators=(',', ':')); print(pos / 1e6, 'Mo ->', round(len(j['donnees']) / 1e6, 2), 'Mo')
