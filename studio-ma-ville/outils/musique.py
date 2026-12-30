"""Musique originale « Dans ma ville » : petite marche rigolote (basse pincée, accordéon, clarinette, claves). Aucune piste reprise.
Composer : python outils/musique.py composer sons/musique.wav
Poser sous la voix, sans refaire les images : python outils/musique.py poser videos/x.mp4 [volume en dB sous la voix, 14 par défaut]"""
import sys, os, subprocess, json, numpy as np
SR = 44100; BPM = 126; N = 60 / BPM
f = lambda m: 440 * 2 ** ((m - 69) / 12)

def composer(sortie):
    import soundfile as sf
    rng = np.random.default_rng(7); mes = 32; T = mes * 2 * N          # 32 mesures à 2 temps, puis reprise en boucle
    L = int(round(T * SR)); mix = np.zeros((L, 2))
    def pose(s, t, vol, pan=0.):
        i = (int(t * SR) + np.arange(len(s))) % L                        # la fin déborde sur le début : boucle sans coupure
        np.add.at(mix, i, np.stack([s * (1 - pan), s * (1 + pan)], 1) * vol)
    def pince(m, d=.45):
        t = np.arange(int(d * SR)) / SR
        return sum(np.sin(2 * np.pi * f(m) * k * t) * np.exp(-t * (7 + 5 * k)) / k ** 1.3 for k in range(1, 7)) * np.minimum(1, t / .003) * np.minimum(1, (d - t) / .02)
    def tenu(m, d, harm, vib=.004, att=.02):
        t = np.arange(int(d * SR)) / SR; ph = 2 * np.pi * f(m) * (t - vib / (2 * np.pi * 5.5) * np.cos(2 * np.pi * 5.5 * t) * np.minimum(1, t / .25))
        return sum(a * np.sin(k * ph) for k, a in harm) * np.minimum(1, t / att) * np.minimum(1, (d - t) / .05)
    clar = [(1, 1), (3, .42), (5, .18), (7, .07), (2, .05)]; acc = [(1, .7), (2, .5), (3, .35), (4, .25), (5, .12), (6, .08)]
    A = [(50, (62, 66, 69)), (45, (61, 64, 69)), (50, (62, 66, 69)), (47, (62, 66, 71)), (43, (62, 67, 71)), (45, (61, 64, 67)), (50, (62, 66, 69)), (45, (61, 64, 67))]
    B = [(47, (62, 66, 71)), (42, (61, 66, 69)), (43, (62, 67, 71)), (50, (62, 66, 69)), (40, (64, 67, 71)), (45, (61, 64, 67)), (50, (62, 66, 69)), (45, (61, 64, 67))]
    # mélodie : (note, durée en temps) ; 0 = silence
    mA = [(74, .5), (0, .5), (78, .5), (76, .5), (73, 1), (0, .5), (69, .5), (74, .5), (76, .5), (78, .5), (81, .5), (78, 1.5), (0, .5),
          (79, .5), (0, .5), (78, .5), (79, .5), (76, .5), (75, .5), (76, 1), (74, .5), (0, .5), (69, .5), (0, .5), (74, 1), (0, 1)]
    mA2 = mA[:-2] + [(73, .5), (74, .5), (0, 1)]
    mB = [(83, 1.5), (81, .5), (78, 1), (0, 1), (79, .5), (78, .5), (79, .5), (81, .5), (78, 1.5), (0, .5),
          (76, .5), (0, .5), (76, .5), (77, .5), (78, 1), (76, 1), (74, .5), (0, .5), (81, .5), (80, .5), (79, 1), (0, 1)]
    for p, (acs, mel) in enumerate([(A, mA), (A, mA2), (B, mB), (A, mA2)]):
        t0 = p * 16 * N
        for b, (bas, acc3) in enumerate(acs):
            t = t0 + b * 2 * N
            pose(pince(bas, .5), t, .5); pose(pince(bas - 5 if b % 2 == 0 else bas + 7, .4), t + N, .4)       # poum … poum
            for c in (.5, 1.5):
                for j, m in enumerate(acc3): pose(tenu(m, .13, acc, 0, .008), t + c * N, .07, (-.3, 0, .3)[j])     # … tchac
                e = np.arange(int(.05 * SR)) / SR; h = np.diff(rng.standard_normal(len(e) + 1)); pose(h * np.exp(-e * 90), t + c * N, .03, .2)
            if b % 4 == 3:
                e = np.arange(int(.06 * SR)) / SR
                for c, fr in ((1, 1150), (1.25, 1150), (1.5, 1500)): pose(np.sin(2 * np.pi * fr * e) * np.exp(-e * 70), t + c * N, .09, -.35)
        t = t0
        for m, d in mel:
            if m:
                pose(tenu(m, d * N * .92, clar), t, .17, -.08)
                if p == 3: pose(pince(m + 12, .5), t, .08, .3)            # clochette en plus à la dernière reprise
            t += d * N
        assert abs(t - t0 - 16 * N) < 1e-6, (p, (t - t0) / N)
    r = np.zeros_like(mix)                                             # petite pièce autour des instruments
    for ms, g in ((23, .22), (37, .17), (61, .12), (89, .08)): r += np.roll(mix[:, ::-1], int(ms * SR / 1000), 0) * g
    mix += r; os.makedirs(os.path.dirname(sortie) or '.', exist_ok=True)
    sf.write(sortie, mix / np.abs(mix).max() * .8, SR, subtype='PCM_16')

def volume(args):
    o = subprocess.run(['ffmpeg', '-hide_banner', '-nostats'] + args + ['-vn', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(o.split('Integrated loudness:')[1].split('I:')[1].split('LUFS')[0])

def poser(video, sous=14.):
    ici = os.path.dirname(os.path.abspath(__file__)); mus = ici + '/../sons/musique.wav'
    inf = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration:format_tags=comment', '-of', 'json', video]))['format']
    if 'musique' in inf.get('tags', {}).get('comment', ''): sys.exit('Cette vidéo a déjà la musique.')
    d = float(inf['duration']); g = volume(['-i', video]) - sous - volume(['-i', mus]); tmp = video[:-4] + '.tmp.mp4'
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', video, '-stream_loop', '-1', '-i', mus, '-filter_complex',
        f'[1:a]volume={g:.2f}dB,afade=t=in:d=0.3,afade=t=out:st={d-1:.2f}:d=1[m];[0:a][m]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.9:level=0[a]',
        '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', str(d), '-metadata', 'comment=musique', '-movflags', '+faststart', tmp])
    os.replace(tmp, video); print(f'{video} : musique posée ({g:.1f} dB)')

if __name__ == '__main__':
    composer(sys.argv[2]) if sys.argv[1] == 'composer' else poser(sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 14.)
