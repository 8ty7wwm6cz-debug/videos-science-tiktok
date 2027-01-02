// La ville : une vraie petite ville 3D (rues, place, commerces, parc) et ses intérieurs.
// Tout est du volume. Les histoires se jouent à des « repères » : un endroit de la ville et une direction de regard.
// 1 mètre = 3 unités (un personnage mesure 5,2 unités).
window.MaVilleDecor = (K) => {
const { C, mat, lueur, maille, boite, cyl, tore, doux, groupe, place, toile, enseigne, hasard } = K;
const billes = {}, boule = (r, c, x, y, z) => r < .5 ? maille(billes[r] ||= new THREE.SphereGeometry(r, 11, 7), typeof c === 'string' ? mat(c) : c, x, y, z) : K.boule(r, c, x, y, z);
const PI = Math.PI;

/* ---------- Matières ---------- */
const alea = (g0) => { let s = g0 * 9301 + 49297; return () => (s = (s * 9301 + 49297) % 233280) / 233280; };
function grain(g, W, H, n, r, a, b) { for (let i = 0; i < n; i++) { const v = r(); g.fillStyle = v > .5 ? `rgba(255,255,255,${a * r()})` : `rgba(0,0,0,${b * r()})`; const t = 1 + r() * 2.5; g.fillRect(r() * W, r() * H, t, t); } }
function taches(g, W, H, n, r, a, lo = 30, hi = 120) { for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H, R = lo + r() * (hi - lo), c = r() > .5 ? 255 : 0; for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) { if (x + dx + R < 0 || x + dx - R > W || y + dy + R < 0 || y + dy - R > H) continue; const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, R); q.addColorStop(0, `rgba(${c},${c},${c},${a})`); q.addColorStop(1, `rgba(${c},${c},${c},0)`); g.fillStyle = q; g.fillRect(x + dx - R, y + dy - R, 2 * R, 2 * R); } } }
const fond = (g, W, H, c) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };
const pierre = (g, x, y, w, h, l, r, e) => { g.fillStyle = `hsl(38,${8 + r() * 8}%,${l + (r() - .5) * e}%)`; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, y, w, 2); g.fillRect(x, y, 2, h); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, y + h - 2, w, 2); g.fillRect(x + w - 2, y, 2, h); };
const DESSINS = {
  asphalte: (g, W, H, r) => { fond(g, W, H, '#c4c6ca'); taches(g, W, H, 26, r, .1); for (let i = 0; i < 26000; i++) { g.fillStyle = r() > .5 ? `rgba(255,255,255,${.22 * r()})` : `rgba(0,0,0,${.3 * r()})`; g.fillRect(r() * W, r() * H, 1.3, 1.3); } g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 1.5; for (let k = 0; k < 3; k++) { let x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 12; i++) { x += (r() - .5) * 60; y += r() * 26; g.lineTo(x, y); } g.stroke(); } },
  dalles: (g, W, H, r) => { fond(g, W, H, '#8f8a82'); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) pierre(g, i * 128 + 2, j * 128 + 2, 124, 124, 84, r, 9); taches(g, W, H, 14, r, .07); grain(g, W, H, 4200, r, .22, .2); },
  paves: (g, W, H, r) => { fond(g, W, H, '#8d8171'); for (let j = 0; j < 12; j++) { const h = H / 12, n = 7, d = (j % 2) * W / n / 2; for (let i = -1; i < n + 1; i++) { const w = W / n, x = i * w + d, s = (i + n) % n * 31 + j; const q = alea(s + 3); pierre(g, x + 2, j * h + 2, w - 4, h - 4, 78, q, 17); } } taches(g, W, H, 16, r, .08); grain(g, W, H, 3600, r, .2, .22); },
  enduit: (g, W, H, r) => { fond(g, W, H, '#f3f1ee'); taches(g, W, H, 34, r, .07); grain(g, W, H, 7000, r, .25, .1); g.fillStyle = 'rgba(70,50,30,.05)'; for (let i = 0; i < 9; i++) g.fillRect(r() * W, 0, 2 + r() * 7, H); },
  brique: (g, W, H, r) => { fond(g, W, H, '#d9d2c8'); for (let j = 0; j < 20; j++) for (let i = -1; i < 9; i++) { const w = W / 8, h = H / 20, l = 74 + hasard((i + 8) % 8 * 7 + j * 3.1) * 22; g.fillStyle = `hsl(18,14%,${l}%)`; g.fillRect(i * w + (j % 2) * w / 2 + 2, j * h + 2, w - 4, h - 4); } grain(g, W, H, 5000, r, .2, .24); },
  tuiles: (g, W, H, r) => { const n = 12, m = 10, w = W / n, h = H / m; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const l = 66 + hasard(i * 5.3 + j * 11) * 26, q = g.createLinearGradient(i * w, 0, (i + 1) * w, 0); q.addColorStop(0, `hsl(20,12%,${l * .5}%)`); q.addColorStop(.45, `hsl(20,12%,${l}%)`); q.addColorStop(1, `hsl(20,12%,${l * .58}%)`); g.fillStyle = q; g.fillRect(i * w, j * h, w + 1, h + 1); g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(i * w, (j + 1) * h - 5, w + 1, 5); } grain(g, W, H, 3000, r, .14, .2); },
  ardoise: (g, W, H, r) => { for (let j = 0; j < 12; j++) for (let i = -1; i < 9; i++) { const w = W / 8, h = H / 12; g.fillStyle = `hsl(215,9%,${62 + hasard((i + 8) % 8 * 3.7 + j * 7) * 26}%)`; g.fillRect(i * w + (j % 2) * w / 2, j * h, w - 2, h - 3); } },
  herbe: (g, W, H, r) => { fond(g, W, H, '#cfd8b4'); taches(g, W, H, 40, r, .13); for (let i = 0; i < 15000; i++) { const l = 55 + r() * 45; g.strokeStyle = `hsla(${76 + r() * 34},38%,${l}%,.55)`; const x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 5, y - 3 - r() * 7); g.stroke(); } },
  feuilles: (g, W, H, r) => { fond(g, W, H, '#7d9468'); for (let i = 0; i < 5200; i++) { g.fillStyle = `hsl(${78 + r() * 34},${26 + r() * 22}%,${38 + r() * 56}%)`; g.save(); g.translate(r() * W, r() * H); g.rotate(r() * 6.3); g.beginPath(); g.ellipse(0, 0, 4 + r() * 6, 2.4 + r() * 3, 0, 0, 6.3); g.fill(); g.restore(); } },
  bois: (g, W, H, r) => { for (let j = 0; j < 8; j++) { const h = H / 8; for (let i = 0; i < 2; i++) { const d = hasard(j) * W, w = W / 2; for (const x of [i * w + d, i * w + d - W]) { g.fillStyle = `hsl(28,22%,${74 + hasard(j * 3 + i) * 20}%)`; g.fillRect(x, j * h, w - 2, h - 2); } } for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(60,30,10,${.05 + r() * .1})`; g.fillRect(0, j * h + r() * h, W, 1 + r() * 2); } } },
  damier: (g, W, H, r) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = (i + j) % 2 ? '#ffffff' : '#aeb9c4'; g.fillRect(i * 128, j * 128, 127, 127); } taches(g, W, H, 14, r, .06); },
  crepi: (g, W, H, r) => { fond(g, W, H, '#f6f4f0'); taches(g, W, H, 20, r, .045); grain(g, W, H, 2500, r, .15, .05); },
  facade: (g, W, H, r) => { fond(g, W, H, '#ececec'); for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) { g.fillStyle = r() > .8 ? '#e9d9a8' : `hsl(210,25%,${34 + r() * 26}%)`; g.fillRect(i * W / 6 + 18, j * H / 8 + 14, W / 6 - 36, H / 8 - 26); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(i * W / 6 + 14, (j + 1) * H / 8 - 12, W / 6 - 28, 4); } },
  buis: null,
};
const TAILLE = { asphalte: 20, dalles: 12, paves: 15, enduit: 24, brique: 9, tuiles: 9, ardoise: 9, herbe: 22, feuilles: 0, bois: 12, damier: 12, crepi: 26, facade: 40 };
const RELIEF = { asphalte: .05, dalles: .09, paves: .14, enduit: .05, brique: .12, tuiles: .22, ardoise: .12, herbe: .12, feuilles: .2, bois: .05, damier: .02, crepi: .03, facade: 0 }, RUGUEUX = { bois: .55, damier: .3, dalles: .8, paves: .82, ardoise: .6, tuiles: .8 };
const cartes = {}, mt = {};
function T(nom, c = '#ffffff', o = {}) {
  const k = nom + c + JSON.stringify(o); if (mt[k]) return mt[k];
  if (!cartes[nom]) { const t = cartes[nom] = toile(512, 512, (g, W, H) => DESSINS[nom](g, W, H, alea(nom.length * 7 + nom.charCodeAt(0)))); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (nom === 'feuilles') t.repeat.set(3, 2); }
  const m = mt[k] = new THREE.MeshStandardMaterial({ map: cartes[nom], bumpMap: cartes[nom], bumpScale: RELIEF[nom] ?? .05, color: C(c), roughness: RUGUEUX[nom] ?? .92, ...o }); m.userData.tuile = TAILLE[nom]; return m;
}
const vitre = new THREE.MeshStandardMaterial({ color: C('#4b6880'), roughness: .06, metalness: .55, emissive: C('#ffbf5a'), emissiveIntensity: 0 });
const vitre2 = new THREE.MeshStandardMaterial({ color: C('#3b5266'), roughness: .06, metalness: .6 });
const verre = new THREE.MeshStandardMaterial({ color: C('#cfe6f2'), roughness: .03, metalness: .3, transparent: true, opacity: .2, depthWrite: false });
const lampe = new THREE.MeshStandardMaterial({ color: C('#fff6dc'), emissive: C('#ffd98a'), emissiveIntensity: .15, roughness: .4 });
const interne = new THREE.MeshStandardMaterial({ color: C('#f3d9a4'), emissive: C('#ffcf8a'), emissiveIntensity: .28, roughness: .9 });
const metal = mat('#2b3038', { roughness: .45, metalness: .5 });
const eau = new THREE.MeshStandardMaterial({ color: C('#3d93ad'), roughness: .05, metalness: .5 });
const incline = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };

/* ---------- Fusion : un seul maillage par matière et par quartier ---------- */
// Découpe les grands triangles pour que la lumière calculée par Blender ait assez de points (plus fin près des scènes)
function decoupe(s, pas, zones) {
  const { p, n, u } = s, mil = new Map(), i2 = [], N = 4e6, zs = zones || [];
  const long = (a, b) => { const x = p[a * 3], y = p[a * 3 + 1], z = p[a * 3 + 2], dx = p[b * 3] - x, dy = p[b * 3 + 1] - y, dz = p[b * 3 + 2] - z, l = Math.sqrt(dx * dx + dy * dy + dz * dz); if (l < pas || !zones) return l / pas; let d = 1e9; const q = dx * dx + dz * dz || 1; for (const [X, Z] of zs) { const k = Math.max(0, Math.min(1, ((X - x) * dx + (Z - z) * dz) / q)); d = Math.min(d, Math.hypot(x + dx * k - X, z + dz * k - Z)); } return l / (pas * (1 + Math.max(0, d - 26) / 10)); };
  const milieu = (a, b) => { const k = Math.min(a, b) * N + Math.max(a, b); let m = mil.get(k); if (m === undefined) { m = p.length / 3; for (let j = 0; j < 3; j++) p.push((p[a * 3 + j] + p[b * 3 + j]) / 2); const x = n[a * 3] + n[b * 3], y = n[a * 3 + 1] + n[b * 3 + 1], z = n[a * 3 + 2] + n[b * 3 + 2], l = Math.hypot(x, y, z) || 1; n.push(x / l, y / l, z / l); u.push((u[a * 2] + u[b * 2]) / 2, (u[a * 2 + 1] + u[b * 2 + 1]) / 2); mil.set(k, m); } return m; };
  const pile = []; for (let i = 0; i < s.i.length; i += 3) { pile.push([s.i[i], s.i[i + 1], s.i[i + 2]]); while (pile.length) { const [a, b, c] = pile.pop(), x = long(a, b), y = long(b, c), z = long(c, a); if (Math.max(x, y, z) < 1.013) i2.push(a, b, c); else if (x >= y && x >= z) { const m = milieu(a, b); pile.push([a, m, c], [m, b, c]); } else if (y >= z) { const m = milieu(b, c); pile.push([b, m, a], [m, c, a]); } else { const m = milieu(c, a); pile.push([c, m, b], [m, a, b]); } } }
  s.i = i2;
}
// Lumière cuite dans Blender : rebonds du soleil (rvb) + ciel (a) + lampes, lue à chaque sommet
const LUM = { ciel: { value: C('#cfe0f2') }, soleil: { value: C('#ffffff') }, lampes: { value: C('#000000') } }, cuites = new Map();
function cuite(m) {
  let c = cuites.get(m); if (c) return c; c = m.userData.tuile || [vitre, vitre2, lampe, interne, eau].includes(m) ? m : m.clone(); cuites.set(m, c); cuites.set(c, c);
  c.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uCiel: LUM.ciel, uSoleil: LUM.soleil, uLampes: LUM.lampes });
    sh.vertexShader = 'attribute vec4 cuit; attribute float cuitL; varying vec4 vCuit; varying float vLampe;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCuit = cuit * cuit; vLampe = cuitL * cuitL;');
    sh.fragmentShader = 'uniform vec3 uCiel, uSoleil, uLampes; varying vec4 vCuit; varying float vLampe;\n' + sh.fragmentShader.replace('#include <lights_fragment_maps>', 'irradiance = 3.14159 * (uCiel * vCuit.a + uSoleil * vCuit.rgb + uLampes * vLampe);\n#include <lights_fragment_maps>\niblIrradiance = vec3(0.); radiance *= .25 + .75 * vCuit.a;');
  };
  return c;
}
function fusionne(g, cellule = 70, fin = null) {
  g.updateMatrixWorld(true); const sacs = new Map(), garde = [], v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Vector3();
  g.traverse((o) => {
    if (!o.isMesh) return; if (o.userData.libre) { garde.push(o); return; }
    const geo = o.geometry; if (!geo.boundingSphere) geo.computeBoundingSphere(); c.copy(geo.boundingSphere.center).applyMatrix4(o.matrixWorld);
    const k = [o.material.uuid, Math.round(c.x / cellule), Math.round(c.z / cellule), o.castShadow].join(); let s = sacs.get(k); if (!s) sacs.set(k, s = { m: o.material, ombre: o.castShadow, p: [], n: [], u: [], i: [] });
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, b = s.p.length / 3, t = o.material.userData.tuile; nm.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); s.p.push(v.x, v.y, v.z); s.n.push(n.x, n.y, n.z);
      if (t) { const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z); if (ay > .45 && ay >= Math.min(ax, az)) (ax > az ? s.u.push(v.z / t, v.x / t / (ay > .97 ? 1 : ay)) : s.u.push(v.x / t, v.z / t / (ay > .97 ? 1 : ay))); else if (ax > az) s.u.push(v.z / t, v.y / t); else s.u.push(v.x / t, v.y / t); }
      else s.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
    }
    const inv = o.matrixWorld.determinant() < 0, I = geo.index, q = I ? I.count : P.count; for (let i = 0; i < q; i += 3) { const a = I ? I.getX(i) : i, d = I ? I.getX(i + 1) : i + 1, e = I ? I.getX(i + 2) : i + 2; inv ? s.i.push(b + a, b + e, b + d) : s.i.push(b + a, b + d, b + e); }
  });
  const r = new THREE.Group();
  for (const s of sacs.values()) { if (fin) { if (!s.m.transparent) decoupe(s, fin.pas, fin.zones); s.m = cuite(s.m); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(s.p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(s.n, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(s.u, 2)); q.setIndex(s.i); q.computeBoundingSphere(); const m = new THREE.Mesh(q, s.m); m.castShadow = s.ombre && !s.m.transparent; m.receiveShadow = true; if (s.m.transparent) m.renderOrder = 2; r.add(m); }
  for (const o of garde) { o.matrixWorld.decompose(o.position, o.quaternion, o.scale); r.add(o); }
  return r;
}
const plat = (w, d, m, x, y, z) => { const o = boite(w, .3, d, m, x, y - .15, z); o.castShadow = false; return o; };

/* ---------- Bâtiments ---------- */
const FLEURS = ['#e8453c', '#f28ab2', '#f7c93b', '#ffffff', '#b06be0'];
function fenetreV(x, y, z, w, h, volet, n) {
  const g = groupe(boite(w + .5, h + .5, .3, '#f2efe8', x, y, z), boite(w, h, .3, hasard(n) > .45 ? vitre : vitre2, x, y, z + .06), boite(.16, h, .3, '#f7f5f0', x, y, z + .14), boite(w, .14, .3, '#f7f5f0', x, y + h * .18, z + .14), boite(w + .9, .28, .7, '#d8d2c6', x, y - h / 2 - .3, z + .2));
  if (volet) for (const s of [-1, 1]) { const X = x + s * (w / 2 + .25 + w * .27); g.add(boite(w * .5, h + .3, .22, volet, X, y, z + .1)); for (let i = 0; i < 7; i++) g.add(boite(w * .4, .1, .1, volet, X, y - h / 2 + .5 + i * (h - .6) / 6.4, z + .24)); }
  if (hasard(n + 5) > .55) { g.add(boite(w + .5, .6, .7, '#9a5a3a', x, y - h / 2 + .15, z + .7)); for (let i = 0; i < 7; i++) g.add(boule(.26, i % 3 ? FLEURS[Math.floor(hasard(n + i) * 5)] : '#4f8a3c', x - w / 2 + i * w / 6, y - h / 2 + .62 + hasard(i + n) * .2, z + .75 + hasard(i) * .2)); }
  return g;
}
function balcon(x, y, w) { const g = groupe(boite(w, .35, 2, '#d8d2c6', x, y, 1), boite(w, .14, .14, metal, x, y + 2.9, 1.9)); for (let i = 0; i <= w / .5; i++) g.add(boite(.09, 2.8, .09, metal, x - w / 2 + i * .5, y + 1.5, 1.9)); for (const s of [-1, 1]) g.add(boite(.1, .14, 1.9, metal, x + s * w / 2, y + 2.9, 1), boite(.1, 2.8, .1, metal, x + s * w / 2, y + 1.5, 1)); return g; }
const METIERS = {
  BOULANGERIE: ['#7a3b1e', '#fff', '#e9b45c', (i) => i % 2 ? incline(doux(.42, 2.4, .42, '#d18a3a', 0, 0, 0, .16), 0, 0, .3) : boule(.5, '#dc9a48', 0, -.5, 0)],
  CAFÉ: ['#1f4d3a', '#f6e7c4', '#2e7a58', (i) => cyl(.28, .22, .6, i % 2 ? '#fff' : '#c2563c', 0, -.6, 0, 12)],
  PHARMACIE: ['#1c8a4c', '#fff', '#2fae66', (i) => doux(.6, .9, .5, ['#fff', '#9fd8b8', '#7fb4ea'][i % 3], 0, -.5, 0, .05)],
  FLEURISTE: ['#7a3f78', '#fff', '#d98ac0', (i) => groupe(cyl(.3, .22, .6, '#b9693f', 0, -.7, 0, 10), boule(.42, FLEURS[i % 5], 0, 0, 0))],
  ÉPICERIE: ['#b8342a', '#fff5dc', '#e05a3c', (i) => boule(.36, ['#e8453c', '#f2a02e', '#7fbf3f', '#f7d63b'][i % 4], 0, -.65, 0)],
  COIFFEUR: ['#23355e', '#fff', '#4a78c8', (i) => cyl(.2, .24, .9, FLEURS[i % 5], 0, -.5, 0, 10)],
  LIBRAIRIE: ['#20424f', '#f4e2b8', '#c9862e', (i) => boite(.28, 1.1, .8, ['#c0392b', '#2f6fb0', '#e0a92e', '#3c8a5a', '#7b4a9a'][i % 5], 0, -.45, 0)],
  FROMAGERIE: ['#c98a1e', '#fff', '#f2c14e', (i) => cyl(.55, .55, .4, i % 2 ? '#f4d57a' : '#f3ead2', 0, -.7, 0, 18)],
};
function vitrine(nom, w, H0) {
  const [f, enc, ac, art] = METIERS[nom], g = groupe(), L = w - 2, pw = 3.4, xp = L / 2 - pw / 2, vl = L - pw - .5, xv = -L / 2 + vl / 2;
  g.add(boite(L, H0 - 2, .2, interne, 0, (H0 - 2) / 2, -3.1), plat(L, 3.2, T('bois', '#b98a5a'), 0, .22, -1.6), boite(.3, H0 - 2, 3, f, xp - pw / 2 - .1, (H0 - 2) / 2, -1.6));
  g.add(boite(vl, 1.7, .5, f, xv, .85, -.1), boite(vl, .2, 2.4, '#e8dcc4', xv, 1.75, -1.3), boite(vl, .16, 1.2, '#e8dcc4', xv, 4.2, -2.3), boite(vl - .4, 1.2, .12, ac, xv, .9, .2));
  const n = Math.floor(vl / 1.05); for (let i = 0; i < n; i++) for (const [y, z] of [[2.9, -1], [5.35, -2.3]]) g.add(place(groupe(art(i + (y > 4 ? 2 : 0))), xv - vl / 2 + .6 + i * 1.05, y, z));
  g.add(boite(vl, H0 - 3.9, .08, verre, xv, 1.7 + (H0 - 3.9) / 2, .05)); for (const x of [xv - vl / 2, xv, xv + vl / 2]) g.add(boite(.22, H0 - 3.7, .3, f, x, 1.7 + (H0 - 3.9) / 2, .05));
  g.add(boite(pw - .5, H0 - 3.2, .12, verre, xp, (H0 - 3) / 2, -.6), boite(.25, H0 - 2.6, .3, f, xp - pw / 2 + .2, (H0 - 2.6) / 2, -.6), boite(.25, H0 - 2.6, .3, f, xp + pw / 2 - .1, (H0 - 2.6) / 2, -.6), boite(pw - .4, 1, .3, f, xp, .6, -.6), boite(.12, 1.8, .2, '#e2c26a', xp - 1, 3.2, -.35));
  g.add(boite(w - .6, 2.1, .6, f, 0, H0 - 1.05, .25)); const e = enseigne(nom, Math.min(w - 2, nom.length * 1.25 + 1), 1.7, null, enc, 0, H0 - 1.05, .58); g.add(e);
  const nb = Math.round(L / 1.1); for (let i = 0; i < nb; i++) { const lw = L / nb, x = -L / 2 + (i + .5) * lw, c = i % 2 ? '#f6f1e6' : ac; g.add(incline(boite(lw, .12, 3.6, c, x, H0 - 2.7, 1.9), .38), boite(lw, .7, .1, c, x, H0 - 3.7, 3.56)); }
  return g;
}
function immeuble({ w = 18, et = 2, mur = '#e9d3a8', matiere = 'enduit', volet = '#4c7a8c', toit = '#b5573a', ardoise = false, boutique = null, porte = '#7a3a2a', s = 1, D = 16 }) {
  const g = groupe(), H0 = 9.6, He = 8.2, H = H0 + et * He, m = T(matiere, mur), pi = '#ddd6c8';
  if (boutique) g.add(boite(w, H0, D - 3.4, m, 0, H0 / 2, -(D + 3.4) / 2), boite(1, H0, 3.6, m, -w / 2 + .5, H0 / 2, -1.7), boite(1, H0, 3.6, m, w / 2 - .5, H0 / 2, -1.7), boite(w, 2, 3.5, m, 0, H0 - 1, -1.75), vitrine(boutique, w, H0));
  else {
    g.add(boite(w, H0, D, m, 0, H0 / 2, -D / 2), boite(w + .15, 1.6, .3, T('dalles', '#c9c0b0'), 0, .8, .05));
    const xd = hasard(s) > .5 ? w / 2 - 3.6 : -w / 2 + 3.6; g.add(boite(4.1, 7.7, .4, pi, xd, 3.95, .1), boite(3.2, 6.7, .4, porte, xd, 3.6, .2), boite(3.2, 1, .42, vitre, xd, 6.7, .22), boite(1.1, 2, .1, porte, xd - .75, 4.4, .44), boite(1.1, 2, .1, porte, xd + .75, 4.4, .44), boite(1.1, 1.7, .1, porte, xd - .75, 1.8, .44), boite(1.1, 1.7, .1, porte, xd + .75, 1.8, .44), boule(.16, '#e2c26a', xd + 1.3, 3.4, .5), boite(4.6, .45, 1.7, '#cfc8ba', xd, .22, .9), boite(4.6, .3, 1.6, toit, xd, 8.1, .8));
    const sx = xd > 0 ? -1 : 1, n = w > 17 ? 2 : 1; for (let i = 0; i < n; i++) g.add(fenetreV(sx * (w / 2 - 3.6 - i * 6), 4.9, 0, 2.9, 4.2, volet, s * 7 + i));
    if (hasard(s + 3) > .4) for (let i = 0; i < 2; i++) g.add(cyl(.55, .42, 1, '#b9693f', xd + (i ? 2.7 : -2.7), .5, 1, 12), boule(.75, T('feuilles', '#5c9a45'), xd + (i ? 2.7 : -2.7), 1.5, 1));
  }
  if (et) g.add(boite(w, et * He, D, m, 0, H0 + et * He / 2, -D / 2));
  const nf = Math.max(2, Math.round(w / 6)); for (let e = 0; e < et; e++) { g.add(boite(w + .3, .35, .5, pi, 0, H0 + e * He, .1)); for (let i = 0; i < nf; i++) g.add(fenetreV((i - (nf - 1) / 2) * w / nf, H0 + e * He + 4.3, 0, 2.5, 4.4, volet, s * 13 + e * 5 + i)); if (e === 0 && hasard(s + 1) > .5) g.add(balcon(0, H0 + 1.3, w * .55)); }
  g.add(boite(w + .8, .7, 1, pi, 0, H - .2, .2), incline(cyl(.32, .32, w + .8, '#8d8f94', 0, H + .25, .85, 8), 0, 0, PI / 2), cyl(.2, .2, H, '#8d8f94', w / 2 - .3, H / 2, .35, 8));
  const R = 5.5 + hasard(s + 2) * 2.5, hd = D / 2 + 1, a = Math.atan2(R, hd), L = Math.hypot(R, hd) + .3, tm = T(ardoise ? 'ardoise' : 'tuiles', toit);
  const sh = new THREE.Shape(); sh.moveTo(-D / 2, 0); sh.lineTo(D / 2, 0); sh.lineTo(0, R * D / 2 / hd); sh.closePath(); g.add(incline(maille(new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }), m, -w / 2, H, -D / 2), 0, PI / 2, 0));
  for (const q of [-1, 1]) g.add(incline(boite(w + .9, .5, L, tm, 0, H + R / 2 + .1, -D / 2 + q * hd / 2), q * a)); g.add(boite(w + .9, .5, .9, toit, 0, H + R + .25, -D / 2));
  g.add(boite(2, 5, 1.6, T('brique', '#b0634a'), w / 2 - 3, H + R + .3, -D / 2 - 1.5), cyl(.35, .4, 1.2, '#b0634a', w / 2 - 3, H + R + 3.3, -D / 2 - 1.5, 10));
  if (hasard(s + 8) > .4) for (const x of w > 17 ? [-w / 4, w / 4] : [0]) g.add(boite(3.2, 3.6, 4, m, x, H + 2, -3), incline(boite(2.6, .3, 4.8, tm, x - 1, H + 4.4, -2.7), 0, 0, .62), incline(boite(2.6, .3, 4.8, tm, x + 1, H + 4.4, -2.7), 0, 0, -.62), fenetreV(x, H + 2.1, -1, 1.7, 2.3, null, s + x));
  return g;
}
function mairie() {
  const g = groupe(), p = T('dalles', '#f4ead2'), b = '#efe6d0', W = 64;
  g.add(boite(W, 24, 20, p, 0, 15, -10), boite(W + 2, 3, 22, T('dalles', '#cfc4ab'), 0, 1.5, -10), boite(W + 1.6, 1.4, 21.6, b, 0, 27.4, -10), boite(W + .8, .7, 21, b, 0, 15.4, -10));
  const t = T('ardoise', '#66788f'); g.add(incline(boite(W + 2, .8, 14.5, t, 0, 32, -4.8), .72), incline(boite(W + 2, .8, 14.5, t, 0, 32, -15.2), -.72), boite(W - 1, 8, 9, t, 0, 30, -10));
  for (let i = 0; i < 9; i++) if (Math.abs(i - 4) > 1) g.add(fenetreV((i - 4) * 7, 9.4, 0, 3.2, 6.6, null, i + 90), fenetreV((i - 4) * 7, 21, 0, 3.2, 6.4, null, i + 40));
  for (let i = 0; i < 7; i++) g.add(boite(30 + i * 2, .45, 7 + i * 1.5, '#e2d8c0', 0, 3 - i * .45, 2));
  for (let i = 0; i < 6; i++) g.add(cyl(1, 1.15, 19, '#fbf5e6', (i - 2.5) * 5, 12.8, 4, 20), boite(2.8, .8, 2.8, b, (i - 2.5) * 5, 3.6, 4), boite(2.8, .8, 2.8, b, (i - 2.5) * 5, 22.4, 4));
  g.add(boite(30, 3, 7, b, 0, 24.2, 2.4)); const s = new THREE.Shape(); s.moveTo(-16, 0); s.lineTo(16, 0); s.lineTo(0, 6.4); s.closePath(); g.add(maille(new THREE.ExtrudeGeometry(s, { depth: 7, bevelEnabled: false }), p, 0, 25.6, -1), enseigne('MAIRIE', 13, 2.4, null, '#1d2f6b', 0, 24.2, 5.95), enseigne('LIBERTÉ · ÉGALITÉ · MOUSTACHE', 13, 1, null, '#7a6a4a', 0, 26.8, 6.05));
  g.add(boite(6, 11, .6, '#f7f1e0', 0, 9, .2), boite(4.8, 9.8, .6, '#23407f', 0, 8.4, .4), boite(.2, 9.8, .7, '#17305f', 0, 8.4, .42), boule(.3, '#e2c26a', -.6, 8, .9), boule(.3, '#e2c26a', .6, 8, .9), fenetreV(-8, 10, 0, 3, 7, null, 3), fenetreV(8, 10, 0, 3, 7, null, 4), fenetreV(-6, 19.6, 0, 3, 5, null, 5), fenetreV(0, 19.6, 0, 3, 5, null, 6), fenetreV(6, 19.6, 0, 3, 5, null, 8));
  g.add(boite(9, 12, 9, p, 0, 38, -10), boite(10, 1, 10, b, 0, 44, -10), incline(cyl(2.7, 2.7, .5, '#fff', 0, 39.5, -5.3, 32), PI / 2), boite(.3, 2, .2, '#222', 0, 40.3, -4.95), incline(boite(.3, 1.5, .2, '#222', .55, 39.2, -4.95), 0, 0, 1), maille(new THREE.ConeGeometry(6.6, 9, 4), t, 0, 49, -10)); g.children.at(-1).rotation.y = PI / 4;
  for (const x of [-12.5, 12.5]) { g.add(incline(cyl(.12, .12, 9, '#c9a94a', x, 17, 7.5, 8), .5)); ['#2456c8', '#ffffff', '#d92b26'].forEach((c, i) => g.add(boite(1.5, 4.4, .12, c, x + (i - 1) * 1.5, 17, 9.4 + i * .12))); }
  for (const x of [-22, 22]) for (let i = 0; i < 9; i++) g.add(boule(.7, i % 2 ? T('feuilles', '#5a9a44') : FLEURS[(i + (x > 0 ? 2 : 0)) % 5], x - 5 + i * 1.25, 1.6, 4 + hasard(i) * .7)); for (const x of [-22, 22]) g.add(boite(12, 1.3, 2.4, T('dalles', '#d8cdb4'), x, .65, 4.2));
  return g;
}
function eglise() { const p = T('dalles', '#ddd0b6'), t = T('ardoise', '#5d6b7f'); const c = maille(new THREE.ConeGeometry(9.5, 30, 4), t, 0, 73, 0); c.rotation.y = PI / 4; return groupe(boite(12, 58, 12, p, 0, 29, 0), c, boite(18, 26, 40, p, 0, 13, -24), incline(boite(14, .8, 41, t, -5, 30, -24), 0, 0, .8), incline(boite(14, .8, 41, t, 5, 30, -24), 0, 0, -.8), [-1, 0, 1].map((i) => boite(2, 7, .5, vitre2, i * 3, 48, 6)), incline(cyl(2.6, 2.6, .4, '#fff', 0, 39, 6.1, 28), PI / 2), boite(4.4, 9, .5, '#5b3a22', 0, 4.5, 6)); }

/* ---------- Rue ---------- */
// Soude les sommets identiques : six fois moins de points pour les feuillages
function soude(g) { const P = g.attributes.position, N = g.attributes.normal, vu = new Map(), p = [], n = [], u = [], i = []; for (let k = 0; k < P.count; k++) { const c = [P.getX(k), P.getY(k), P.getZ(k)], q = c.map((v) => Math.round(v * 1e4)).join(); let m = vu.get(q); if (m === undefined) { m = p.length / 3; vu.set(q, m); p.push(...c); n.push(N.getX(k), N.getY(k), N.getZ(k)); u.push(Math.atan2(c[2], c[0]) / 6.2832 + .5, c[1] / 2.4 + .5); } i.push(m); } const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); r.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); r.setIndex(i); return r; }
const ico = [0, 1, 2, 3].map((k) => { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + .16 * Math.sin(v.x * 7 + k) * Math.sin(v.y * 6 + k * 2) + .1 * Math.sin(v.z * 11 + k)); p.setXYZ(i, v.x, v.y, v.z); } const n = g.attributes.normal; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); n.setXYZ(i, v.x, v.y, v.z); } return soude(g); });
function arbre(n = 1, h = 1) {
  const g = groupe(cyl(.42, .72, 9, '#6e5138', 0, 4.5, 0, 9)); for (const a of [0, 2.1, 4.2]) g.add(incline(cyl(.2, .34, 5, '#6e5138', Math.cos(a) * 1.3, 9.4, Math.sin(a) * 1.3, 7), Math.sin(a) * .5, 0, -Math.cos(a) * .5));
  const c = ['#5f9c45', '#74ad4e', '#4f8a3f']; for (let i = 0; i < 13; i++) { const a = i * 2.4 + n, r = i ? 3.1 * Math.sqrt(hasard(i + n)) + .7 : 0, o = maille(ico[i % 4], T('feuilles', c[(i + Math.round(n)) % 3] || '#6ba548'), Math.cos(a) * r, 11.2 + hasard(i * 3 + n) * 5.4, Math.sin(a) * r); o.scale.setScalar(2 + hasard(i + n * 2) * 1.1); o.rotation.y = i; g.add(o); }
  g.scale.setScalar(h); return g;
}
const buisson = (n = 1) => groupe([0, 1, 2, 3].map((i) => { const o = maille(ico[i], T('feuilles', i % 2 ? '#5c9a45' : '#6aa84c'), (i - 1.5) * 1.3, 1.1 + hasard(i + n) * .4, hasard(i + n * 3) * .8); o.scale.setScalar(1.2 + hasard(i + n) * .5); return o; }));
const lampadaire = () => groupe(cyl(.5, .6, 1.2, metal, 0, .6, 0, 12), cyl(.16, .26, 15, metal, 0, 8, 0, 10), incline(cyl(.1, .1, 3, metal, 1.3, 15.6, 0, 8), 0, 0, PI / 2), doux(1.6, .4, .9, metal, 2.7, 15.6, 0, .1), boite(1.2, .16, .6, lampe, 2.7, 15.35, 0));
const banc = () => groupe([0, 1, 2].map((i) => boite(6, .18, .5, '#a06a3c', 0, 1.6, i * .6 - .4)), [0, 1].map((i) => incline(boite(6, .5, .16, '#a06a3c', 0, 2.4 + i * .7, -1 - i * .15), -.2)), [-2.5, 2.5].map((x) => [boite(.25, 1.6, 1.8, metal, x, .8, .1), incline(boite(.25, 2.2, .2, metal, x, 2.5, -1.15), -.2)]));
const poubelle = () => groupe(cyl(.75, .65, 2.6, '#3e6b4f', 0, 1.4, 0, 14), cyl(.82, .82, .25, metal, 0, 2.8, 0, 14));
const borneAuxLettres = () => groupe(doux(1.8, 2.8, 1.4, '#f2c21e', 0, 2.8, 0, .15), boite(.5, 1.6, .5, metal, 0, .8, 0), boite(1.1, .16, .1, '#2a2a2a', 0, 3.4, .7), enseigne('LA POSTE', 1.4, .4, null, '#1d2f6b', 0, 2.7, .72));
const table = (c) => groupe(cyl(1.4, 1.4, .15, c, 0, 2.5, 0, 24), cyl(.12, .12, 2.4, metal, 0, 1.25, 0, 8), cyl(.8, .9, .12, metal, 0, .08, 0, 16));
const chaise = (c) => groupe(boite(1.5, .16, 1.5, c, 0, 1.55, 0), boite(1.5, 1.6, .14, c, 0, 2.7, -.7), [-.6, .6].map((x) => [-.6, .6].map((z) => boite(.13, 1.5, .13, metal, x, .75, z))));
const parasol = (c) => { const o = maille(new THREE.ConeGeometry(4, 1.5, 8), mat(c), 0, 8, 0); return groupe(o, cyl(.1, .1, 8, '#f2efe8', 0, 4, 0, 8), cyl(.8, .9, .4, metal, 0, .2, 0, 14)); };
const terrasse = (c) => groupe([0, 1].map((k) => place(groupe(table('#f4efe4'), parasol(c), place(chaise('#b5793f'), -2.4, 0, 0, PI / 2), place(chaise('#b5793f'), 2.4, 0, 0, -PI / 2), cyl(.2, .16, .4, '#fff', .4, 2.75, .2, 10)), (k - .5) * 9, 0, 0)));
function voiture(c = '#d8362a') {
  const g = groupe(), p = new THREE.Shape(); p.moveTo(-6, 1); p.lineTo(-6.1, 2.4); p.lineTo(-5.5, 2.95); p.lineTo(-3.5, 3.15); p.lineTo(5.6, 3.15); p.lineTo(6.15, 2.6); p.lineTo(6.2, 1); p.closePath();
  const q = new THREE.Shape(); q.moveTo(-3.7, 3.05); q.lineTo(-1.7, 4.75); q.lineTo(3.3, 4.75); q.lineTo(5.2, 3.05); q.closePath();
  const pe = mat(c, { roughness: .28, metalness: .35 }), ext = (s, d, m, b) => { const o = maille(new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 3 }), m); o.position.z = -d / 2 + b; return o; };
  g.add(ext(p, 5.2, pe, .22), ext(q, 4.3, vitre2, .12), doux(4.7, .24, 4.2, pe, .8, 4.86, 0, .1)); for (const z of [-2.16, 2.16]) g.add(incline(boite(.3, 2.3, .16, pe, -2.7, 3.95, z), 0, 0, -.87), boite(.35, 1.7, .16, pe, 1, 4, z), incline(boite(.35, 2.4, .16, pe, 4.25, 3.95, z), 0, 0, .84), boite(.06, 1.8, .06, '#1c1c1f', -1.6, 2, z * 1.27), boite(.7, .16, .1, '#e6e6e6', .3, 2.7, z * 1.27), boite(.5, .45, .5, pe, -2.5, 3.5, z * 1.2));
  g.add(boite(12.5, .5, 5.3, '#2a2c31', 0, 1.05, 0), boite(.2, .5, 1.6, '#ffffff', -6.3, 1.6, 0), boite(.2, .5, 1.6, '#f4d24a', 6.45, 1.7, 0), boite(.2, .6, 3, '#2a2c31', -6.28, 2.3, 0)); for (const z of [-1.9, 1.9]) g.add(boite(.3, .55, 1, lampe, -6.2, 2.4, z), boite(.3, .55, .9, lueur('#c8281e', .35), 6.32, 2.5, z));
  for (const x of [-3.9, 4]) for (const z of [-2.4, 2.4]) g.add(incline(cyl(1.12, 1.12, .7, '#1d1e22', x, 1.12, z, 20), PI / 2), incline(cyl(.66, .66, .76, '#b9bec6', x, 1.12, z, 14), PI / 2)); return g;
}
const PEINTURES = ['#c93a2e', '#2f68b5', '#f0efe9', '#33363d', '#e0a526', '#3f8a63', '#8e99a5'];

/* ---------- Repères : où se joue la scène ---------- */
// m : endroit dans la ville ; h : [mini, maxi] du regard (0 = nord, négatif = est) ; va : sens de circulation visible
const REPERES = {
  'feu rouge': [{ m: [0, 44], h: [0, 0], cote: 0 }],
  rue: [
    { m: [14.6, 34], h: [-.78, -.3], cote: 1 }, { m: [-14.6, 4], h: [.3, .78], cote: -1 }, { m: [14.6, -16], h: [-.72, -.26], cote: 1 }, { m: [-14.6, 150], h: [.3, .78], cote: -1 }, { m: [14.6, 122], h: [-.78, -.3], cote: 1 }, { m: [0, 44], h: [-.16, .16], cote: 0 }],
  place: [{ m: [0, -98], h: [-.26, .26] }, { m: [-20, -96], h: [-.62, -.2] }, { m: [20, -96], h: [.2, .62] }],
  estrade: [{ m: [0, -108], h: [-.2, .2] }],
  parc: [{ m: [92, 150], h: [-.4, .1] }, { m: [70, 164], h: [-.7, -.25] }],
  horizon: [{ m: [0, 292], h: [-.1, .12] }],
};
const occupes = Object.values(REPERES).flat();
function libre(x, z, marge = 4) {
  for (const { m, h } of occupes) { if (Math.hypot(x - m[0], z - m[1]) < 12 + marge) return false; for (let k = 0; k <= 4; k++) { const a = h[0] + (h[1] - h[0]) * k / 4; for (let r = 0; r < 30; r += 3) if (Math.hypot(x - m[0] - Math.sin(a) * r, z - m[1] - Math.cos(a) * r) < marge + r * .22) return false; } } return true;
}

function ville() {
  const g = groupe(), pose = (o, x, z, ry = 0, y = 0) => g.add(place(o, x, y, z, ry)), si = (o, x, z, ry = 0, marge = 4) => { if (libre(x, z, marge)) pose(o(), x, z, ry); };
  // Sols
  g.add(plat(1500, 1500, T('herbe', '#86a35e'), 0, -.12, 0), plat(20, 420, T('asphalte', '#6b6e75'), 0, 0, 148), plat(420, 20, T('asphalte', '#6b6e75'), 0, .01, 74), plat(118, 92, T('paves', '#e8d6b4'), 0, .36, -106));
  for (const s of [-1, 1]) { for (const [a, b] of [[-62, 64], [84, 232]]) { g.add(plat(9, b - a, T('dalles', '#d3cec4'), s * 14.6, .4, (a + b) / 2), boite(.6, .5, b - a, '#b9b4aa', s * 10.2, .17, (a + b) / 2)); } for (const z of [60, 88]) g.add(plat(190, 8, T('dalles', '#d3cec4'), s * 114, .38, z), boite(190, .5, .5, '#b9b4aa', s * 114, .17, z + (z < 74 ? 4 : -4))); }
  for (let z = -50; z < 340; z += 9) if (z < 50 || z > 98) g.add(plat(.4, 4.4, '#f2f0ea', 0, .035, z)); for (let x = -200; x < 200; x += 9) if (Math.abs(x) > 24) g.add(plat(4.4, .4, '#f2f0ea', x, .045, 74));
  for (const z of [51, 97, -54]) for (let i = 0; i < 9; i++) g.add(plat(1.1, 6, '#f6f4ee', -8.8 + i * 2.2, .05, z)); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) g.add(plat(6, 1.1, '#f6f4ee', s * 23, .05, 65.2 + i * 2.2));
  for (const [x, z] of [[-4, 12], [5, 128], [3, -30], [-5, 90]]) g.add(incline(cyl(1.1, 1.1, .1, '#4a4c52', x, .04, z, 20)));
  // Rangées de façades
  const murs = ['#ecd2a0', '#e2a98a', '#f1e6cf', '#b9cbd6', '#e6bd7e', '#d9b8a8', '#c7d3b6', '#efd9c8'], volets = ['#3f6f86', '#4d7d5c', '#8c3f35', '#6a5a86', '#2f5570', '#7a6a4c'], toits = ['#c0603e', '#a84f38', '#cc7448'], metiers = Object.keys(METIERS); let n = 0, im = 0;
  const fac = (o = {}) => { n++; return { w: 15 + Math.floor(hasard(n) * 3) * 3, et: 1 + Math.floor(hasard(n + 20) * 2.6), mur: hasard(n + 40) > .82 ? '#c47a5c' : murs[(n * 3) % 8], matiere: hasard(n + 40) > .82 ? 'brique' : 'enduit', volet: hasard(n + 9) > .2 ? volets[n % 6] : null, toit: toits[n % 3], porte: ['#7a3a2a', '#2f5570', '#3c6b4c', '#5b2f4a'][n % 4], s: n, ...o }; };
  const rangeeZ = (x, z0, z1, ry, shops) => { let z = z0, k = 0; while (z < z1 - 12) { const o = fac(shops && k % 2 === 0 ? { boutique: metiers[im++ % 8] } : {}); o.w = Math.min(o.w, z1 - z); pose(immeuble(o), x, z + o.w / 2, ry); z += o.w; k++; } };
  const rangeeX = (z, x0, x1, ry, shops) => { let x = x0, k = 0; while (x < x1 - 12) { const o = fac(shops && k % 2 === 0 ? { boutique: metiers[im++ % 8] } : {}); o.w = Math.min(o.w, x1 - x); pose(immeuble(o), x + o.w / 2, z, ry); x += o.w; k++; } };
  rangeeZ(19, -44, 40, -PI / 2, true); rangeeZ(-19, -44, 40, PI / 2, true); rangeeZ(19, 108, 226, -PI / 2, true); rangeeZ(-19, 108, 226, PI / 2, true);
  rangeeX(-62, 19, 59, PI, true); rangeeX(-62, -59, -19, PI, true); rangeeZ(59, -150, -64, -PI / 2, true); rangeeZ(-59, -150, -64, PI / 2, true);
  rangeeX(56, 19, 170, 0, false); rangeeX(56, -170, -19, 0, false); rangeeX(92, -170, -19, PI, true); rangeeX(92, 19, 56, PI, true); rangeeX(-152, 34, 100, 0, false); rangeeX(-152, -100, -34, 0, false);
  rangeeX(236, 40, 150, 0, false); rangeeX(236, -150, -40, 0, false);
  pose(mairie(), 0, -152); pose(eglise(), -96, -190);
  // Ville au loin et collines
  for (let i = 0; i < 46; i++) { const a = (i / 46) * PI * 2, r = 270 + hasard(i) * 90, h = 24 + hasard(i + 4) * 46, x = Math.cos(a) * r, z = Math.sin(a) * r - 40; if (z > 180) continue; g.add(place(groupe(boite(22, h, 20, T('facade', ['#d9cdb8', '#c4cbd2', '#e0c4a8', '#cfd6cc'][i % 4]), 0, h / 2, 0), boite(23, 1.4, 21, '#a89c8a', 0, h, 0)), x, 0, z, 0)); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, o = maille(ico[i % 4], T('herbe', i % 2 ? '#7da356' : '#6c9850'), Math.cos(a) * 560, -34, Math.sin(a) * 560); o.scale.set(150, 80 + hasard(i) * 60, 150); o.castShadow = false; g.add(o); }
  // Mobilier : seulement là où il ne gêne ni la scène ni la caméra
  for (const s of [-1, 1]) for (let z = -40; z < 224; z += 17) { if (z > 50 && z < 100) continue; const k = Math.round(z); si(() => k % 2 ? arbre(k, .95) : lampadaire(), s * 11.6, z, k % 2 ? 0 : s > 0 ? PI : 0, 2.5); si(() => k % 3 ? banc() : k % 2 ? poubelle() : borneAuxLettres(), s * 17.2, z + 7, -s * PI / 2, 1.5); }
  for (const s of [-1, 1]) for (let z = -34; z < 220; z += 14.5) { if (z > 44 && z < 104) continue; if (hasard(z * 1.3 + s) > .3) si(() => voiture(PEINTURES[Math.floor(hasard(z + s * 5) * 7)]), s * 7, z, s * PI / 2, 5); }
  for (const s of [-1, 1]) for (let x = 40; x < 170; x += 21) { pose(arbre(x + s, .9), s * x, 59.6); pose(lampadaire(), s * (x + 10), 88.6, PI / 2); if (hasard(x * s) > .3) pose(voiture(PEINTURES[Math.floor(hasard(x + s) * 7)]), s * (x + 4), 81); }
  for (const x of [-48, -32, 32, 48]) { pose(arbre(x, 1.05), x, -140); pose(groupe(boite(5, .6, 5, '#cbbfa6', 0, .5, 0)), x, -140); } for (const x of [-46, 46]) for (const z of [-124, -106, -88]) { pose(arbre(x + z, .9), x, z); if (z === -106) pose(terrasse(x > 0 ? '#c8402f' : '#2f7a58'), x - Math.sign(x) * -3, z + 9, PI / 2); }
  for (const [x, z] of [[-27, -132], [27, -132], [-33, -78], [33, -78]]) { pose(lampadaire(), x, z, x > 0 ? PI : 0); pose(banc(), x * 1.12, z + 5, x > 0 ? -PI / 2 : PI / 2); }
  pose(groupe(cyl(8, 8.4, 1.8, T('dalles', '#dccfb5'), 0, .9, 0, 32), cyl(7.2, 7.2, .3, eau, 0, 1.75, 0, 32), cyl(1, 1.5, 5, T('dalles', '#dccfb5'), 0, 3.5, 0, 16), cyl(3.4, 2, .9, T('dalles', '#dccfb5'), 0, 6, 0, 24), cyl(3, 3, .2, eau, 0, 6.4, 0, 24), boule(.9, T('dalles', '#dccfb5'), 0, 7.2, 0)), -32, -108, 0, .3);
  pose(groupe(cyl(.3, .3, 10, metal, 0, 5, 0, 8), [['CENTRE-VILLE', 8.6, 0], ['MAIRIE', 7, .5], ['PARC', 5.4, -.4]].map(([t, y, r]) => place(groupe(doux(5, 1.2, .3, '#2f68b5', 1.6, 0, 0, .08), enseigne(t, 4.4, .9, null, '#fff', 1.6, 0, .17)), 0, y, 0, r))), 21, 58.5);
  // Parc
  g.add(plat(110, 96, T('herbe', '#85a65a'), 118, .1, 146), plat(7, 96, T('dalles', '#e6d3a8'), 92, .2, 150), plat(100, 6, T('dalles', '#e6d3a8'), 118, .19, 138), incline(cyl(17, 17, .2, eau, 122, .2, 116, 40)), incline(cyl(18.4, 18.4, .2, T('dalles', '#d9cba8'), 122, .12, 116, 40)));
  for (let i = 0; i < 44; i++) { const x = 66 + hasard(i) * 104, z = 100 + hasard(i + 60) * 92; if (Math.hypot(x - 122, z - 116) > 21 && Math.abs(x - 92) > 6 && Math.abs(z - 138) > 5) si(() => i % 3 ? arbre(i, .85 + hasard(i + 3) * .4) : buisson(i), x, z, i, i % 3 ? 5 : 2); }
  for (const z of [118, 126]) pose(banc(), 98, z, -PI / 2, .1); for (const [x, z] of [[86, 110], [98, 142]]) pose(lampadaire(), x, z);
  pose(groupe([-3, 3].map((x) => [incline(cyl(.16, .16, 9, '#d8362a', x, 4.2, 1.4, 8), -.32), incline(cyl(.16, .16, 9, '#d8362a', x, 4.2, -1.4, 8), .32)]), incline(cyl(.16, .16, 6.4, '#d8362a', 0, 8.4, 0, 8), 0, 0, PI / 2), [-1.4, 1.4].map((x) => [boite(1.6, .2, .8, '#2f68b5', x, 2, 0), boite(.06, 6.4, .06, metal, x - .7, 5.2, 0), boite(.06, 6.4, .06, metal, x + .7, 5.2, 0)])), 74, 132, .5);
  const r = fusionne(g, 70, { pas: 2.83, zones: occupes.map((o) => o.m) }); r.userData.cuit = 'ville';
  // Ce qui bouge : voitures qui roulent
  r.userData.roule = [0, 1, 2, 3].map((i) => { const v = fusionne(voiture(PEINTURES[i * 2 % 7]), 1e6); v.userData.i = i; r.add(v); return v; });
  return r;
}
// Déplace la ville sous la scène : la scène reste à l'origine et regarde vers −z
function cadre(v, lieu, choix, w, t) {
  const L = REPERES[lieu], R = L[Math.floor(choix * L.length) % L.length], h = R.h[0] + (R.h[1] - R.h[0]) * w, c = Math.cos(h), s = Math.sin(h), [x, z] = R.m;
  v.rotation.y = -h; v.position.set(-(x * c - z * s), 0, -(x * s + z * c));
  for (const o of v.userData.roule) { const i = o.userData.i, traverse = i > 1, sens = traverse ? (i === 2 ? 1 : -1) : (R.cote || 1) > 0 ? 1 : -1, p = ((t * 13 + i * 97) % 300) - 150; if (traverse) { o.position.set(sens * p, 0, 74 + sens * 4.6); o.rotation.y = sens > 0 ? PI : 0; } else { o.position.set(-4.8 * sens, 0, 74 + sens * p + (i ? 60 * sens : 0)); o.rotation.y = sens > 0 ? PI / 2 : -PI / 2; } o.visible = traverse || !!R.cote; }
  return h;
}

/* ---------- Intérieurs ---------- */
const mural = (o, x, y, z = -8.6) => place(o, x, y, z);
const cadreMur = (c, w = 2.6, h = 3.4) => groupe(boite(w, h, .3, '#6b4226', 0, 0, 0), boite(w - .5, h - .5, .34, '#f4efe2', 0, 0, .02), boite(w - 1.1, h - 1.2, .38, c, 0, 0, .03), boule(.35, '#f7e08a', w * .12, h * .12, .12));
const fenetreI = (w = 4, h = 5) => groupe(boite(w + .8, h + .8, .3, '#f7f4ec', 0, 0, 0), boite(w, h, .34, lueur('#a9d8f4', .75), 0, 0, .02), boite(w, h * .28, .36, mat('#7fae62', { emissive: C('#7fae62'), emissiveIntensity: .4 }), 0, -h * .36, .02), boite(.2, h, .5, '#f7f4ec', 0, 0, .05), boite(w, .2, .5, '#f7f4ec', 0, 0, .05), boite(w + 1.4, .3, 1, '#f7f4ec', 0, -h / 2 - .5, .4));
const rideaux = (c, w = 4, h = 5) => groupe([-1, 1].map((s) => [0, 1, 2].map((i) => cyl(.34, .4, h + 1.6, c, s * (w / 2 + .1 + i * .5), -.3, .5, 10))), incline(cyl(.1, .1, w + 4, '#8a6a3a', 0, h / 2 + .7, .55, 8), 0, 0, PI / 2));
const plante = (h = 1) => { const g = groupe(cyl(.9, .65, 1.6, '#b9693f', 0, .8, 0, 16)); for (let i = 0; i < 9; i++) { const a = i * 2.4, o = maille(ico[i % 4], T('feuilles', i % 2 ? '#4f8f45' : '#66a850'), Math.cos(a) * .6, 2.6 + hasard(i) * 2.4, Math.sin(a) * .6); o.scale.set(.6, 1.1, .6); g.add(o); } g.scale.setScalar(h); return g; };
const suspension = (c = '#e0a526') => groupe(cyl(.05, .05, 4, '#333', 0, 2.4, 0, 6), cyl(.35, 1.2, .9, c, 0, 0, 0, 20), boule(.4, lueur('#fff0c0', 1.2), 0, -.35, 0));
const livres = (w, n) => groupe(Array.from({ length: Math.floor(w / .34) }, (_, i) => { const h = 1.1 + hasard(i + n) * .6; return boite(.28, h, .9, ['#b5382c', '#2f6fb0', '#d99a2b', '#3c8a5a', '#7b4a9a', '#e6dcc4', '#2b3a52'][Math.floor(hasard(i * 3 + n) * 7)], -w / 2 + .2 + i * .34, h / 2, 0); }));
const etagere = (w, h, rem, c = '#8a5a34') => { const g = groupe(boite(w, h, .2, c, 0, h / 2, -.6), [-1, 1].map((s) => boite(.25, h, 1.4, c, s * w / 2, h / 2, 0))), n = Math.floor(h / 2.1); for (let i = 0; i <= n; i++) { g.add(boite(w, .2, 1.4, c, 0, .1 + i * (h - .2) / n, 0)); if (i < n) g.add(place(rem(w - .5, i), 0, .2 + i * (h - .2) / n, .1)); } return g; };
const tableR = (c, k = 1) => groupe(cyl(2.2, 2.2, .22, c, 0, 2.9, 0, 32), cyl(.22, .22, 2.8, '#5b3a22', 0, 1.4, 0, 10), cyl(1, 1.2, .16, '#5b3a22', 0, .1, 0, 20), k && [cyl(.7, .5, .12, '#fff', -.7, 3.1, .5, 18), cyl(.2, .16, .8, '#bfe3ee', .6, 3.4, 0, 10), place(groupe(cyl(.16, .2, .6, '#fff', 0, .3, 0, 8), boule(.26, '#e8453c', 0, .8, 0)), 0, 3, -.6)]);
const lit = (c) => groupe(doux(5.4, 1.1, 8.4, '#8a5a34', 0, .75, 0, .1), doux(5.1, .8, 8, '#fdfbf4', 0, 1.5, 0, .22), doux(5.3, .9, 5.4, c, 0, 1.6, 1.3, .24), doux(5.6, 4.6, .5, '#8a5a34', 0, 2.3, -4.2, .12), [-1.25, 1.25].map((x) => doux(2.1, .7, 1.4, '#fff', x, 2.1, -3, .24)));
function piece(mur, bas, solM, plaf, ...objets) {
  const m = T('crepi', mur), b = mat(bas), g = groupe(plat(24, 32, solM, 0, 0, 7), boite(24, 17, .5, m, 0, 8.5, -9.2), boite(.5, 17, 32, m, -12, 8.5, 7), boite(.5, 17, 32, m, 12, 8.5, 7), boite(24, .5, 32, T('crepi', plaf), 0, 17, 7), boite(24, 3.4, .3, b, 0, 1.7, -8.9), boite(.3, 3.4, 32, b, -11.7, 1.7, 7), boite(.3, 3.4, 32, b, 11.7, 1.7, 7), boite(24, .25, .5, '#f7f4ec', 0, 3.5, -8.85), boite(.5, .25, 32, '#f7f4ec', -11.65, 3.5, 7), boite(.5, .25, 32, '#f7f4ec', 11.65, 3.5, 7), boite(24, .5, .5, '#f7f4ec', 0, 16.6, -8.8));
  g.children.forEach((o) => { o.castShadow = false; }); g.add(groupe(objets)); return fusionne(g, 1e6, { pas: .93 });
}
const mg = (o) => place(o, -11.6, 0, 0, PI / 2), G = (o, y, z) => place(o, -11.6, y, z, PI / 2), D = (o, y, z) => place(o, 11.6, y, z, -PI / 2);
const bureauM = (p) => groupe(doux(9, .4, 3.6, '#6e3f22', 0, 3.1, 0, .1), boite(8.4, 2.8, .3, '#8a5230', 0, 1.5, 1.4), boite(1.6, 2.8, 3, '#7a4728', -3.4, 1.5, 0), boite(1.6, 2.8, 3, '#7a4728', 3.4, 1.5, 0), p && enseigne(p, 3.6, .8, '#e2b83a', '#1d2f6b', 0, 1.8, 1.58), cyl(.6, .7, .15, '#2b3038', 3, 3.4, -.4, 14), cyl(.08, .08, 1.5, '#e2c26a', 3, 4.1, -.4, 6), cyl(.4, .8, .7, lueur('#3f8a63', .4), 3, 5, -.4, 14), [0, 1, 2].map((i) => boite(1.5, .12, 1.1, i % 2 ? '#fff' : '#efe6cf', -2.9, 3.4 + i * .12, -.2 + i * .05)));
const drapeau = () => groupe(cyl(.12, .12, 11, '#c9a94a', 0, 5.5, 0, 8), boule(.3, '#e2c26a', 0, 11, 0), ['#2456c8', '#fff', '#d92b26'].map((c, i) => boite(.85, 5.6, .35, c, .5 + i * .8, 7.6, i * .1)));
const LIEUX = {
  estrade: () => fusionne(groupe(boite(13, 1.4, 8, T('bois', '#c98a52'), 0, .75, -1.5), boite(13.2, .3, 8.2, '#e0b070', 0, 1.42, -1.5), boite(13, .9, .1, '#2456c8', 0, .8, 2.55), enseigne('DISCOURS', 6, .95, '#f2c33a', '#1d2f6b', 0, .78, 2.62), boite(3, 1, 2, '#c98a52', -8, .5, -1.5), place(groupe(doux(2, 2.9, 1.2, '#7a3a24', 0, 1.45, 0, .08), doux(2.4, .3, 1.7, '#8f4a2e', 0, 3, .05, .08)), -4, 1.5, -.6), [-5.6, 5.6].map((x) => place(plante(.7), x, 1.5, -4.4)), [-9, 9].map((x) => groupe(cyl(.16, .2, 13, '#f7f4ec', x, 6.5, -4.6, 8))), Array.from({ length: 17 }, (_, i) => { const x = -8.6 + i * 1.075, q = (x / 9) ** 2, o = maille(new THREE.ConeGeometry(.45, .95, 3), mat(FLEURS[i % 5]), x, 10.6 + q * 2, -4.6); o.rotation.x = PI; return o; }))),
  chambre: () => piece('#a9c6e6', '#eef3f8', T('bois', '#c99a66'), '#ffffff', place(lit('#e0a43a'), 0, 0, -4), mural(groupe(fenetreI(), rideaux('#d9694a')), -7.4, 9), mural(cadreMur('#d98a5a'), 6, 10.4), place(groupe(doux(2.4, 2.4, 2, '#8a5a34', 0, 1.2, 0, .08), cyl(.3, .5, 1, '#fff', 0, 2.9, 0, 12), cyl(.6, 1, 1.1, lueur('#ffe3a0', .7), 0, 3.9, 0, 18)), 4.6, 0, -7.4), G(etagere(6, 9, livres), 0, -2), D(groupe(doux(6, 11, 2, '#b98a5a', 0, 5.5, 0, .1), boite(.1, 10, .1, '#6e4a2a', 0, 5.5, 1.05), boule(.18, '#e2c26a', -.5, 5.4, 1.1), boule(.18, '#e2c26a', .5, 5.4, 1.1)), 0, -3), incline(cyl(5.4, 5.4, .1, '#e6d3c0', 0, .06, 4, 36)), place(suspension('#7fb4d8'), 0, 12.6, 1)),
  restaurant: () => piece('#d9604a', '#5b2a22', T('damier', '#f2dcc0'), '#fff3df', [[-7.2, -4], [7.2, -4], [-7.6, 5], [7.6, 5]].map(([x, z]) => place(groupe(tableR('#fffaf0'), place(chaise('#8a5230'), 0, 0, -2.8), place(chaise('#8a5230'), 0, 0, 2.8, PI), suspension('#2f7a58').children.map((o) => { o.position.y += 11; return o; })), x, 0, z)), mural(groupe(boite(9, 2, .4, '#fff3d6', 0, 0, 0), enseigne('CHEZ LULU', 8.4, 1.7, null, '#b5382c', 0, 0, .22)), 0, 13.6), mural(groupe(boite(8, 4.2, 1.6, '#8a5230', 0, -4.2, .8), boite(8.4, .3, 2, '#3a2418', 0, -2, .9), [0, 1].map((k) => [boite(8, .2, .9, '#8a5230', 0, .8 + k * 2.2, .3), Array.from({ length: 11 }, (_, i) => groupe(cyl(.22, .22, 1, ['#3c6b4c', '#8a2f2a', '#c9a23a', '#dfe9ee'][(i + k) % 4], -3.6 + i * .72, 1.4 + k * 2.2, .3, 10), cyl(.09, .09, .5, '#ddd', -3.6 + i * .72, 2.1 + k * 2.2, .3, 8)))])), 0, 6.3), G(cadreMur('#4f8f6a'), 9, -4), D(cadreMur('#d9a33a'), 9, -4), G(groupe(fenetreI(5, 6), rideaux('#f2dcb0', 5, 6)), 8.6, 5), place(plante(1.2), -10, 0, -7), place(plante(1.2), 10, 0, -7)),
  hopital: () => piece('#cfe9e4', '#5fb0a4', T('damier', '#eef4f6'), '#ffffff', place(lit('#8fd0c8'), -7.4, 0, -3), mural(groupe(boite(7, 1.7, .4, '#2f8f83', 0, 0, 0), enseigne('URGENCES', 6.4, 1.4, null, '#fff', 0, 0, .22)), 0, 13.4), mural(groupe(boite(3, .95, .4, '#d8362a', 0, 0, 0), boite(.95, 3, .42, '#d8362a', 0, 0, 0)), 7.4, 11.5), mural(fenetreI(4.4, 5), 0, 8.8), place(groupe(cyl(.09, .09, 9, '#aab4c0', 0, 4.5, 0, 8), doux(1.1, 1.7, .3, '#d6eef2', .7, 8, 0, .08), cyl(.8, .9, .15, '#aab4c0', 0, .1, 0, 14)), -3.4, 0, -6), place(groupe(boite(2.4, 5, 1.8, '#e9eef2', 0, 2.5, 0), doux(2.8, 2, 1, '#2b3550', 0, 6.2, 0, .1), boite(2.3, 1.5, .1, '#0f2a22', 0, 6.2, .52), Array.from({ length: 11 }, (_, i) => boite(.2, i === 5 ? 1 : .1, .06, lueur('#35e07a', 1), -1 + i * .2, 6.2 + (i === 5 ? .2 : 0), .58))), 5, 0, -7), D(etagere(5, 9, (w, n) => groupe(Array.from({ length: 6 }, (_, i) => doux(.6, 1.2, .6, ['#fff', '#7fb4ea', '#e8a03a', '#d86a6a'][(i + n) % 4], -w / 2 + .5 + i * .72, .65, 0, .06))), '#dfe7ea'), 0, -2), G(groupe(boite(5, 6, .1, '#8fd0c8', 0, 6, .5), boite(5.4, .2, .3, '#aab4c0', 0, 9.2, .5)), 0, 5), boite(6, .25, 1.4, lueur('#ffffff', .9), 0, 16.5, 0), boite(6, .25, 1.4, lueur('#ffffff', .9), 0, 16.5, 7)),
  bureau: () => piece('#4f8a72', '#5b3a22', T('bois', '#b5794a'), '#f4ead2', place(bureauM('M. LE MAIRE'), 0, 0, .9), mural(groupe(boite(5, 6.2, .3, '#c9a23a', 0, 0, 0), boite(4.2, 5.4, .36, '#7a9ab0', 0, 0, .02), doux(1.5, 1.4, .3, '#f6cfae', 0, .5, .2, .06), boite(2.6, 1.9, .3, '#2f7a63', 0, -1.6, .2), cyl(.75, .8, .9, '#235c4a', 0, 1.6, .2, 16), boite(2, .16, .5, '#235c4a', 0, 1.2, .25), [-.3, 0, .3].map((x) => boule(.24, '#fff', x, .05, .4))), 0, 10.6), G(groupe(fenetreI(4.6, 6), rideaux('#a33a2e', 4.6, 6)), 8.4, -1), mural(etagere(5, 10, livres), -8, 0, -8), mural(etagere(5, 10, livres), 8, 0, -8), place(drapeau(), 4.2, 0, -7.6), boite(12, .12, 9, '#a33a2e', 0, .06, 2), boite(11, .14, 8, '#c9604a', 0, .06, 2), D(cadreMur('#d9a33a', 4, 3), 9, 0), place(plante(1.2), 10, 0, 1), place(suspension('#c9a23a'), 0, 13.4, 1)),
  salon: () => piece('#f0d3a4', '#f7f0e0', T('bois', '#bd8a58'), '#ffffff', place(groupe(doux(8.4, 1.6, 3.4, '#c8556f', 0, 1.1, 0, .25), doux(8.4, 3.4, 1.1, '#c8556f', 0, 2.6, -1.6, .25), [-4, 4].map((x) => doux(1.1, 2.6, 3.6, '#b0435c', x, 1.4, 0, .22)), [-2, 2].map((x) => doux(3.6, .8, 2.8, '#d86a83', x, 2.1, .2, .25)), incline(doux(1.6, 1.6, .5, '#f2c14e', -2.6, 3.3, -.6, .15), -.3, .2, .3)), 0, 0, -5.6), mural(groupe(fenetreI(5, 5.4), rideaux('#6f9ab0', 5, 5.4)), 6.8, 9.6), mural(cadreMur('#5f8fb5', 3, 3.8), -7.6, 11), mural(cadreMur('#7fae62', 2.4, 3), -4, 9.6), mural(cadreMur('#d98a5a', 3, 2.4), -.4, 11), G(etagere(6, 10, livres), 0, -2), D(groupe(boite(7, 1.8, 2, '#6e4a2a', 0, .9, .4), doux(5.6, 3.4, .3, '#15171c', 0, 4, .4, .08), boite(5.2, 3, .1, lueur('#2a4a6a', .5), 0, 4, .58)), 0, 1), boite(12, .12, 8, '#7fa8a0', 0, .06, 2.4), boite(10.6, .14, 6.6, '#dfe6d6', 0, .06, 2.4), place(plante(1.3), -9.6, 0, -7), place(groupe(cyl(.12, .12, 8, metal, 0, 4, 0, 8), cyl(.8, 1.4, 1.6, lueur('#ffe3a8', .8), 0, 8.2, 0, 20), cyl(.9, 1, .16, metal, 0, .1, 0, 16)), 5.8, 0, -6.6)),
  ecole: () => piece('#f3e6bc', '#5f9ac0', T('bois', '#d6b27c'), '#ffffff', mural(groupe(boite(13, 6, .4, '#8a5a34', 0, 0, 0), boite(12.4, 5.4, .44, '#2b5e48', 0, 0, .02), enseigne('LEÇON DU JOUR', 8, 1.3, null, '#f4f7f2', 0, 1.6, .26), enseigne('2 + 2 = 5', 5, 1.2, null, '#f4f7f2', -2, -.4, .26), boite(13, .25, .8, '#8a5a34', 0, -3.1, .4), boite(.6, .16, .2, '#fff', 2, -2.9, .5)), 0, 9.6), [[-7, 1], [7, 1], [-7, 7], [7, 7]].map(([x, z]) => place(groupe(doux(4, .25, 2.2, '#d9a867', 0, 2.5, 0, .06), [-1.7, 1.7].map((q) => boite(.18, 2.4, 1.8, metal, q, 1.2, 0)), place(chaise('#d8703a'), 0, 0, 2), boite(1, .12, 1.3, FLEURS[Math.abs(x + z) % 5], -.8, 2.7, 0), boite(.8, .06, 1.1, '#fff', .8, 2.67, 0)), x, 0, z)), place(bureauM(), -6.4, 0, -5.4, .2, .7), G(fenetreI(5, 5.4), 9, 0), G(fenetreI(5, 5.4), 9, 8), D(etagere(7, 7, livres), 0, -3), D(groupe(boite(5, 3.6, .2, '#e6d3a8', 0, 0, 0), boite(4.6, 3.2, .24, '#8fc4dc', 0, 0, 0), [[-1, .3], [.8, .5], [.3, -.8]].map(([x, y]) => doux(1.2, .8, .3, '#7fae62', x, y, 0, .1))), 10, 5), place(groupe(cyl(.9, 1, .3, '#8a5a34', 0, .15, 0, 16), cyl(.1, .1, 2, metal, 0, 1.2, 0, 8), boule(1.1, '#4a90c8', 0, 2.8, 0), boule(.6, '#7fae62', .55, 3.1, .5)), 8.6, 0, -6.6)),
  magasin: () => piece('#dceef4', '#d8493a', T('damier', '#f1f3f5'), '#ffffff', mural(groupe(boite(11, 2.2, .5, '#d8362a', 0, 0, 0), enseigne('SUPER PRIX', 10, 1.9, null, '#fff', 0, 0, .27)), 0, 13.8), [-7.6, 0, 7.6].map((x, k) => place(etagere(6.6, 9.4, (w, n) => groupe(Array.from({ length: 7 }, (_, i) => (i + n + k) % 3 ? doux(.68, 1.3, .8, ['#d8362a', '#f2c14e', '#4f9a5a', '#2f68b5', '#e07aa0'][(i * 2 + n + k) % 5], -w / 2 + .5 + i * .86, .68, 0, .06) : cyl(.34, .34, 1.2, ['#f0efe9', '#e0a526', '#8fc4dc'][(i + n) % 3], -w / 2 + .5 + i * .86, .6, 0, 14))), '#e9edf0'), x, 0, -7.8)), G(etagere(9, 9, (w, n) => groupe(Array.from({ length: 9 }, (_, i) => boule(.46, ['#d8362a', '#f2a02e', '#7fbf3f', '#f7d63b'][n % 4], -w / 2 + .5 + i * .95, .46, .1))), '#c99a66'), 0, 1), D(groupe(doux(9, 9, 2, '#e4eaee', 0, 4.5, 0, .1), [-2.2, 2.2].map((x) => [boite(4, 7.6, .1, lueur('#cfeaf6', .5), x, 4.8, 1.02), [0, 1, 2].map((j) => Array.from({ length: 5 }, (_, i) => boite(.5, 1.1, .3, ['#fff', '#2f68b5', '#e07aa0'][(i + j) % 3], x - 1.4 + i * .7, 2.2 + j * 2.4, 1.15)))])), 0, 1), [-4, 4].map((x) => boite(1.2, .25, 12, lueur('#ffffff', .9), x, 16.5, 2)), place(groupe(boite(2.6, 1.8, 3.6, mat('#b9c2ca', { metalness: .6, roughness: .35 }), 0, 2.6, 0), boite(2.8, .16, .2, '#d8362a', 0, 3.7, 2), [-1, 1].map((x) => [-1.4, 1.4].map((z) => [boule(.25, '#222', x, .25, z), boite(.1, 1.6, .1, metal, x, 1.1, z)]))), 8.2, 0, 2.6, .5)),
  boulangerie: () => piece('#f2dcb4', '#8a4a28', T('damier', '#f4e2c4'), '#fff8ea', place(groupe(doux(14, 3.4, 2.6, '#8a4a28', 0, 1.7, 0, .1), boite(14.4, .25, 3, '#f0e2c6', 0, 3.5, 0), boite(13.6, 1.7, .08, verre, 0, 4.5, 1.3), Array.from({ length: 12 }, (_, i) => i % 3 ? boule(.5, i % 2 ? '#dc9a48' : '#c9803a', -6 + i * 1.1, 4, .3) : groupe(cyl(.55, .55, .6, ['#f28ab2', '#fff', '#7a3b1e'][i % 9 / 3 | 0], -6 + i * 1.1, 3.95, .3, 16), boule(.16, '#d8362a', -6 + i * 1.1, 4.4, .3)))), 0, 0, -3.6), mural(groupe([0, 1, 2].map((k) => [boite(15, .2, 1.5, '#8a5a34', 0, k * 2.5, .6), Array.from({ length: 14 }, (_, i) => k === 1 ? doux(1, .75, 1, '#c9803a', -6.8 + i * 1.05, .5 + k * 2.5, .6, .25) : incline(doux(.45, 2.1, .45, i % 2 ? '#d99a4a' : '#c98436', -6.8 + i * 1.05, 1.15 + k * 2.5, .5, .18), -.2))])), 0, 5.8), mural(groupe(boite(9, 1.8, .4, '#7a3b1e', 0, 0, 0), enseigne('AU BON PAIN CHAUD', 8.4, 1.4, null, '#fff', 0, 0, .22)), 0, 14.6), G(groupe(fenetreI(6, 7)), 8, 3), D(cadreMur('#e0a526', 3.4, 4), 9.4, 0), [-4.5, 0, 4.5].map((x) => place(suspension('#7a3b1e'), x, 11.6, -3)), place(plante(1.1), 10, 0, 1)),
  tribunal: () => piece('#e2d2b4', '#6e4426', T('bois', '#a8683c'), '#f7eeda', place(groupe(boite(16, 1.2, 5, '#7a4728', 0, .6, 0), doux(12, 4.6, 1.2, '#8a5230', 0, 3.4, 1.4, .1), boite(12.6, .3, 1.8, '#5b3018', 0, 5.8, 1.3), [-4, 0, 4].map((x) => [boite(3.2, 3, .14, '#6e3f22', x, 3.4, 2.04), doux(2.4, 5, .6, '#8f2f33', x, 6, -1.4, .15)]), incline(cyl(.32, .32, .9, '#5b3018', 3, 6.3, 1.4, 12), 0, 0, PI / 2), cyl(.07, .07, 1.2, '#5b3018', 3, 6.1, 1.9, 6)), 0, 0, -6.6), mural(groupe(boite(.3, 5, .3, '#c9a23a', 0, 0, .3), boite(5.4, .25, .25, '#c9a23a', 0, 2, .3), [-2.5, 2.5].map((x) => [cyl(1, .5, .4, '#c9a23a', x, -.4, .6, 18), boite(.06, 2.4, .06, '#c9a23a', x - .5, .8, .6), boite(.06, 2.4, .06, '#c9a23a', x + .5, .8, .6)])), 0, 12.6), [-1, 1].map((s) => [0, 1].map((k) => place(groupe(boite(6, .4, 1.6, '#8a5230', 0, 1.8, 0), boite(6, 2.4, .3, '#8a5230', 0, 3, -.8), boite(.3, 1.8, 1.6, '#6e3f22', -2.7, .9, 0), boite(.3, 1.8, 1.6, '#6e3f22', 2.7, .9, 0)), s * 8, 0, 3 + k * 4, PI))), G(fenetreI(4, 8), 9.6, -1), D(fenetreI(4, 8), 9.6, -1), place(drapeau(), -8.6, 0, -7.4), boite(4, .12, 24, '#a33a2e', 0, .06, 8)),
  prison: () => piece('#9aa0a8', '#6d737c', T('dalles', '#a7aab0'), '#8b9098', Array.from({ length: 22 }, (_, i) => cyl(.16, .16, 13, metal, -11 + i * 1.05, 6.5, -4.4, 8)), boite(23, .5, .5, metal, 0, 4.4, -4.4), boite(23, .5, .5, metal, 0, 12.8, -4.4), [-6.5, 6.5].map((x) => mural(groupe(boite(4.4, 3, .3, '#5c626b', 0, 0, 0), boite(4, 2.6, .34, lueur('#cfeaf6', 1), 0, 0, .02), [-1.4, -.5, .5, 1.4].map((q) => boite(.2, 2.8, .5, metal, q, 0, .1))), x, 12)), [-1, 1].map((s) => place(groupe([1.8, 6.4].map((y) => [boite(7, .3, 3, metal, 0, y, 0), doux(6.8, .6, 2.8, '#c9cdd2', 0, y + .45, 0, .15), doux(1.6, .5, 2, '#fff', -2.4, y + .9, 0, .15)]), [-3.3, 3.3].map((x) => boite(.2, 8, .2, metal, x, 4, 1.3))), s * 7, 0, -6.9)), mural(groupe(boite(5, 1.5, .3, '#e0a526', 0, 0, 0), enseigne('PRISON', 4.4, 1.2, null, '#23262c', 0, 0, .17)), 0, 14.4, -4.2), [-4, 4].map((x) => boite(5, .25, 1.4, lueur('#f4fbff', .9), x, 16.6, 2)), G(groupe(boite(5, 9, .4, '#5c626b', 0, 4.5, 0), boite(2, 1.2, .5, '#23262c', 0, 7, 0)), 0, 3)),
};
const DEHORS = { 'feu rouge': 1, rue: 1, place: 1, estrade: 1, horizon: 1, parc: 1 };

/* ---------- Ciel peint sur un dôme : dégradé et nuages par bruit ---------- */
function ciel(haut, bas, nuage, force) {
  const W = 1024, H = 512, t = toile(W, H, (g) => {
    const im = g.createImageData(W, H), h = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, a = new THREE.Color(haut), b = new THREE.Color(bas), n = new THREE.Color(nuage), rgb = (c) => [c.r, c.g, c.b].map((v) => 255 * Math.pow(v, 1 / 2.2)), A = rgb(a), B = rgb(b), N = rgb(n);
    const br = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v), m = (k) => ((k % p) + p) % p; return (h(m(i), j) * (1 - s) + h(m(i + 1), j) * s) * (1 - q) + (h(m(i), j + 1) * (1 - s) + h(m(i + 1), j + 1) * s) * q; };
    for (let y = 0; y < H; y++) { const e = Math.max(0, 1 - y / (H * .5)), k = Math.pow(e, .62); for (let x = 0; x < W; x++) { let f = 0, am = .5, p = 14; const yy = y / H * 22 / (.35 + e); for (let o = 0; o < 5; o++) { f += am * br(x / W * p, yy * p / 14, p); p *= 2; am *= .5; } let c = Math.max(0, Math.min(1, (f - (.56 - force * .16)) * 5.2)) * Math.min(1, e * 7) * (.55 + force * .4); const i = (y * W + x) * 4, om = .8 + .2 * Math.min(1, (f - .45) * 4); for (let q = 0; q < 3; q++) im.data[i + q] = (B[q] + (A[q] - B[q]) * k) * (1 - c) + N[q] * om * c; im.data[i + 3] = 255; } }
    g.putImageData(im, 0, 0);
  }); t.wrapS = THREE.RepeatWrapping; return t;
}
const dome = new THREE.Mesh(new THREE.SphereGeometry(760, 40, 24), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -1;
// Données de lumière : lumiere/lumiere.json (place et nombre de points de chaque lieu, mesures compressées)
let donnees = null;
const pret = (async () => { const base = (document.currentScript?.src || location.href).replace(/[^/]*$/, ''), r = await fetch(base + 'lumiere/lumiere.json'); if (!r.ok) return; const j = await r.json(), b = Uint8Array.from(atob(j.donnees), (c) => c.charCodeAt(0)); donnees = { j: j.lieux, b: await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() }; })().catch((e) => console.warn('lumière absente', e));
function eclaire(g, nom) {
  if (!donnees || g.userData.eclaire) return; g.userData.eclaire = true; const e = donnees.j[nom]; if (!e) return; let o = e.debut, k = 0;
  for (const m of g.children) { if (!m.isMesh) continue; const n = e.n[k++]; if (n === undefined) return; if (m.geometry.attributes.position.count === n) { m.geometry.setAttribute('cuit', new THREE.BufferAttribute(new Uint8Array(donnees.b, o, n * 4), 4, true)); m.geometry.setAttribute('cuitL', new THREE.BufferAttribute(new Uint8Array(donnees.b, o + n * 4, n), 1, true)); } else console.warn('lumière ignorée', nom, k); o += n * 5; }
}
return { LUM, pret, eclaire, fusionne, ville, cadre, LIEUX, DEHORS, REPERES, ciel, dome, nuit: { vitre, lampe, interne }, voiture: (c) => fusionne(voiture(c), 1e6), lit, chaise, arbre, banc, T };
};
