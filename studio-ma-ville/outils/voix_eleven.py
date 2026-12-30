"""Voix ElevenLabs de la première vidéo : python outils/voix_eleven.py histoires/x.json audio.mp3
À lancer avec ~/atelier/travail/humain/py/bin/python (faster-whisper). Mêmes réglages de son que cinq-minutes ; cale chaque plan et chaque mot."""
import sys, json, os, re, subprocess, unicodedata, difflib, tempfile
import soundfile as sf
from faster_whisper import WhisperModel
f = os.path.abspath(sys.argv[1]); nom = os.path.basename(f)[:-5]; R = os.path.dirname(os.path.dirname(f)); mp3 = f'{R}/voix/{nom}.mp3'
VIT = os.environ.get('VITESSE', '1.12')
n = lambda t: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', t.lower().replace('œ', 'oe')).encode('ascii', 'ignore').decode())
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', sys.argv[2], '-af', f'silenceremove=start_periods=1:start_threshold=-42dB:stop_periods=-1:stop_duration=0.32:stop_threshold=-42dB:stop_silence=0.2,atempo={VIT},loudnorm=I=-15:TP=-1.5,apad=pad_dur=0.5', '-ar', '44100', '-ac', '1', '-b:a', '96k', mp3], check=True)
w = tempfile.mktemp('.wav'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-ar', '16000', '-ac', '1', w], check=True)
a, sr = sf.read(w, dtype='float32'); os.remove(w); duree = len(a) / sr
g, _ = WhisperModel('small', device='cpu', compute_type='int8').transcribe(a, language='fr', word_timestamps=True, condition_on_previous_text=False)
ent = [x for s in g for x in s.words if n(x.word)]
# Lettres entendues datées, puis rapprochées des lettres du texte
L = [(c, x.start + (x.end - x.start) * i / len(n(x.word))) for x in ent for i, c in enumerate(n(x.word))]
h = json.load(open(f)); mots = []
for i, s in enumerate(h['scenes']):
    for m in re.sub(r'\s+([!?:;.,])', r'\1', re.sub('[«»…]', ' ', s['texte'])).split():
        if n(m): mots.append((i, m))
txt = ''.join(n(m) for _, m in mots); t = [None] * len(txt)
sm = difflib.SequenceMatcher(None, txt, ''.join(c for c, _ in L), autojunk=False)
for i, j, k in sm.get_matching_blocks():
    for q in range(k): t[i + q] = L[j + q][1]
connus = [i for i, v in enumerate(t) if v is not None]
for i in range(len(t)):
    if t[i] is None:
        p = max((k for k in connus if k < i), default=None); s = min((k for k in connus if k > i), default=None)
        t[i] = t[s] if p is None else t[p] + .05 if s is None else t[p] + (t[s] - t[p]) * (i - p) / (s - p)
pos, out, debuts, dernier = 0, [], [None] * len(h['scenes']), 0
for i, m in mots:
    dernier = max(dernier, t[pos]); pos += len(n(m)); out.append([re.sub(r'[.,;:]+$', '', m), round(dernier, 2), 0])
    if debuts[i] is None: debuts[i] = round(max(0, dernier - .05), 2)
for i, m in enumerate(out): m[2] = round(min(out[i + 1][1] if i + 1 < len(out) else duree - .3, m[1] + 1.1), 2)
debuts[0] = 0
h.update(voix=f'voix/{nom}.mp3', duree=round(duree, 2), debuts=debuts, mots=out); json.dump(h, open(f, 'w'), ensure_ascii=False, indent=1)
print(nom, f'{duree:.1f} s, ressemblance {sm.ratio():.3f}, plan le plus court', round(min(y - x for x, y in zip(debuts, debuts[1:])), 2), 's')
print(' '.join(x.word.strip() for x in ent))
if duree > 62: print('TROP LONG : raccourcir le texte ou monter VITESSE')
