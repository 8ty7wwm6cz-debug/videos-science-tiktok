"""Transforme une histoire écrite en lignes en JSON : python3 outils/ecrire.py histoires/x.txt
Une ligne par plan : texte | lieu, plan, temps | qui:geste:air@x,z*taille^hauteur ; ... | s=pop+boum e=secousse o=colis g=GROS TEXTE/rouge p=TEXTE DU PANNEAU
Première ligne : # Titre. Habitants en plus : !cle {"nom": ...}."""
import sys, json, re, os
V = json.load(open(os.path.join(os.path.dirname(__file__), 'valeurs.json')))
troupe, scenes, titre, err, coins = {}, [], '', [], {}
def ok(v, k, n):
    if v not in V[k]: err.append(f'ligne {n} : « {v} » inconnu dans {k}')
    return v
for n, l in enumerate(open(sys.argv[1], encoding='utf8'), 1):
    l = l.strip()
    if not l: continue
    if l[0] == '%': coins.update((a.rsplit('=', 1)[0].replace('_', ' '), float(a.rsplit('=', 1)[1])) for a in l[1:].split()); continue  # % rue=0.2 : toujours le même coin
    if l[0] == '#': titre = l[1:].strip(); continue
    if l[0] == '!': k, j = l[1:].split(' ', 1); troupe[k] = json.loads(j); continue
    c = [x.strip() for x in l.split('|')] + ['', '', '']
    lieu, plan, *temps = [x.strip() for x in c[1].split(',')]
    s = dict(texte=c[0], lieu=ok(lieu, 'lieux', n), plan=ok(plan, 'plans', n), acteurs=[])
    if temps: s['temps'] = ok(temps[0], 'temps', n)
    for a in filter(None, (x.strip() for x in c[2].split(';'))):
        m = re.fullmatch(r'([^:@*]+):([^:@*]+):([^:@*>+]+)(\+)?(?:>(\w+))?(?:@(-?[\d.]+)(?:,(-?[\d.]+))?)?(?:\*([\d.]+))?(?:\^(-?[\d.]+))?', a)
        if not m: err.append(f'ligne {n} : personnage « {a} » illisible'); continue
        q = dict(qui=m[1], fait=ok(m[2], 'gestes', n), air=ok(m[3], 'airs', n))
        if m[1] not in V['qui'] and m[1] not in troupe: err.append(f'ligne {n} : habitant « {m[1]} » inconnu')
        if m[4]: q['parle'] = True
        if m[5]: q['vers'] = m[5]
        for k, i in (('x', 6), ('z', 7), ('taille', 8), ('y', 9)):
            if m[i]: q[k] = float(m[i])
        s['acteurs'].append(q)
    for k, v in re.findall(r'\b([segop])=(.*?)(?=\s+[segop]=|$)', c[3]):
        if k in 'seo': nom = {'s': 'sons', 'e': 'effets', 'o': 'objets'}[k]; s[nom] = [x for x in v.strip().split('+')]; [ok(x.split('-')[0], nom, n) for x in s[nom]]
        elif k == 'p': s['panneau'] = v.strip()
        else: g, _, coul = v.strip().rpartition('/'); s['gros'], s['couleur'] = (g, coul) if g else (coul, 'jaune')
    scenes.append(s)
if err: sys.exit('\n'.join(err))
nb = sum(len(re.findall(r"[\w’']+", s['texte'])) for s in scenes)
out = sys.argv[1].replace('.txt', '.json'); h = dict(titre=titre, troupe=troupe, scenes=scenes)
if coins: h['coins'] = coins
if os.path.exists(out):  # mêmes phrases : la voix déjà calée est gardée, seule l'image change
    v = json.load(open(out))
    if [x['texte'] for x in v['scenes']] == [x['texte'] for x in scenes]: h.update({k: v[k] for k in ('voix', 'duree', 'debuts', 'mots') if k in v})
json.dump(h, open(out, 'w'), ensure_ascii=False, indent=1)
print(out, len(scenes), 'plans', nb, 'mots')
