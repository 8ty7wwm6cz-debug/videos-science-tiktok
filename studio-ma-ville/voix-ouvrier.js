// Voix gratuite du studio, calculée sur l'appareil : modèle Supertonic 3 (poids allégés en 8 bits), moteur ONNX Runtime. Aucun service en ligne, aucune clé, aucun quota.
// Reçoit { blocs: [texte], voix, vitesse, pas, leger } ; renvoie des { avance, etat }, puis { sons: [Float32Array], taux } ou { erreur }.
importScripts('lib/ort.wasm.min.js');
const D = new URL('modele/', self.location.href).href;
ort.env.wasm.wasmPaths = { mjs: new URL('lib/ort-moteur.js', self.location.href).href, wasm: new URL('lib/ort-moteur.wasm', self.location.href).href };
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1; ort.env.logLevel = 'error';
const dit = (avance, etat) => postMessage({ avance, etat });

// Les fichiers du modèle sont gardés par l'appareil après la première fois
const base = (f) => new Promise((r, j) => { const q = indexedDB.open('ma-ville-modele', 1); q.onupgradeneeded = () => q.result.createObjectStore('f'); q.onerror = () => j(q.error); q.onsuccess = () => { const t = q.result.transaction('f', 'readwrite'), o = f(t.objectStore('f')); t.oncomplete = () => { r(o.result); q.result.close(); }; t.onerror = t.onabort = () => j(t.error); }; });
let recu = 0, total = 1;
async function fichier(nom, version, taille) {
  const cle = version + '/' + nom; try { const b = await base((s) => s.get(cle)); if (b && b.byteLength === taille) { recu += taille; return b; } } catch {}
  for (let essai = 0; ; essai++) {
    const avant = recu;
    try {
      const r = await fetch(D + nom); if (!r.ok) throw new Error('fichier ' + r.status); const l = r.body.getReader(), x = new Uint8Array(taille); let n = 0;
      for (;;) { const { done, value } = await l.read(); if (done) break; if (n + value.length > taille) throw new Error('taille'); x.set(value, n); n += value.length; recu += value.length; dit(.4 * recu / total, `Préparation de la voix, la première fois seulement : ${Math.round(recu / 1e6)} Mo sur ${Math.round(total / 1e6)}`); }
      if (n !== taille) throw new Error('incomplet'); base((s) => s.put(x.buffer, cle)).catch(() => {}); return x.buffer;
    } catch (e) { recu = avant; if (essai === 2) throw Object.assign(e, { reseau: true }); await new Promise((r) => setTimeout(r, 1500)); }
  }
}
async function modele(m, nom) {
  const l = m.modeles[nom], x = new Uint8Array(l.reduce((s, f) => s + f.taille, 0)); let n = 0; for (const f of l) { x.set(new Uint8Array(await fichier(f.nom, m.version, f.taille)), n); n += f.taille; }
  return x;
}
// Téléphone : les poids restent en 8 bits en mémoire (plus lent, mais la page ne sature pas). Ordinateur : optimisation complète.
let mobile = true;
const ouvre = async (x) => ort.InferenceSession.create(x, { executionProviders: ['wasm'], graphOptimizationLevel: mobile ? 'disabled' : 'all', enableMemPattern: false });
const T = (d, dims) => new ort.Tensor('float32', d, dims);

function hasard(graine) { let a = graine; const u = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return () => Math.sqrt(-2 * Math.log(Math.max(1e-6, u()))) * Math.cos(2 * Math.PI * u()); }

self.onmessage = async ({ data: { blocs, voix, vitesse, pas, leger } }) => {
  mobile = leger;
  try {
    const m = await (await fetch(D + 'modele.json')).json(); total = Object.values(m.modeles).flat().concat(m.voix).reduce((s, f) => s + f.taille, 0); recu = 0;
    const v = new Float32Array(await fichier(m.voix.nom, m.version, m.voix.taille)), k = m.noms.indexOf(voix), [a, b] = m.style, [c, d] = m.styleDuree, q = a * b + c * d, o = Math.max(0, k) * q;
    const ttl = T(v.slice(o, o + a * b), [1, a, b]), dp = T(v.slice(o + a * b, o + q), [1, c, d]), idx = new Map(m.lettres), alea = hasard(7);
    const P = blocs.map((t) => { const x = [...`<fr>${t.normalize('NFKD')}</fr>`].map((l) => idx.get(l.codePointAt(0))).filter((i) => i !== undefined && i >= 0); return { ids: new ort.Tensor('int64', BigInt64Array.from(x, BigInt), [1, x.length]), tm: T(new Float32Array(x.length).fill(1), [1, 1, x.length]) }; });
    let octets = await modele(m, 'duree'), s = await ouvre(octets); octets = null;
    for (const p of P) p.duree = (await s.run({ text_ids: p.ids, style_dp: dp, text_mask: p.tm })).duration.data[0] / vitesse; await s.release();
    octets = await modele(m, 'texte'); s = await ouvre(octets); octets = null;
    for (const p of P) p.emb = (await s.run({ text_ids: p.ids, style_ttl: ttl, text_mask: p.tm })).text_emb; await s.release();
    octets = await modele(m, 'parole'); s = await ouvre(octets); octets = null; const tout = P.reduce((x, p) => x + p.duree, 0); let fait = 0;
    for (const p of P) {
      const n = Math.ceil(Math.floor(p.duree * m.taux) / m.morceau), lm = T(new Float32Array(n).fill(1), [1, 1, n]); let z = Float32Array.from({ length: m.dim * n }, alea);
      for (let i = 0; i < pas; i++) { z = (await s.run({ noisy_latent: T(z, [1, m.dim, n]), text_emb: p.emb, style_ttl: ttl, latent_mask: lm, text_mask: p.tm, current_step: T(new Float32Array([i]), [1]), total_step: T(new Float32Array([pas]), [1]) })).denoised_latent.data.slice(); fait += p.duree / pas; dit(.4 + .5 * fait / tout, `La voix s'enregistre : ${Math.round(100 * fait / tout)} %`); }
      p.z = T(z, [1, m.dim, n]);
    }
    await s.release(); octets = await modele(m, 'son'); s = await ouvre(octets); octets = null; const sons = [];
    for (const p of P) { sons.push((await s.run({ latent: p.z })).wav_tts.data.slice(0, Math.floor(p.duree * m.taux))); dit(.9 + .1 * sons.length / P.length, 'Dernières finitions du son…'); }
    await s.release(); postMessage({ sons, taux: m.taux }, sons.map((x) => x.buffer));
  } catch (e) { postMessage({ erreur: e?.reseau ? 'reseau' : 'calcul', detail: String(e?.message || e) }); }
};
