// Fabrique une vidéo sans ouvrir de navigateur : node outils/rendu.js histoires/x.json sortie.mp4
// Option --planche image.jpg : une image par plan, pour vérifier avant de lancer le rendu.
const { chromium } = require('playwright'), { spawn } = require('child_process'), http = require('http'), fs = require('fs'), path = require('path');
const racine = path.resolve(__dirname, '..'), [, , fichier, sortie, ...opt] = process.argv, IPS = 60, N = +(process.env.OUVRIERS || require('os').cpus().length);
const type = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { const f = path.join(racine, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const base = `http://localhost:${srv.address().port}`;
  const h = JSON.parse(fs.readFileSync(fichier)), navs = [], lance = async () => { const n = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); navs.push(n); return n; }; // un navigateur par ouvrier : chacun a son processus graphique
  const ouvre = async () => { const p = await (await lance()).newPage(); p.on('pageerror', (e) => console.error('ERREUR', e.message)); p.on('console', (m) => m.type() === 'error' && console.error(m.text()));
    await p.goto(base + '/outils/rendu.html'); return p; };
  const prepare = (p) => p.evaluate(async (h) => { await document.fonts.load('800 60px Poppins', 'éÀ'); await MaVille.pret; window.c = document.createElement('canvas'); window.m = new MaVille.Moteur(c); m.charge(h); window.img = async (t, q = .92) => { m.dessine(t); const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', q)); const f = new FileReader(); return new Promise((r) => { f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(b); }); }; return { duree: m.duree, debuts: m.debuts }; }, h);
  const attend = (p) => new Promise((r, j) => p.on('close', (c) => c ? j(new Error('ffmpeg ' + c)) : r()));
  if (sortie === '--planche') {
    const pages = await Promise.all(Array.from({ length: N }, ouvre)), info = (await Promise.all(pages.map(prepare)))[0], ts = info.debuts.map((a, i) => a + ((info.debuts[i + 1] ?? info.duree) - a) * .55), im = [];
    await Promise.all(pages.map(async (p, k) => { for (let i = k; i < ts.length; i += N) im[i] = await p.evaluate((t) => img(t, .8), ts[i]); }));
    const col = 9, f = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '1', '-i', '-', '-vf', `scale=216:-1,tile=${col}x${Math.ceil(ts.length / col)}`, '-frames:v', '1', opt[0]]); im.forEach((b) => f.stdin.write(Buffer.from(b, 'base64'))); f.stdin.end(); await attend(f);
  } else if (sortie === '--image') { // une image en grand : --image sortie.jpg numéroDuPlan, ou t57.2 pour une seconde précise
    const p = await ouvre(), { debuts } = await prepare(p), d0 = Date.now(); for (const n of opt[1].split(',')) { fs.writeFileSync(opt[0].replace('.', `-${n}.`), Buffer.from(await p.evaluate((t) => img(t), n[0] === 't' ? +n.slice(1) : debuts[+n] + .5), 'base64')); console.log(n, Date.now() - d0, 'ms'); }
  } else {
    const t0 = Date.now(), pages = await Promise.all(Array.from({ length: N }, ouvre)), { duree } = (await Promise.all(pages.map(prepare)))[0], total = Math.floor(duree * IPS), tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'rendu-'));
    // Le son : voix + bruitages, mixés par le même code que dans le studio
    const wav = await pages[0].evaluate(async (url) => { let v = null; if (url) { const a = await (await fetch('/' + url)).arrayBuffer(); v = await new OfflineAudioContext(1, 44100, 44100).decodeAudioData(a); } const b = await MaVille.mixe(m, v), n = b.length, o = new Int16Array(n * 2), l = b.getChannelData(0), r = b.getChannelData(1); for (let i = 0; i < n; i++) { o[2 * i] = Math.max(-1, Math.min(1, l[i])) * 32767; o[2 * i + 1] = Math.max(-1, Math.min(1, r[i])) * 32767; } const f = new FileReader(); return new Promise((k) => { f.onload = () => k(f.result.split(',')[1]); f.readAsDataURL(new Blob([o])); }); }, h.voix);
    fs.writeFileSync(tmp + '/son.raw', Buffer.from(wav, 'base64'));
    await Promise.all(pages.map(async (p, k) => { const a = Math.floor(total * k / N), b = Math.floor(total * (k + 1) / N), f = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(IPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', `${tmp}/${k}.mp4`]), fin = attend(f); for (let i = a; i < b; i++) { if (!f.stdin.write(Buffer.from(await p.evaluate((t) => img(t), i / IPS), 'base64'))) await new Promise((r) => f.stdin.once('drain', r)); if (k === 0 && i % 300 === 0) console.log(`${Math.round(100 * (i - a) / (b - a))} %  ${Math.round((Date.now() - t0) / 1000)} s`); } f.stdin.end(); await fin; }));
    fs.writeFileSync(tmp + '/l.txt', pages.map((_, k) => `file '${tmp}/${k}.mp4'`).join('\n'));
    await attend(spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', tmp + '/l.txt', '-f', 's16le', '-ar', '44100', '-ac', '2', '-i', tmp + '/son.raw', '-c:v', 'copy', '-af', 'alimiter=limit=0.9', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', sortie], { stdio: 'inherit' })); fs.rmSync(tmp, { recursive: true });
    console.log('Terminé en', Math.round((Date.now() - t0) / 1000), 's');
  }
  await Promise.all(navs.map((n) => n.close())); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
