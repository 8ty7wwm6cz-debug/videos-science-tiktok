// Étape 1 de la lumière Blender : node outils/cuisson.js dossier  -> écrit la géométrie de la ville et des pièces (voir cuisson.py)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), racine = path.resolve(__dirname, '..'), sortie = process.argv[2];
const type = { '.html': 'text/html', '.js': 'text/javascript' }, srv = http.createServer((q, r) => { const f = path.join(racine, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(racine) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const nav = await chromium.launch(), p = await nav.newPage(); p.on('pageerror', (e) => console.error(e.message)); await p.goto(`http://localhost:${srv.address().port}/outils/rendu.html`);
  const noms = await p.evaluate(() => ['ville', ...Object.keys(MaVille.decor.LIEUX).filter((k) => k !== 'estrade')]); fs.mkdirSync(sortie, { recursive: true });
  for (const nom of noms) {
    const e = await p.evaluate(async (nom) => {
      const V = MaVille.decor, g = nom === 'ville' ? V.ville() : V.LIEUX[nom](), ms = [], parts = [];
      for (const m of g.children) { if (!m.isMesh) continue; const q = m.geometry, a = m.material, c = a.color.clone(); if (a.userData.tuile) c.multiplyScalar(.72); if (a.map && !a.userData.tuile) c.multiplyScalar(.5);
        const lum = a === V.nuit.lampe ? 'lampe' : a === V.nuit.interne ? 'interne' : a === V.nuit.vitre ? 'vitre' : a.emissiveIntensity > .2 && a.emissive.getHex() ? 'lueur' : '';
        ms.push({ n: q.attributes.position.count, t: q.index.count, c: c.toArray(), lum, ombre: m.castShadow, clair: a.transparent }); parts.push(q.attributes.position.array, q.attributes.normal.array, new Uint32Array(q.index.array)); }
      const u = URL.createObjectURL(new Blob(parts)), f = new FileReader(), b = await (await fetch(u)).blob(); return new Promise((r) => { f.onload = () => r({ ms, b: f.result.split(',')[1] }); f.readAsDataURL(b); });
    }, nom);
    fs.writeFileSync(`${sortie}/${nom}.bin`, Buffer.from(e.b, 'base64')); fs.writeFileSync(`${sortie}/${nom}.json`, JSON.stringify(e.ms)); console.log(nom, e.ms.length, 'maillages', e.ms.reduce((a, m) => a + m.n, 0), 'points', e.ms.reduce((a, m) => a + m.t / 3, 0), 'triangles');
  }
  await nav.close(); srv.close();
})();
