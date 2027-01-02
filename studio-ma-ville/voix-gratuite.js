// Voix gratuite : prépare le texte à dire, lance voix-ouvrier.js, puis assemble le son et cale les plans et les mots.
{
const V = window.MaVille, TAUX = 44100;
const U = 'zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf'.split(' '), DIZ = [, , 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];
function nombre(n) {
  if (n < 20) return U[n];
  if (n < 100) { const d = Math.floor(n / 10), r = n - (d === 7 || d === 9 ? (d - 1) * 10 : d * 10); return !r ? DIZ[d] + (d === 8 ? 's' : '') : DIZ[d] + ((r === 1 || r === 11) && d < 8 ? ' et ' : '-') + U[r]; }
  if (n < 1000) { const c = Math.floor(n / 100), r = n % 100; return (c > 1 ? U[c] + ' ' : '') + 'cent' + (c > 1 && !r ? 's' : '') + (r ? ' ' + nombre(r) : ''); }
  if (n < 1e6) { const m = Math.floor(n / 1000), r = n % 1000; return (m > 1 ? nombre(m).replace(/(cent|vingt)s$/, '$1') + ' ' : '') + 'mille' + (r ? ' ' + nombre(r) : ''); }
  if (n < 1e9) { const m = Math.floor(n / 1e6), r = n % 1e6; return nombre(m) + ' million' + (m > 1 ? 's' : '') + (r ? ' ' + nombre(r) : ''); }
  return String(n);
}
// Le texte affiché ne change jamais : seule la façon de le lire est développée
const lire = (t) => (t || '').replace(/[’‘]/g, "'").replace(/[«»"“”*_#]/g, ' ').replace(/…/g, '...').replace(/[–—]/g, ', ')
  .replace(/\bMmes\b\.?/g, 'Mesdames').replace(/\bMme\b\.?/g, 'Madame').replace(/\bMlle\b\.?/g, 'Mademoiselle').replace(/\bMM\. /g, 'Messieurs ').replace(/\bM\. (?=\p{Lu})/gu, 'Monsieur ').replace(/\bDr\b\.? /g, 'Docteur ')
  .replace(/(\d)[\s\u00a0\u202f](?=\d{3}(?!\d))/g, '$1').replace(/(\d+)\s*h\s*(\d{2})\b/gi, '$1 heures $2').replace(/(\d+)\s*h\b/gi, '$1 heures').replace(/\b1er\b/g, 'premier').replace(/\b1re\b/g, 'première').replace(/(\d+)e\b/g, (_, n) => nombre(+n).replace(/e$/, '').replace(/cinq$/, 'cinqu').replace(/neuf$/, 'neuv') + 'ième')
  .replace(/(\d+)[,.](\d+)/g, (_, a, b) => nombre(+a) + ' virgule ' + nombre(+b)).replace(/\d+/g, (n) => n.length > 9 ? [...n].map((c) => U[c]).join(' ') : nombre(+n))
  .replace(/\s*€/g, ' euros').replace(/\s*%/g, ' pour cent').replace(/&/g, ' et ').replace(/\+/g, ' plus ').replace(/=/g, ' égale ').replace(/\s+([!?:;.,])/g, '$1').replace(/\s+/g, ' ').trim();
const fini = (t) => /[.!?…][\s»"”]*$/.test(t || ''), lettres = (t) => t.replace(/[^\p{L}\p{N}]/gu, '').length;

// Une phrase entière par bloc (les toutes petites sont jointes à la suivante) : intonation naturelle et calage exact au début de chaque bloc
function decoupe(scenes) {
  const blocs = []; let b = [];
  scenes.forEach((s, i) => { if (!lettres(lire(s.texte))) return; b.push(i); const t = b.map((k) => lire(scenes[k].texte)).join(' '); if ((fini(s.texte) && t.split(' ').length >= 4) || t.length > 220) { blocs.push(b); b = []; } });
  if (b.length) blocs.push(b);
  return blocs.map((ids) => { let t = ids.map((k) => lire(scenes[k].texte)).join(' '); if (!/[.!?:;,]$/.test(t)) t += '.'; return { ids, texte: t }; });
}
function nettoie(x, taux) { // coupe le silence des bords, met chaque bloc au même volume, adoucit les bords
  const h = Math.round(taux * .01), n = Math.floor(x.length / h), e = []; for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < h; k++) s += x[i * h + k] ** 2; e.push(Math.sqrt(s / h)); }
  const max = Math.max(...e, 1e-6), a = Math.max(0, e.findIndex((v) => v > max * .03) - 3), z = Math.min(n, e.findLastIndex((v) => v > max * .02) + 8), y = x.slice(a * h, z * h);
  let s = 0, c = 0; for (const v of e) if (v > max * .12) { s += v * v; c++; } const g = .14 / Math.sqrt(s / Math.max(1, c)), f = Math.min(y.length >> 1, h);
  for (let i = 0; i < y.length; i++) { const v = y[i] * g, m = Math.abs(v); y[i] = m > .7 ? Math.sign(v) * (.7 + .25 * Math.tanh((m - .7) / .25)) : v; } // limiteur doux, sans saturation
  for (let i = 0; i < f; i++) { y[i] *= i / f; y[y.length - 1 - i] *= i / f; } return y;
}
// Instant de chaque mot : on suit la parole réelle (hors silences), et les pauses entendues se posent sur la ponctuation
function cale(y, taux, bloc, scenes) {
  const h = Math.round(taux * .01), n = Math.floor(y.length / h), parle = []; let max = 0; for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < h; k++) s += y[i * h + k] ** 2; parle.push(s = Math.sqrt(s / h)); max = Math.max(max, s); }
  for (let i = 0; i < n; i++) parle[i] = parle[i] > max * .05 ? 1 : 0;
  const pauses = []; for (let i = 0; i < n; i++) if (!parle[i]) { let j = i; while (j < n && !parle[j]) j++; if (i && j < n && j - i >= 7) pauses.push([i, j]); i = j; }
  const M = []; let L = 0; for (const i of bloc.ids) { const brut = (scenes[i].texte || ''), liste = V.mots(brut), durs = brut.replace(/[«»"“”…]/g, ' ').replace(/\s+([!?:;.,])/g, '$1').split(/\s+/).filter((m) => m.replace(/^[-–—.,;:!?]+|[.,;:]+$/g, '')); liste.forEach((m, k) => { M.push({ i, m, a: L, coupe: /[.,;:!?]$/.test(durs[k] || '') }); L += lettres(lire(m)) + .8; }); }
  // Repères sûrs : [lettres, instant]. Les plus longues pauses vont aux ponctuations les plus proches, dans l'ordre
  const tot = parle.reduce((a, b) => a + b, 0), cum = [0]; for (const p of parle) cum.push(cum.at(-1) + p); const R = [[0, 0, 0]]; let libre = pauses.slice();
  M.forEach((m, k) => { if (!m.coupe || k === M.length - 1) return; const vise = M[k + 1].a / L * tot; let best = null; for (const p of libre) { const d = Math.abs(cum[p[0]] - vise) - Math.min(25, p[1] - p[0]); if (Math.abs(cum[p[0]] - vise) < Math.max(35, tot * .16) && p[0] > R.at(-1)[2] && (!best || d < best[0])) best = [d, p]; } if (best) { R.push([M[k + 1].a, best[1][0], best[1][1]]); libre = libre.filter((p) => p[0] > best[1][0]); } });
  R.push([L, n, n]);
  for (const m of M) { let r = 0; while (r + 2 < R.length && m.a >= R[r + 1][0]) r++; const [la, , ta] = R[r], [lb, tb] = R[r + 1], pa = cum[ta], but = pa + (m.a - la) / (lb - la) * (cum[tb] - pa); let t = ta; while (t < tb && cum[t + 1] <= but) t++; m.t = t * h / taux; }
  return M;
}
const wav = (x, taux) => { const b = new ArrayBuffer(44 + x.length * 2), d = new DataView(b), s = (o, t) => [...t].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); d.setUint32(4, 36 + x.length * 2, true); s(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, taux, true); d.setUint32(28, taux * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); s(36, 'data'); d.setUint32(40, x.length * 2, true); const q = new Int16Array(b, 44); for (let i = 0; i < x.length; i++) q[i] = Math.max(-1, Math.min(1, x[i])) * 32767; return b; };
const PAUSE = { '.': .2, '!': .22, '?': .26, ':': .14 };

function assemble(sons, taux, blocs, scenes) {
  const propres = sons.map((x) => nettoie(x, taux)), pauses = blocs.map((b) => PAUSE[b.texte.at(-1)] ?? .1), fin = .5; let n = Math.round(.06 * taux); const place = propres.map((y, k) => { const a = n; n += y.length + Math.round((k === propres.length - 1 ? fin : pauses[k]) * taux); return a; }), x = new Float32Array(n), mots = [], debuts = Array(scenes.length).fill(null);
  propres.forEach((y, k) => { x.set(y, place[k]); for (const m of cale(y, taux, blocs[k], scenes)) { const t = place[k] / taux + m.t; mots.push([m.m, t, 0]); debuts[m.i] ??= Math.max(0, t - .05); } });
  const duree = n / taux; mots.forEach((m, i) => { m[2] = +Math.min(i + 1 < mots.length ? mots[i + 1][1] : duree - .3, m[1] + 1.1).toFixed(2); m[1] = +m[1].toFixed(2); });
  // Un plan sans texte se glisse juste avant le suivant
  debuts[0] = 0; for (let i = scenes.length - 1, s = duree; i > 0; i--) { debuts[i] = debuts[i] ?? Math.max(0, s - .6); s = debuts[i]; } for (let i = 1; i < debuts.length; i++) debuts[i] = +Math.max(debuts[i - 1] + .05, debuts[i]).toFixed(2);
  return { octets: wav(x, taux), debuts, mots, duree: +duree.toFixed(2) };
}
let ouvrier = null;
function cree(scenes, { voix = 'malice', vitesse = 1.2, pas = 8, leger = matchMedia('(pointer:coarse)').matches || (navigator.deviceMemory || 8) < 6, avance = () => {} } = {}) {
  const blocs = decoupe(scenes); if (!blocs.length) return Promise.reject(Object.assign(new Error('vide'), { code: 'vide' })); arrete();
  return new Promise((ok, non) => {
    const w = ouvrier = new Worker('voix-ouvrier.js'), fin = () => { w.terminate(); if (ouvrier === w) ouvrier = null; }; w.annule = () => { fin(); non(Object.assign(new Error('arret'), { code: 'arret' })); };
    w.onmessage = ({ data }) => { if (data.etat) return avance(data.avance, data.etat); fin(); if (data.erreur) { console.error(data.detail); return non(Object.assign(new Error(data.detail), { code: data.erreur })); } try { ok(assemble(data.sons, data.taux, blocs, scenes)); } catch (e) { non(e); } };
    w.onerror = (e) => { fin(); non(Object.assign(new Error(e.message || 'ouvrier'), { code: 'calcul' })); }; w.postMessage({ blocs: blocs.map((b) => b.texte), voix, vitesse, pas, leger });
  });
}
function arrete() { ouvrier?.annule(); }
window.VoixGratuite = { cree, arrete, lire, nombre, decoupe, assemble };
}
