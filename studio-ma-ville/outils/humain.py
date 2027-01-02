# Voix très naturelles (Qwen3-TTS, Apache 2.0) : dit chaque scène avec la voix de référence, vérifie les mots, note l'instant de chacun.
# python humain.py <fiche.json> <dossier medias> <dossier modeles>. Écrit medias/<id>.wav et remplit voixPrete dans la fiche.
import sys, json, re, os, hashlib, difflib, unicodedata, time, subprocess, tempfile
import numpy as np, torch, soundfile as sf, librosa
from qwen_tts import Qwen3TTSModel
from faster_whisper import WhisperModel
from faster_whisper.tokenizer import Tokenizer
from faster_whisper.audio import pad_or_trim
fiche, medias, modeles = sys.argv[1:4]; ICI = os.path.dirname(os.path.abspath(__file__)); v = json.load(open(fiche)); T0 = time.time()
REF = {'malice': "Bon, écoute bien, parce que c'est complètement idiot. Chez moi, il y a un monsieur qui range ses chaussures dans le frigo. Pourquoi ? Pour avoir le pied frais ! Voilà. Et le pire, tu sais quoi ? Ça marche. Maintenant, tout l'immeuble fait pareil... et moi, je cherche encore mon fromage.",
       'pote': "Tu savais que ton cerveau ne s'arrête jamais ? Même quand tu dors, il bosse ! Il trie tes souvenirs, il range ta journée... et parfois, il invente des histoires complètement folles. Alors, comment il fait ? Attends, tu vas voir, c'est vraiment dingue.",
       **dict.fromkeys(("jeune", "clair"), "Dans ma ville, il y a un feu rouge qui n'est jamais passé au vert. Jamais. Le premier monsieur attend depuis onze ans. Il a fêté son mariage dans sa voiture. Et hier soir, le feu est passé au vert. Personne n'a bougé."),
       'narrateur': "Au centre de notre galaxie, il existe un endroit où le temps lui-même ralentit. Et pourtant... personne n'en est jamais revenu."}
dire = lambda *a: print(f'{time.time() - T0:.0f} s', *a, flush=True)
def lettres(t):  # « 8000 » entendu = « huit mille » écrit
    try: from num2words import num2words
    except ImportError: return t
    return re.sub(r'\d+', lambda m: nu(num2words(int(m[0]), lang='fr')), t)
def nu(m): return re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', m.lower().replace('œ', 'oe').replace('æ', 'ae')).encode('ascii', 'ignore').decode())
lettre = lambda s: re.search(r'[^\W_]', s)
def couper(t): return [x.strip() for x in re.findall(r'[^.!?…]+[.!?…]*[\s"»)]*', t) if lettre(x)] or [t]
def jetons(t):
    l = []
    for m in t.split():
        if l and not lettre(m): l[-1] += ' ' + m
        else: l.append(m)
    return l
