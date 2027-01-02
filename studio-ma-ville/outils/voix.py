"""Voix gratuite « Malice » (Qwen3-TTS, Apache 2.0), calculée sur la machine, sans clé ni quota : python outils/voix.py histoires/x.json
Autre voix : VOIX=pote. Débit : VITESSE=1.15. Lance outils/humain.py, puis écrit voix/x.mp3 et cale chaque plan et chaque mot dans l'histoire."""
import sys, json, os, re, subprocess, unicodedata, shutil
f = os.path.abspath(sys.argv[1]); nom = os.path.basename(f)[:-5]; R = os.path.dirname(os.path.dirname(f)); T = os.path.expanduser('~/atelier/travail'); VIT = float(os.environ.get('VITESSE', 1.12)); VOIX = os.environ.get('VOIX', 'malice')
h = json.load(open(f)); dire = lambda t: re.sub(r'\bMme\b', 'Madame', re.sub(r'\bMlle\b', 'Mademoiselle', t)); n = lambda t: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', dire(t).lower().replace('œ', 'oe')).encode('ascii', 'ignore').decode())
# Des groupes de phrases entières, pour une diction naturelle
blocs, b = [], []
for i, s in enumerate(h['scenes']):
    b.append(i); t = ' '.join(h['scenes'][k]['texte'] for k in b)
    if re.search(r'[.!?…][\s»]*$', s['texte']) and len(t.split()) >= 14: blocs.append(b); b = []
if b: blocs.append(b)
txt = lambda b: dire(re.sub(r'\s+', ' ', re.sub('[«»]', ' ', ' '.join(h['scenes'][k]['texte'] for k in b))).replace(' .', '.').strip())
fiche = f'{T}/ville-{nom}.json'; os.makedirs(T, exist_ok=True)
json.dump(dict(voix=VOIX, vitesse=VIT, scenes=[dict(id=f's{k}', texte=txt(b)) for k, b in enumerate(blocs)]), open(fiche, 'w'), ensure_ascii=False)
subprocess.run(['bash', os.path.expanduser('~/atelier/serveur/humain.sh')], check=True)  # installe le modèle la première fois
subprocess.run([f'{T}/humain/py/bin/python', R + '/outils/humain.py', fiche, T + '/medias', T + '/humain'], check=True, env={**os.environ, 'HF_HUB_DISABLE_XET': '1'})
vp = json.load(open(fiche))['voixPrete']; mots, debuts = [], [None] * len(h['scenes'])
for k, b in enumerate(blocs):
    S = vp['scenes'][f's{k}']; dits = [(n(m), S['a'] + q[0], S['a'] + q[1]) for p in S['phrases'] for m, q in zip([x for x in re.findall(r'\S+', p['texte']) if n(x)], p['mots'])]
    lettres = [(c, a + (z - a) * i / len(m)) for m, a, z in dits for i, c in enumerate(m)]; pos = 0
    for i in b:
        for m in re.sub(r'\s+([!?:;.,])', r'\1', re.sub('[«»…]', ' ', h['scenes'][i]['texte'])).split():
            if not n(m): continue
            t = lettres[min(pos, len(lettres) - 1)][1]; pos += len(n(m)); mots.append([re.sub(r'[.,;:]+$', '', m), round(t, 2), 0])
            if debuts[i] is None: debuts[i] = round(max(0, t - .05), 2)
    if pos != len(lettres): sys.exit(f'Texte décalé dans le bloc {k} : {pos} / {len(lettres)}')
wav = f"{T}/medias/{vp['id']}.wav"; duree = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav])) + .5
for i, m in enumerate(mots): m[2] = round(min(mots[i + 1][1] if i + 1 < len(mots) else duree - .3, m[1] + 1.1), 2)
debuts[0] = 0; os.makedirs(R + '/voix', exist_ok=True)
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', wav, '-af', 'loudnorm=I=-15:TP=-1.5:LRA=9,aresample=44100,apad=pad_dur=0.5', '-ac', '1', '-b:a', '128k', f'{R}/voix/{nom}.mp3'], check=True)
h.update(voix=f'voix/{nom}.mp3', duree=round(duree, 2), debuts=debuts, mots=mots); json.dump(h, open(f, 'w'), ensure_ascii=False, indent=1)
print(nom, f'{duree:.1f} s', len(blocs), 'blocs, plan le plus court', round(min(b - a for a, b in zip(debuts, debuts[1:])), 2), 's')
if duree > 59.5: subprocess.run([sys.executable, R + '/outils/accelerer.py', f, '59'], check=True)  # jamais plus d'une minute