torch.set_num_threads(os.cpu_count() or 4)
M = Qwen3TTSModel.from_pretrained(modeles + '/base', device_map='cpu', dtype=torch.float32, attn_implementation='sdpa')
# une demi-seconde de silence après la référence évite qu'elle déborde sur le début de la phrase
_y, _s = sf.read(f"{ICI}/voix-libres/{v['voix']}.wav", dtype='float32'); REFSON = (np.concatenate([librosa.effects.trim(_y, top_db=40)[0], np.zeros(_s // 2, 'float32')]), _s)
P = M.create_voice_clone_prompt(ref_audio=REFSON, ref_text=REF[v['voix']]); PSUR = None
W = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=os.cpu_count() or 4); dire('Modèles prêts')
TK = Tokenizer(W.hf_tokenizer, True, task='transcribe', language='fr')
def ecouter(y, sr, texte):
    """une seule passe (transcribe() peut tourner sans fin) : ce que Whisper entend, puis l'instant de chaque mot du texte prévu"""
    x = librosa.resample(y, orig_sr=sr, target_sr=16000)[:29 * 16000]; f = W.feature_extractor(x); n = f.shape[-1]; e = W.encode(pad_or_trim(f, 3000))
    g = W.model.generate(e, [[*TK.sot_sequence, TK.no_timestamps]], beam_size=5, max_length=440, no_repeat_ngram_size=5)[0]
    entendu = [q for m in TK.decode([t for t in g.sequences_ids[0] if t < TK.eot]).split() for q in [nu(m)] if q]
    al = W.find_alignment(TK, [TK.encode(' ' + ' '.join(texte.split()))], e, n)[0]
    h = 160; v = np.array([np.sqrt(np.mean(x[k:k + h] ** 2)) for k in range(0, len(x) - h, h)]); seuil = max(.004, v.max() * .06); M0 = []
    for w in al:  # retire le silence compté au début et à la fin du mot
        a, b = int(w['start'] * 100), int(w['end'] * 100); q = np.nonzero(v[a:b] > seuil)[0]
        if len(q): a, b = a + q[0], a + q[-1] + 1
        if nu(w['word']): M0.append((nu(w['word']), a / 100, b / 100))
    return entendu, M0
def caler(texte, W0, duree):
    """instant [début, fin] de chaque mot du texte, d'après les mots entendus ; les mots non reconnus sont répartis entre leurs voisins."""
    J = [jetons(p) for p in couper(texte)]; plat = [nu(m) for l in J for m in l]; A = [None] * len(plat)
    # comparaison lettre à lettre : insensible aux coupures (« l'eau » / « l' eau ») et tolérante aux fautes d'écoute
    ca = [(c, i) for i, m in enumerate(plat) for c in m]; cb = [(c, i) for i, (m, _, _) in enumerate(W0) for c in m]
    for a, b, n in difflib.SequenceMatcher(None, [c for c, _ in ca], [c for c, _ in cb], autojunk=False).get_matching_blocks():
        for k in range(n):
            i, j = ca[a + k][1], cb[b + k][1]; m, x, y = W0[j]; A[i] = [min(A[i][0], x), max(A[i][1], y)] if A[i] else [x, y]
    i = 0
    while i < len(A):
        if A[i]: i += 1; continue
        k = i
        while k < len(A) and not A[k]: k += 1
        x = A[i - 1][1] if i else (W0[0][1] if W0 else 0); y = A[k][0] if k < len(A) else (W0[-1][2] if W0 else duree); y = max(y, x + .05 * (k - i)); tot = sum(len(plat[q]) + 1 for q in range(i, k)); c = x
        for q in range(i, k): d = (y - x) * (len(plat[q]) + 1) / tot; A[q] = [c, c + d]; c += d
        i = k
    der = 0
    for a in A: a[0] = min(max(a[0], der), duree); a[1] = min(max(a[1], a[0] + .03), duree); der = a[0]
    R, o = [], 0
    for p, l in zip(couper(texte), J): m = [[round(q, 3) for q in a] for a in A[o:o + len(l)]]; o += len(l); R.append(dict(texte=p, debut=m[0][0], fin=m[-1][1], mots=m))
    return R
sr = 44100; blanc = np.zeros(sr // 10, 'float32'); son = [blanc]; pos = len(blanc); S = {}
A = [s for s in v['scenes'] if lettre(s['texte'])]
for n, s in enumerate(A):
    mieux = None
    for essai in range(4):
        if essai == 2 and not PSUR: PSUR = M.create_voice_clone_prompt(ref_audio=REFSON, x_vector_only_mode=True)  # secours : timbre seul
        tg = time.time(); torch.manual_seed(7 + 101 * essai); w, r = M.generate_voice_clone(text=s['texte'], language='French', voice_clone_prompt=PSUR if essai > 1 else P, non_streaming_mode=False, max_new_tokens=int(12.5 * (3 + len(s['texte']) / 9)))
        y = np.asarray(w[0], 'float32'); y, _ = librosa.effects.trim(y, top_db=38, frame_length=1024, hop_length=256); tv = time.time(); entendu, m = ecouter(y, r, s['texte'])
        note = difflib.SequenceMatcher(None, ''.join(nu(x) for x in s['texte'].split()), lettres(''.join(entendu)), autojunk=False).ratio(); chiffres = any(c.isdigit() for c in ''.join(entendu)); debit = len(s['texte'].split()) / (len(y) / r)
        if not 1.3 < debit < 4.6: note -= .2
        dire(f"  {s['id']} essai {essai + 1} : {len(y) / r:.1f} s de voix, calcul {tv - tg:.0f} s, écoute {time.time() - tv:.0f} s, fidélité {note:.2f}")
        if not mieux or note > mieux[0]: mieux = (note, y, r, m, entendu)
        if note > (.7 if chiffres else .9): break
    note, y, r, m, entendu = mieux; dire(f'Voix {n + 1} sur {len(A)} : fidélité {note:.2f}, essais {essai + 1}')
    if note < .7: raise SystemExit(f"ÉCHEC : la scène {s['id']} est mal prononcée : " + ' '.join(entendu))
    vit = float(v.get('vitesse') or 1); y = librosa.resample(y, orig_sr=r, target_sr=sr)
    if abs(vit - 1) > .01:
        with tempfile.TemporaryDirectory() as d: sf.write(d + '/a.wav', y, sr); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', d + '/a.wav', '-af', f'atempo={vit}', d + '/b.wav'], check=True); y = sf.read(d + '/b.wav', dtype='float32')[0]
        m = [(a, b / vit, c / vit) for a, b, c in m]
    f = np.abs(y) > .02; y = np.clip(y * (.13 / np.sqrt(np.mean(y[f] ** 2)) if f.any() else 1), -.95, .95).astype('float32'); k = sr // 100; y[:k] *= np.linspace(0, 1, k); y[-k:] *= np.linspace(1, 0, k)
    S[s['id']] = dict(texte=s['texte'], a=pos / sr, duree=len(y) / sr, phrases=caler(s['texte'], m, len(y) / sr)); son += [y, blanc]; pos += len(y) + len(blanc)
num = 'humain-' + hashlib.sha1(json.dumps(S).encode()).hexdigest()[:16]; os.makedirs(medias, exist_ok=True); sf.write(f'{medias}/{num}.wav', np.concatenate(son), sr, subtype='PCM_16')
v['voixPrete'] = dict(id=num, voix=v['voix'], vitesse=v['vitesse'], scenes=S); json.dump(v, open(fiche, 'w'), ensure_ascii=False); dire(f"VOIX PRÊTE {num} : {pos / sr:.1f} s")
