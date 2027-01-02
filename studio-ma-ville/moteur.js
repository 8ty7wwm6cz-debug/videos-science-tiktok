// Moteur 3D « Dans ma ville » : dessine n'importe quel instant t d'une histoire.
// Le rendu ne dépend que de t, donc l'aperçu et l'export donnent la même image.
{
const C = (h) => new THREE.Color(h);
THREE.ColorManagement.legacyMode = false;
const mats = {}, geos = {};
const mat = (c, o = {}) => mats[c + JSON.stringify(o)] ||= new THREE.MeshStandardMaterial({ color: C(c), roughness: .7, ...o });
const lueur = (c, i = 1) => mat(c, { emissive: C(c), emissiveIntensity: i });
function maille(g, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o;
}
const M = (c) => typeof c === 'string' ? mat(c) : c;
const boite = (w, h, d, c, x, y, z) => maille(geos[`b${w},${h},${d}`] ||= new THREE.BoxGeometry(w, h, d), M(c), x, y, z);
const cyl = (r1, r2, h, c, x, y, z, n = 24) => maille(geos[`c${r1},${r2},${h},${n}`] ||= new THREE.CylinderGeometry(r1, r2, h, n), M(c), x, y, z);
const boule = (r, c, x, y, z) => maille(geos['s' + r] ||= new THREE.SphereGeometry(r, 20, 14), M(c), x, y, z);
const tore = (r, e, c, x, y, z) => maille(geos[`t${r},${e}`] ||= new THREE.TorusGeometry(r, e, 10, 28), M(c), x, y, z);
// Boîte aux bords adoucis, pour les personnages
function doux(w, h, d, c, x, y, z, r = .09) {
  const k = `r${w},${h},${d},${r}`;
  if (!geos[k]) {
    const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r;
    s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelSize: r, bevelThickness: r, bevelSegments: 3 });
    g.translate(0, 0, -d / 2 + r); geos[k] = g;
  }
  return maille(geos[k], M(c), x, y, z);
}
const groupe = (...e) => { const g = new THREE.Group(); e.flat(9).forEach((o) => o && g.add(o)); return g; };
const place = (o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); return o; };
function toile(w, h, dessin) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; dessin(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
}
const POLICE = 'Poppins, "Arial Black", sans-serif';
function enseigne(txt, w, h, fond, encre, x, y, z) {
  const t = toile(512, Math.round(512 * h / w), (g, W, H) => {
    if (fond) { g.fillStyle = fond; g.fillRect(0, 0, W, H); }
    g.fillStyle = encre; g.textAlign = 'center'; g.textBaseline = 'middle';
    let s = H * .62; g.font = `800 ${s}px ${POLICE}`;
    const l = g.measureText(txt).width; if (l > W * .9) { s *= W * .9 / l; g.font = `800 ${s}px ${POLICE}`; }
    g.fillText(txt, W / 2, H / 2 + s * .05);
  });
  const o = maille(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: !fond, roughness: .8 }), x, y, z);
  o.castShadow = false; return o;
}
const hasard = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- Visages ---------- */
const visages = {};
function visage(air, bouche) {
  const k = air + bouche;
  return visages[k] ||= toile(256, 256, (g) => {
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#191414'; g.lineWidth = 9;
    const oeil = (x, r, p) => {
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x, 98, r, 0, 7); g.fill(); g.lineWidth = 6; g.stroke();
      g.fillStyle = '#191414'; g.beginPath(); g.arc(x, 98, p, 0, 7); g.fill();
    };
    const point = (x) => { g.fillStyle = '#191414'; g.beginPath(); g.ellipse(x, 100, 13, 21, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 4, 91, 5, 0, 7); g.fill(); };
    const trait = (...p) => { g.lineWidth = 9; g.beginPath(); g.moveTo(p[0], p[1]); p.length === 4 ? g.lineTo(p[2], p[3]) : g.quadraticCurveTo(...p.slice(2)); g.stroke(); };
    if (air === 'choqué') { oeil(82, 30, 9); oeil(174, 30, 9); trait(58, 48, 98, 40); trait(158, 40, 198, 48); }
    else if (air === 'inquiet') { oeil(82, 25, 10); oeil(174, 25, 10); trait(56, 66, 100, 50); trait(156, 50, 200, 66); }
    else if (air === 'fâché') { point(84); point(172); trait(56, 54, 106, 74); trait(150, 74, 200, 54); }
    else if (air === 'clin') { point(84); trait(152, 104, 174, 86, 196, 104); }
    else if (air === 'rire') { trait(62, 108, 84, 78, 106, 108); trait(150, 108, 172, 78, 194, 108); }
    else if (air === 'dort') { trait(62, 98, 84, 116, 106, 98); trait(150, 98, 172, 116, 194, 98); }
    else if (air === 'blasé') { point(84); point(172); g.lineWidth = 12; g.beginPath(); g.moveTo(62, 84); g.lineTo(108, 84); g.moveTo(148, 84); g.lineTo(194, 84); g.stroke(); }
    else { point(84); point(172); }
    g.fillStyle = '#7b1e2b'; g.lineWidth = 8;
    const ovale = (w, h) => { g.beginPath(); g.ellipse(128, 176, w, h, 0, 0, 7); g.fill(); g.stroke(); };
    if (bouche) ovale(air === 'choqué' ? 24 : 27, air === 'choqué' ? 30 : 18);
    else if (air === 'choqué') ovale(15, 19);
    else if (air === 'inquiet') { g.beginPath(); g.moveTo(92, 180); g.quadraticCurveTo(104, 164, 116, 178); g.quadraticCurveTo(128, 192, 140, 178); g.quadraticCurveTo(152, 164, 164, 180); g.stroke(); }
    else if (air === 'fâché') trait(98, 184, 128, 166, 158, 184);
    else if (air === 'rire') { g.beginPath(); g.moveTo(84, 158); g.lineTo(172, 158); g.quadraticCurveTo(166, 206, 128, 206); g.quadraticCurveTo(90, 206, 84, 158); g.fill(); g.stroke(); }
    else if (air === 'blasé' || air === 'dort') trait(108, 176, 148, 176);
    else trait(94, 164, 128, 194, 162, 164);
  });
}

/* ---------- Personnages ---------- */
function coiffure(p) {
  const c = p.cheveux || '#2a1b14', g = groupe();
  const calotte = () => g.add(doux(1.36, .42, 1.36, c, 0, 1.12, -.02), doux(1.36, .85, .3, c, 0, .78, -.58));
  switch (p.coiffure) {
    case 'chauve': break;
    case 'courte': calotte(); g.add(doux(1.1, .26, .3, c, -.08, 1.05, .6)); break;
    case 'pics': calotte(); for (let i = 0; i < 9; i++) { const k = maille(geos.pic ||= new THREE.ConeGeometry(.24, .75, 8), M(c), (i % 3 - 1) * .42, 1.5, (Math.floor(i / 3) - 1) * .42); k.rotation.set((Math.floor(i / 3) - 1) * .35, 0, -(i % 3 - 1) * .4); g.add(k); } break;
    case 'longue': calotte(); g.add(doux(1.5, 1.7, .4, c, 0, .35, -.6), doux(.24, 1.3, .9, c, -.72, .5, -.2), doux(.24, 1.3, .9, c, .72, .5, -.2), doux(1.1, .24, .26, c, 0, 1.06, .6)); break;
    case 'bigoudis': calotte(); for (let i = 0; i < 9; i++) { const r = cyl(.23, .23, .5, i % 2 ? '#ff7fb0' : c, (i % 3 - 1) * .45, 1.42 - Math.abs(i % 3 - 1) * .08, (Math.floor(i / 3) - 1) * .45); r.rotation.z = Math.PI / 2; g.add(r); } break;
    case 'afro': for (let i = 0; i < 14; i++) g.add(boule(.46, c, Math.cos(i * 2.4) * .55, 1.1 + hasard(i) * .5, Math.sin(i * 2.4) * .5 - .15)); break;
    case 'chignon': calotte(); g.add(boule(.5, c, 0, 1.65, -.2), boule(.34, c, 0, 2.2, -.2)); break;
  }
  return g;
}
function chapeau(type, logo) {
  const g = groupe();
  switch (type) {
    case 'casquette': g.add(doux(1.4, .5, 1.4, '#e8402a', 0, 1.22, 0), doux(1.2, .12, .7, '#c22f1c', 0, 1.06, .95), enseigne(logo || 'EXPRESS', .8, .32, null, '#fff', 0, 1.3, .8)); break;
    case 'maire': g.add(cyl(.98, .98, .12, '#1d4d3c', 0, 1.2, 0), cyl(.62, .7, .75, '#1d4d3c', 0, 1.6, 0), cyl(.72, .72, .18, '#f2b632', 0, 1.36, 0)); break;
    case 'pompier': g.add(cyl(.62, .8, .55, '#d92b26', 0, 1.36, 0), cyl(1, 1, .1, '#d92b26', 0, 1.1, 0), doux(.4, .5, .1, '#f7c93b', 0, 1.36, .72)); break;
    case 'police': g.add(cyl(.86, .7, .34, '#1a2b5e', 0, 1.34, 0), doux(1.1, .1, .6, '#0d1630', 0, 1.12, .75), boule(.14, '#f7c93b', 0, 1.36, .82)); break;
    case 'chantier': g.add(boule(.86, '#ffc21a', 0, 1.12, 0), cyl(1.02, 1.02, .08, '#ffc21a', 0, 1.2, .1)); break;
    case 'docteur': { const r = tore(.7, .05, '#c9d2da', 0, 1.08, 0); r.rotation.x = Math.PI / 2; g.add(r, cyl(.26, .26, .08, mat('#dfe9f0', { metalness: .8, roughness: .2 }), 0, 1.2, .74)); g.children[1].rotation.x = Math.PI / 2; break; }
    case 'serviette': g.add(boule(.42, '#fff', -.3, 1.3, .1), boule(.5, '#fff', .15, 1.45, 0), boule(.36, '#fff', .45, 1.25, .25), boule(.3, '#fff', .05, 1.85, 0)); break;
    case 'caisse': g.add(doux(1.4, .26, 1.4, '#e8402a', 0, 1.24, 0), enseigne('CAISSE', .9, .3, '#fff', '#e8402a', 0, 1.3, .74)); break;
    case 'couronne': g.add(cyl(.72, .68, .4, '#f7c93b', 0, 1.35, 0)); for (let i = 0; i < 6; i++) g.add(boule(.13, '#e8402a', Math.cos(i * 1.05) * .68, 1.65, Math.sin(i * 1.05) * .68)); break;
  }
  return g;
}
function perso(p) {
  const g = new THREE.Group(), peau = p.peau || '#f3c29b', haut = p.haut || '#f7a823', bas = p.bas || '#33507d';
  const j = {}, nu = p.tenue === 'serviette';
  const pivot = (x, y) => { const q = new THREE.Group(); q.position.set(x, y, 0); return q; };
  j.corps = new THREE.Group(); g.add(j.corps);
  j.tronc = pivot(0, 2); j.corps.add(j.tronc);
  j.tronc.add(doux(2, 2, 1, nu ? peau : haut, 0, 1, 0));
  if (nu) j.tronc.add(doux(2.16, 2.1, 1.2, '#4fb8e8', 0, -.45, 0), boite(2.2, .14, 1.24, '#fff', 0, -1.2, 0), boite(2.2, .14, 1.24, '#fff', 0, .35, 0));
  if (p.tenue === 'livreur') j.tronc.add(doux(1.1, .5, .12, '#fff', 0, .55, .5), boite(.16, 1.2, .04, '#fff', -.3, 1.4, .5), boite(.16, 1.2, .04, '#fff', .3, 1.4, .5), enseigne('COLIS', 1, .42, null, '#e8402a', 0, .55, .575));
  if (p.tenue === 'maire') {
    const e = boite(.42, 2.6, .05, '#fff', 0, 1, .5); e.rotation.z = .72;
    const b = boite(.15, 2.6, .055, '#2456c8', -.1, .9, .5), r = boite(.15, 2.6, .055, '#d92b26', .1, 1.1, .5); b.rotation.z = r.rotation.z = .72;
    j.tronc.add(e, b, r, boite(.4, .32, .12, '#f2b632', 0, 1.78, .54)); const c = boite(.34, 3.1, .08, '#f2b632', 0, .2, .57); j.tronc.add(c);
  }
  if (p.tenue === 'blouse') j.tronc.add(boite(.06, 2, .02, '#b9c6d2', 0, 1, .505), doux(.45, .45, .08, '#dce6ee', .5, 1.3, .5), boite(.08, .3, .06, '#e8402a', .5, 1.3, .54), boite(.3, .08, .06, '#e8402a', .5, 1.3, .54), doux(2.08, .8, 1.06, haut, 0, -.3, 0));
  if (p.tenue === 'salopette') j.tronc.add(doux(1.5, 1.2, .14, bas, 0, .6, .48), boite(.22, 1, .06, bas, -.55, 1.5, .5), boite(.22, 1, .06, bas, .55, 1.5, .5), boule(.09, '#f7c93b', -.55, 1.1, .57), boule(.09, '#f7c93b', .55, 1.1, .57));
  if (p.tenue === 'uniforme') j.tronc.add(boite(2.04, .2, 1.04, '#f4e04d', 0, .55, 0), boite(2.04, .1, 1.04, '#e9eef2', 0, .8, 0));
  if (p.tenue === 'robe') { j.tronc.add(cyl(1.02, 1.4, 1.3, haut, 0, -.25, 0)); for (let i = 0; i < 5; i++) j.tronc.add(boule(.12, '#fff', (i % 3 - 1) * .55, .5 + (i % 2) * .8, .47)); }
  for (const [n, x] of [['jg', -.5], ['jd', .5]]) {
    j[n] = pivot(x, 2); j[n].add(doux(.98, 1.7, .98, nu ? peau : bas, 0, -.8, 0), doux(1, .42, 1.16, nu ? peau : (p.chaussures || '#fff'), 0, -1.8, .07)); j.corps.add(j[n]);
  }
  for (const [n, x] of [['bg', -1.5], ['bd', 1.5]]) {
    j[n] = pivot(x, 1.75); j[n].add(doux(.96, 1.35, .96, nu || p.manches === 'courtes' ? peau : haut, 0, -.45, 0), doux(.94, .62, .94, peau, 0, -1.42, 0)); j.tronc.add(j[n]);
  }
  j.tete = pivot(0, 2.05); j.tronc.add(j.tete);
  j.tete.add(doux(1.26, 1.2, 1.26, peau, 0, .62, 0, .16));
  j.face = maille(geos.face ||= new THREE.PlaneGeometry(1.12, 1.12), new THREE.MeshStandardMaterial({ map: visage('content', 0), transparent: true, roughness: .8 }), 0, .6, .636);
  j.face.castShadow = false; j.tete.add(j.face, coiffure(p), chapeau(p.chapeau, p.logo));
  // moustache: true, ou un nombre = sa longueur de chaque côté (1 = largeur du visage, 4 = géante)
  if (typeof p.moustache === 'number') j.tete.add(place(groupe(Array.from({ length: Math.ceil(p.moustache * 7) }, (_, i) => { const x = .14 + i * .15, q = i / Math.ceil(p.moustache * 7); return [-1, 1].map((c) => boule(.2 * (1 - q * .55), p.cheveux || '#333', c * x, Math.sin(q * 3.4) * -.16 * p.moustache * .5 + q * q * p.moustache * .5, q * .3)); })), 0, .42, .7));
  else if (p.moustache) j.tete.add(place(groupe(boule(.17, p.cheveux || '#333', -.16, 0, 0), boule(.17, p.cheveux || '#333', .16, 0, 0), boule(.11, p.cheveux || '#333', -.38, .06, 0), boule(.11, p.cheveux || '#333', .38, .06, 0)), 0, .42, .68));
  if (p.lunettes) { const n = '#3a2a55'; j.tete.add(tore(.24, .035, n, -.2, .74, .68), tore(.24, .035, n, .2, .74, .68)); }
  g.userData.j = j; return g;
}
function pose(g, a, u, i) {
  const j = g.userData.j, s = Math.sin, base = g.userData.base;
  for (const k of ['jg', 'jd', 'bg', 'bd', 'tete', 'tronc', 'corps']) j[k].rotation.set(0, 0, 0);
  j.corps.position.set(0, 0, 0); g.position.copy(base.p); g.rotation.y = base.ry;
  const f = a.fait || 'attend', w = u * 2 + i;
  j.tronc.rotation.z = s(w * 1.3) * .015; j.bg.rotation.z = -.06; j.bd.rotation.z = .06; j.tete.rotation.z = s(w) * .04;
  let bouche = 0;
  if (f === 'parle' || f === 'crie' || f === 'téléphone') bouche = s(u * 23) + s(u * 13.7) > -.1 ? 1 : 0;
  if (f === 'parle') { j.bd.rotation.x = -1 + s(u * 7) * .35; j.bg.rotation.x = -.5 + s(u * 6 + 1) * .3; j.tete.rotation.x = s(u * 9) * .06; }
  if (f === 'crie') { j.bg.rotation.z = -2.5 + s(u * 18) * .15; j.bd.rotation.z = 2.5 - s(u * 18) * .15; j.tete.rotation.x = -.18; j.corps.position.y = Math.abs(s(u * 11)) * .22; }
  if (f === 'téléphone') { j.bd.rotation.set(-2.35, 0, -.3); j.bg.rotation.x = -.4 + s(u * 5) * .2; j.tete.rotation.z = -.12; }
  if (f === 'marche' || f === 'court') {
    const v = f === 'court' ? 15 : 8, q = f === 'court' ? 1.15 : .6;
    j.jg.rotation.x = s(u * v) * q; j.jd.rotation.x = -s(u * v) * q; j.bg.rotation.x = -s(u * v) * q; j.bd.rotation.x = s(u * v) * q;
    j.corps.position.y = Math.abs(s(u * v)) * .22; if (f === 'court') j.corps.rotation.x = .2;
    const vit = (f === 'court' ? 5 : 2.2) * (u - (g.userData.d || 1.5) / 2);
    g.position.x += Math.sin(base.ry) * vit; g.position.z += Math.cos(base.ry) * vit * .6;
  }
  if (f === 'saute') { const h = Math.abs(s(u * 7)); j.corps.position.y = h * 1.2; j.bg.rotation.z = -2.4 * h - .2; j.bd.rotation.z = 2.4 * h + .2; }
  if (f === 'salue') { j.bd.rotation.z = 2.6 + s(u * 13) * .35; }
  if (f === 'applaudit') { const h = s(u * 21 + i * 2) * .22; j.bg.rotation.set(-1.45, 0, 0); j.bd.rotation.set(-1.45, 0, 0); j.bg.rotation.y = -.5 + h; j.bd.rotation.y = .5 - h; j.corps.position.y = Math.abs(s(u * 10 + i)) * .12; }
  if (f === 'tremble') { j.corps.position.x = s(u * 55) * .05; j.bg.rotation.x = j.bd.rotation.x = -1.1; j.bg.rotation.z = .25; j.bd.rotation.z = -.25; }
  if (f === 'pointe') { j.bd.rotation.x = -1.65; j.bd.rotation.z = .1 + s(u * 10) * .04; }
  if (f === 'regarde en haut') { j.tete.rotation.x = -.55; j.bg.rotation.x = j.bd.rotation.x = -.15; }
  if (f === 'assis') { j.jg.rotation.x = j.jd.rotation.x = -1.5; j.corps.position.y = -.35; j.bg.rotation.x = j.bd.rotation.x = -.7; bouche = a.parle ? (s(u * 23) > 0 ? 1 : 0) : 0; }
  if (f === 'couché') { j.corps.rotation.x = -Math.PI / 2; j.corps.position.set(0, 1.5, 2.4); }
  if (f === 'tombe') { const k = Math.min(1, u * 2.2); j.corps.rotation.x = -k * k * 1.5; j.corps.position.y = k * .5; j.bg.rotation.z = -1.6; j.bd.rotation.z = 1.6; }
  if (f === 'se cache') { j.jg.rotation.x = j.jd.rotation.x = -1.2; j.corps.position.y = -1.1; j.bg.rotation.set(-2.7, 0, .3); j.bd.rotation.set(-2.7, 0, -.3); }
  if (f === 'lit') { j.bg.rotation.set(-1.2, 0, .25); j.bd.rotation.set(-1.2, 0, -.25); j.tete.rotation.x = .2; }
  if (f === 'porte') { j.bg.rotation.x = j.bd.rotation.x = -1.35; }
  if (f === 'danse') { j.tronc.rotation.z = s(u * 9) * .2; j.bg.rotation.z = -1.5 + s(u * 9) * 1; j.bd.rotation.z = 1.5 + s(u * 9) * 1; j.corps.position.y = Math.abs(s(u * 9)) * .3; }
  j.face.material.map = visage(a.air || 'content', bouche);
}

/* ---------- Décor : voir ville.js ---------- */
const VILLE = MaVilleDecor({ C, mat, lueur, maille, boite, cyl, boule, tore, doux, groupe, place, toile, enseigne, hasard });
const LIEUX = VILLE.LIEUX, lit = VILLE.lit, voiture = VILLE.voiture;

/* ---------- Objets et effets ---------- */
function meteorite() {
  const geo = new THREE.IcosahedronGeometry(5, 4), p = geo.attributes.position, v = new THREE.Vector3(), cr = [[1, .3, .8], [-.7, .5, .7], [.1, -.6, .9], [-.3, .9, .4], [.8, -.4, .5], [-.9, -.3, .4]].map((q) => new THREE.Vector3(...q).normalize());
  const col = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize(); let r = 5 + Math.sin(v.x * 7 + v.y * 4) * .22 + Math.sin(v.z * 9) * .16, c = C('#8a5a48');
    for (const q of cr) { const d = v.angleTo(q); if (d < .34) { r -= .7 * (1 - d / .34); c = C('#5b3834'); } else if (d < .42) r += .16; }
    v.multiplyScalar(r); p.setXYZ(i, v.x, v.y, v.z); col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const g = groupe(maille(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true, emissive: C('#ff4a10'), emissiveIntensity: .09 })));
  const flammes = groupe(); for (let i = 0; i < 26; i++) { const b = boule(1.5, new THREE.MeshBasicMaterial({ color: ['#ff5a1a', '#ff9a1f', '#ffd84a'][i % 3], transparent: true, opacity: .85 }), 0, 0, 0); b.castShadow = false; flammes.add(b); }
  g.add(flammes, place(groupe(boite(3, 1.9, .12, '#fff', 0, 0, 0), enseigne('COLIS POUR : LA VILLE', 2.7, .6, null, '#1b1b1b', 0, .4, .08), Array.from({ length: 12 }, (_, i) => boite(.05 + hasard(i) * .1, .7, .02, '#1b1b1b', -1.1 + i * .2, -.45, .08))), 0, -.4, 5.15));
  g.userData.flammes = flammes; return g;
}
const croissant = () => groupe(Array.from({ length: 7 }, (_, i) => { const a = (i - 3) * .42, b = boule(.34, i % 2 ? '#d98a35' : '#e8a24c', Math.sin(a) * .85, .3, Math.cos(a) * .85 - .5); b.scale.setScalar(1 - Math.abs(i - 3) * .17); return b; }));
function pigeon(n = 0) {
  const c = ['#8f9bb3', '#a7b1c6', '#7d879e'][n % 3], g = groupe(doux(1, .95, 1.5, c, 0, .95, 0, .2), doux(.62, .8, .6, '#4c8f86', 0, 1.6, .5, .12), doux(.72, .62, .7, c, 0, 2.05, .6, .14), boite(.2, .16, .34, '#f58a3c', 0, 1.98, 1.05), doux(.5, .2, .9, '#6b748a', 0, 1.05, -1, .06), doux(.16, .66, 1.15, '#6b748a', -.56, 1, -.1, .06), doux(.16, .66, 1.15, '#6b748a', .56, 1, -.1, .06), boite(.1, .5, .1, '#f0675a', -.22, .25, .1), boite(.1, .5, .1, '#f0675a', .22, .25, .1), boite(.26, .06, .4, '#f0675a', -.22, .03, .2), boite(.26, .06, .4, '#f0675a', .22, .03, .2));
  for (const x of [-.24, .24]) g.add(boule(.13, '#fff', x, 2.15, .95), boule(.07, '#191414', x, 2.15, 1.06));
  g.add(cyl(.44, .36, .2, '#1a2b5e', 0, 2.46, .55), boite(.56, .06, .34, '#0d1630', 0, 2.38, .98), boule(.08, '#f7c93b', 0, 2.48, .98)); return g;
}
function chat() {
  const c = '#f08a3c', g = groupe(doux(1.2, 1.1, 1.9, c, 0, 1.05, 0, .2), doux(1.2, 1.05, 1, c, 0, 2.1, .8, .18), place(maille(new THREE.ConeGeometry(.24, .5, 4), M(c)), -.38, 2.8, .8), place(maille(new THREE.ConeGeometry(.24, .5, 4), M(c)), .38, 2.8, .8), doux(.22, 1.5, .22, c, 0, 1.9, -1, .08), boule(.09, '#ff7fb0', 0, 2.05, 1.34));
  for (const x of [-.4, .4]) for (const z of [-.6, .6]) g.add(doux(.32, .7, .32, c, x, .35, z, .08));
  for (const x of [-.28, .28]) g.add(boule(.16, '#fff', x, 2.28, 1.25), boite(.07, .22, .04, '#191414', x, 2.28, 1.41), boite(.5, .03, .03, '#fff', x * 2, 1.98, 1.32));
  return g;
}
const OBJETS = {
  toilettes: () => groupe(doux(1.7, .4, 2, '#fff', 0, 1.5, .1, .18), cyl(.85, .55, 1.3, '#ff9ec4', 0, .65, .1), doux(2.3, 2.1, .7, '#ff9ec4', 0, 2.5, -1.15, .15), cyl(.12, .12, .2, '#c9d2da', 0, 3.62, -1.1), place(groupe(cyl(.35, .35, .5, '#fff', 0, 0, 0)), 1.9, .3, .6)),
  valise: () => groupe(doux(1.8, 1.4, .7, '#b5562e', 0, .75, 0, .12), boite(.2, 1.42, .74, '#f7c93b', -.5, .75, 0), boite(.2, 1.42, .74, '#f7c93b', .5, .75, 0), place(tore(.28, .07, '#5b2a22'), 0, 1.5, 0)),
  colis: () => groupe(doux(1.9, 1.5, 1.5, '#d19a5b', 0, .75, 0, .05), boite(.35, 1.52, 1.53, '#f3dcae', 0, .75, 0), enseigne('FRAGILE', .8, .3, '#e8402a', '#fff', .5, .9, .78)),
  papier: (txt = 'VOUS ÉTIEZ ABSENTS') => groupe(boite(2.2, 1.7, .04, '#fffbe6', 0, 0, 0), enseigne(txt, 2, .45, null, '#d92b26', 0, .45, .03), [0, -.25, -.5].map((y) => boite(1.6, .06, .01, '#9aa3b5', 0, y, .03))),
  telephone: () => groupe(doux(.45, .9, .12, '#1b1d2a', 0, 0, 0, .04), boite(.36, .7, .02, lueur('#7fd6ff', .7), 0, 0, .07)),
  meteorite,
  pigeon: () => pigeon(), chat: () => chat(), pigeons: () => groupe(Array.from({ length: 11 }, (_, i) => place(pigeon(i), (i % 4 - 1.5) * 2.1 + (i % 3) * .3, 0, Math.floor(i / 4) * 1.9 - 1, (hasard(i) - .5) * .9, .8))),
  croissant: () => croissant(), croissants: () => groupe(Array.from({ length: 26 }, (_, i) => place(croissant(), (hasard(i) - .5) * 9, .3 + hasard(i + 5) * .9, (hasard(i + 9) - .5) * 5, hasard(i + 3) * 6, 1.1))),
  baguette: () => groupe(Object.assign(doux(3, .5, .5, '#d98a35', 0, .3, 0, .2)), [-1, -.5, 0, .5, 1].map((x) => { const e = boite(.1, .06, .5, '#f6d79a', x, .56, 0); e.rotation.y = .6; return e; })),
  poivre: () => groupe(cyl(.42, .5, 1.1, '#f4f7fb', 0, .55, 0), cyl(.3, .44, .4, '#8b95a5', 0, 1.3, 0), enseigne('POIVRE', .8, .3, '#2b2b33', '#fff', 0, .6, .52)),
  chaise: () => groupe(doux(2.1, .3, 2, '#e8402a', 0, 1.5, .1, .1), doux(2.1, 2.6, .3, '#e8402a', 0, 2.9, -1.05, .1), [-.85, .85].map((x) => [-.75, .95].map((z) => boite(.22, 1.4, .22, '#7a4a2a', x, .7, z)))),
  micro: () => groupe(cyl(.05, .05, 3.4, '#28304a', 0, 1.7, 0), cyl(.5, .6, .12, '#28304a', 0, .06, 0), boule(.3, '#3a4055', 0, 3.6, 0)),
  poteau: () => groupe(cyl(.2, .26, 3, '#7a4a2a', 0, 1.5, 0), boite(1.6, .16, 1.6, '#5b3a22', 0, 2.95, 0)),
  // Embouteillage du feu rouge : deux files arrêtées, face à la caméra. « file-vie » ajoute ce que les gens y ont installé.
  file: () => { const g = groupe(), c = ['#c93a2e', '#f0efe9', '#2f68b5', '#33363d', '#e0a526', '#3f8a63', '#8e99a5'].map((x) => VILLE.voiture(x)); for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const v = c[(k * 2 + (s > 0 ? 3 : 0)) % 7].clone(); v.position.set(s * 5.1 + (hasard(k * 3 + s) - .5) * .5, .05, -12.5 - k * 14.6 - (s > 0 ? 3.5 : 0)); v.rotation.y = Math.PI / 2 + (hasard(k + s * 9) - .5) * .05; g.add(v); } return g; },
  vie: () => { const g = groupe(), para = (c, x, z, y = 0) => groupe(cyl(.09, .09, 4.6, '#f4f4f4', x, y + 2.3, z), (() => { const p = maille(new THREE.ConeGeometry(2.5, 1.1, 10), mat(c, { side: THREE.DoubleSide }), x, y + 4.8, z); return p; })());
    g.add(para('#e5342b', -5.1, -12, 4.7), para('#2f8fd0', 5.4, -30, 4.7), para('#f2b52c', -5, -41, 4.7)); for (const z of [-7.5, -21.5, -36]) for (let i = 0; i < 13; i++) { const x = -9 + i * 1.5; g.add(boule(.2, lueur(['#ffd36a', '#ff8a5c', '#8fe0ff'][i % 3], 1.1), x, 7.6 + Math.pow((i - 6) / 6, 2) * 1.5, z)); }
    for (let i = 0; i < 6; i++) g.add(doux(1.1, 1.5, .12, ['#ffffff', '#ff9fb8', '#8fd0f0', '#ffe08a'][i % 4], -3 + i * 1.25, 5.3, -19)); g.add(boite(9, .05, .05, '#eeeeee', 0, 6.1, -19));
    g.add(doux(2.6, .2, 1.8, '#ffffff', -10.4, 2.4, -4), boite(.2, 2.3, .2, '#7a4a2a', -11.4, 1.2, -4), boite(.2, 2.3, .2, '#7a4a2a', -9.4, 1.2, -4), cyl(.3, .22, .6, '#e5342b', -10.8, 2.8, -4), cyl(.45, .45, .1, '#e8c98a', -10, 2.55, -4)); for (const [x, z] of [[9.6, -7], [9.6, -21]]) g.add(cyl(.7, .5, 1, '#b9693f', x, .5, z), boule(.9, mat('#4f8f45'), x, 1.6, z), boule(.28, mat('#ff6fa3'), x + .4, 2.2, z + .5), boule(.28, mat('#ffd23f'), x - .4, 2, z + .6)); return g; },
  arche: () => { const g = groupe(); for (let i = 0; i <= 22; i++) { const a = Math.PI * i / 22; g.add(boule(.62, mat(i % 3 ? '#4f8f45' : '#5fa552'), Math.cos(a) * 4.4, 1 + Math.sin(a) * 6.6, 0), boule(.34, mat(['#ffffff', '#ff8fb5', '#ffd6e4'][i % 3]), Math.cos(a) * 4.4 + (hasard(i) - .5) * .7, 1 + Math.sin(a) * 6.6 + (hasard(i + 5) - .5) * .7, .5)); } return g; },
  banc: () => VILLE.fusionne(VILLE.banc(), 1e6),
  maison: () => { const T = VILLE.T, t = (x, z, rx, c) => { const o = boite(15.6, .35, 7.4, T('tuiles', c), x, 11.6, z); o.rotation.x = rx; return o; }, fen = (x, y) => groupe(boite(2.5, 3, .3, '#f7f4ec', x, y, 4.05), boite(2, 2.5, .34, '#2c3e52', x, y, 4.1), boite(.14, 2.5, .4, '#f7f4ec', x, y, 4.12), boite(2, .14, .4, '#f7f4ec', x, y, 4.12), [-1.75, 1.75].map((d) => boite(1, 3, .2, '#4b7f9e', x + d, y, 4.1)), boite(2.8, .6, .8, '#8a5a34', x, y - 1.9, 4.4), [-.9, -.3, .3, .9].map((d, i) => boule(.36, mat(['#ff7f9f', '#ffd23f', '#ffffff', '#e5342b'][i]), x + d, y - 1.5, 4.5)));
    const g = groupe(boite(14, 9.4, 8, T('enduit', '#f0dfbf'), 0, 4.7, 0), t(0, 3, .5, '#b5532f'), t(0, -3, -.5, '#b5532f'), boite(1.6, 4, 1.6, T('brique', '#a8553a'), 4.4, 13, -1), boite(3, 5.4, .4, '#7d3b2a', 0, 2.7, 4.05), boite(3.5, .3, 1.6, '#cfc6b2', 0, .15, 4.8), boule(.16, '#e8c35a', 1, 2.6, 4.35), fen(-4.5, 3.9), fen(4.5, 3.9), fen(-4.5, 7.6), fen(4.5, 7.6), fen(0, 7.6)); const pig = maille(new THREE.CylinderGeometry(.01, 4.6, 3.4, 4, 1), T('enduit', '#f0dfbf')); for (const x of [-6.85, 6.85]) { const p = new THREE.Shape(); p.moveTo(-4, 0); p.lineTo(4, 0); p.lineTo(0, 3.4); p.closePath(); const o = maille(new THREE.ExtrudeGeometry(p, { depth: .3, bevelEnabled: false }), T('enduit', '#f0dfbf')); o.rotation.y = Math.PI / 2; o.position.set(x - .15, 9.3, 0); g.add(o); }
    for (let i = 0; i < 9; i++) for (const c of [-1, 1]) g.add(boite(.5, 1.9, .2, '#ffffff', c * (2.6 + i * .95), .95, 8)); g.add(boite(8.2, .2, .15, '#ffffff', -6.4, 1.2, 7.9), boite(8.2, .2, .15, '#ffffff', 6.4, 1.2, 7.9)); return VILLE.fusionne(g, 1e6); },
  trou: () => { const g = groupe(cyl(2.5, 2.5, .12, '#0b0806', 0, .08, 0)); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; g.add(boule(.55 + hasard(i) * .45, mat(['#6b4428', '#7a5233', '#5a3820'][i % 3]), Math.cos(a) * 2.75, .25, Math.sin(a) * 2.75)); } for (let i = 0; i < 16; i++) g.add(boule(.8 + hasard(i + 3) * .6, mat('#6b4428'), 5 + (hasard(i) - .5) * 3, .4 + hasard(i + 9) * 1.2, -1 + (hasard(i + 5) - .5) * 2)); return g; },
  distributeur: (txt) => { const g = groupe(doux(4.6, 8, 2.6, '#2a5f9e', 0, 4, 0, .15), doux(3.7, 2, .3, '#10161e', 0, 5.3, 1.3), boite(3.3, 1.6, .1, lueur('#1e6fb8', .9), 0, 5.3, 1.46), enseigne(txt || 'BONJOUR', 2.9, .8, null, '#ffffff', 0, 5.3, 1.53), enseigne('BANQUE', 4, .9, null, '#ffffff', 0, 7.2, 1.33), boite(2.2, .22, .2, '#0c0d10', 0, 3.85, 1.32), boite(3, 1.1, .7, '#c9ced6', 0, 2.9, 1.5)); for (let i = 0; i < 9; i++) g.add(boite(.38, .1, .18, '#3a3f48', (i % 3 - 1) * .55, 3.5, 1.35 + Math.floor(i / 3) * .24)); return g; },
  ouvert: () => { const g = groupe(boite(.3, 8, 2.6, '#2a5f9e', -2.5, 4, 0), boite(.3, 8, 2.6, '#2a5f9e', 2.5, 4, 0), boite(5.3, .3, 2.6, '#2a5f9e', 0, 8, 0), boite(5, 8, .2, '#e9d9b6', 0, 4, -1.2), enseigne('BANQUE', 4, .9, '#2a5f9e', '#ffffff', 0, 8.5, 1.3), boule(.4, lueur('#ffe3a0', 2.4), 0, 7.2, 0), boite(1.6, 1.2, .1, '#ffffff', -1.3, 5.9, -1.05), boite(1.2, .9, .1, '#6fb1d8', -1.3, 5.9, -.98), cyl(.35, .25, .6, '#b9693f', 1.8, .3, .7), boule(.45, mat('#4f8f45'), 1.8, .95, .7)), p = groupe(boite(4.6, 8, .3, '#2a5f9e', 2.3, 4, 0)); p.position.set(2.5, 0, 1.3); p.rotation.y = -.75; g.add(p); return g; },
  abribus: () => groupe([-4.4, 4.4].map((x) => [-1.4, 1].map((z) => cyl(.12, .12, 7, '#3a3f48', x, 3.5, z))), doux(9.8, .35, 3.6, '#c9302c', 0, 7.1, -.2, .1), boite(8.8, 4.4, .1, new THREE.MeshStandardMaterial({ color: '#bfe0ee', transparent: true, opacity: .32, roughness: .1 }), 0, 4, -1.4), enseigne('ARRÊT DU BUS', 6, .8, null, '#ffffff', 0, 7.1, 1.62), doux(6.4, .3, 1.3, '#a06a3c', .6, 1.7, -.7), [-2, 3.2].map((x) => boite(.3, 1.6, 1, '#3a3f48', x, .85, -.7)), boite(1.7, 2.5, .15, '#ffffff', -3.4, 4.2, -1.2), enseigne('HORAIRES', 1.5, .4, null, '#c9302c', -3.4, 5.1, -1.1)),
  bus: () => { const g = groupe(doux(19, 7, 5.6, '#d23a2e', 0, 4.6, 0, .4), boite(18.6, .5, 5.7, '#f4f1e8', 0, 3.3, 0), boite(18.4, .6, 5.4, '#23252b', 0, 1.1, 0), doux(.3, 3.4, 4.8, '#1f2a36', -9.45, 5.6, 0), boite(.2, 1, 3.6, '#16181c', -9.5, 7.6, 0), enseigne('BUS 12', 3.2, .8, null, '#ffdf2e', 3, 7.5, 2.84)); for (let i = 0; i < 5; i++) g.add(doux(2.7, 2.6, .16, '#26323f', -3.6 + i * 3.05, 5.5, 2.82)); g.add(boite(2.2, 5.4, .16, '#1f2a36', -7.2, 4.2, 2.83), boite(.1, 5.4, .2, '#d9d9d9', -7.2, 4.2, 2.86)); for (const x of [-5.6, 5.8]) for (const z of [-2.5, 2.5]) { const o = cyl(1.3, 1.3, .7, '#1d1e22', x, 1.3, z), j = cyl(.7, .7, .76, '#b9bec6', x, 1.3, z); o.rotation.x = j.rotation.x = Math.PI / 2; g.add(o, j); } for (const z of [-1.9, 1.9]) g.add(boite(.2, .6, .9, lueur('#fff6d8', 1.4), -9.5, 2.4, z)); return g; },
  chatmaire: () => { const g = chat(), h = groupe(cyl(.6, .6, .08, '#1f5c40', 0, 0, 0), cyl(.38, .4, .5, '#1f5c40', 0, .28, 0), cyl(.42, .42, .12, '#f2c230', 0, .1, 0)); h.position.set(0, 2.68, .8); h.rotation.x = -.06; const p = groupe([-.28, .28].map((x) => doux(.4, .36, .3, '#e07a30', x, 2.28, 1.3, .08))); p.visible = false; g.add(h, p); g.paupieres = p; return g; },
  feu: () => { const l = (c, y) => { const m = lueur(c, 2.2), o = cyl(.62, .62, .2, m, 0, y, .62); o.rotation.x = Math.PI / 2; o.userData.m = m; return o; }, r = l('#ff2a1c', 9.4), o = l('#ffae1c', 7.9), v = l('#2bff6e', 6.4), vis = [9.4, 7.9, 6.4].map((y) => doux(1.7, .16, .9, '#15171a', 0, y + .74, .95)), g = groupe(cyl(.24, .32, 6, '#2b2e33', 0, 3, 0), cyl(.6, .7, .5, '#2b2e33', 0, .25, 0), doux(2.1, 4.9, 1.1, '#1b1d21', 0, 7.9, 0), r, o, v, ...vis); g.userData.l = { r, o, v }; return g; },
  camionnette: () => { const g = groupe(doux(5.2, 5.6, 8.6, '#f3c62c', 0, 4.1, -1.6), doux(5.1, 3, 3.4, '#f3c62c', 0, 2.6, 4), doux(4.5, 1.9, .2, '#1f2a36', 0, 4.9, 2.76), boite(5.3, .5, 12, '#2a2c31', 0, 1.1, 0), boite(4, .5, .2, '#e7e7e7', 0, 1.6, 5.75), [-1.8, 1.8].map((x) => boite(.9, .6, .2, '#fff6d8', x, 2.7, 5.72)), boite(5.26, 1, .1, '#d92b26', 0, 4.4, 2.72)); for (const x of [-2.4, 2.4]) for (const z of [-3.6, 3.8]) { const r = cyl(1.12, 1.12, .7, '#1d1e22', x, 1.12, z); r.rotation.z = Math.PI / 2; g.add(r); } return g; },
  slip: () => { const pois = [[-.95, .15], [-.35, -.2], [.3, .2], [.95, -.05], [-.65, .5], [.65, .55], [0, .6], [0, -.65]].map(([x, y]) => { const p = cyl(.13, .13, .06, '#e5342b', x, 3.5 + y, .2); p.rotation.x = Math.PI / 2; return p; });
    return groupe(cyl(.12, .12, 5.4, '#8a8f99', -3.4, 2.7, 0), cyl(.12, .12, 5.4, '#8a8f99', 3.4, 2.7, 0), boite(6.8, .05, .05, '#f4f4f4', 0, 4.6, 0), doux(2.8, 1.25, .34, '#ffffff', 0, 3.85, 0), doux(1.25, .95, .34, '#ffffff', 0, 3, 0), boite(2.84, .2, .38, '#e5342b', 0, 4.42, 0), boite(.14, .45, .5, '#e8b04a', -1.1, 4.6, 0), boite(.14, .45, .5, '#e8b04a', 1.1, 4.6, 0), ...pois); },
  panneau: () => groupe(boite(.25, 3, .25, '#7a4a2a', 0, 1.5, 0), doux(3.4, 1.8, .2, '#fff', 0, 3.6, 0)),
  lit: () => lit('#ff7fb0'), voiture: () => voiture('#e8402a'),
  camion: () => groupe(doux(7, 3, 2.8, '#d92b26', -.4, 2.3, 0, .15), doux(2.2, 2.4, 2.7, '#d92b26', 4, 2, 0, .15), boite(1.2, 1, 2.75, '#9fd0f5', 4.2, 2.6, 0), boite(7.2, .3, 2.9, '#fff', -.4, 1.7, 0), boule(.3, lueur('#3aa0ff', 1.3), 3.8, 3.5, 0), boite(7, .2, .9, '#dfe6ec', -.4, 4.1, 0), [-2.6, 1, 4].map((x) => [-1.3, 1.3].map((z) => { const r = cyl(.65, .65, .4, '#23252e', x, .65, z); r.rotation.x = Math.PI / 2; return r; }))),
};
const LARGE = { fait: 'attend' };

/* ---------- Le moteur ---------- */
const TROUPE = {
  moi: { nom: 'Moi, le livreur', peau: '#f0b98d', haut: '#ffb51f', bas: '#2f5d9b', cheveux: '#3a2418', coiffure: 'courte', chapeau: 'casquette', tenue: 'livreur', chaussures: '#e8402a' },
  maire: { nom: 'Le maire', peau: '#f6cfae', haut: '#2f7a63', bas: '#1d4d3c', cheveux: '#e9e4da', coiffure: 'courte', chapeau: 'maire', tenue: 'maire', moustache: true, chaussures: '#2a1b14' },
  voisine: { nom: 'Mme Biscotte', peau: '#f2c5a5', haut: '#b48be8', bas: '#f2c5a5', cheveux: '#e6e0f0', coiffure: 'bigoudis', tenue: 'robe', lunettes: true, chaussures: '#ff7fb0' },
  docteur: { nom: 'Le docteur', peau: '#8a5637', haut: '#ffffff', bas: '#5bb8c9', cheveux: '#1c1410', coiffure: 'courte', chapeau: 'docteur', tenue: 'blouse', lunettes: true },
  plombier: { nom: 'Le plombier', peau: '#e8b48c', haut: '#f4e6c8', bas: '#e0702a', cheveux: '#26201d', coiffure: 'pics', tenue: 'salopette', moustache: true, chaussures: '#5b3a22' },
  amie: { nom: 'Lina', peau: '#c98a5e', haut: '#28b3a6', bas: '#40356f', cheveux: '#4a1f1a', coiffure: 'longue', chaussures: '#fff' },
  pompier: { nom: 'Le pompier', peau: '#e6b088', haut: '#28325c', bas: '#28325c', cheveux: '#2a1b14', coiffure: 'chauve', chapeau: 'pompier', tenue: 'uniforme', chaussures: '#15182a' },
  policier: { nom: 'Le policier', peau: '#7a4a30', haut: '#27408f', bas: '#1a2b5e', cheveux: '#1c1410', coiffure: 'chauve', chapeau: 'police', tenue: 'uniforme', moustache: true, chaussures: '#15182a' },
};
const AIDE = {
  lieux: [...new Set([...Object.keys(VILLE.REPERES), ...Object.keys(LIEUX)])], objets: Object.keys(OBJETS),
  gestes: ['attend', 'parle', 'crie', 'téléphone', 'marche', 'court', 'saute', 'salue', 'applaudit', 'tremble', 'pointe', 'regarde en haut', 'assis', 'couché', 'tombe', 'se cache', 'lit', 'porte', 'danse'],
  airs: ['content', 'choqué', 'inquiet', 'fâché', 'clin', 'rire', 'dort', 'blasé'],
  plans: ['moyen', 'serré', 'large', 'très large', 'contre-plongée', 'plongée', 'profil', 'ciel', 'survol', 'avance'],
  temps: ['jour', 'nuit', 'pluie', 'éclipse', 'souvenir', 'couchant'],
  sons: ['pouf', 'boum', 'whoosh', 'pop', 'applaudissements', 'téléphone', 'sirène', 'suspense', 'raté'],
  effets: ['pouf', 'secousse', 'explosion'],
  coiffures: ['courte', 'pics', 'longue', 'bigoudis', 'afro', 'chignon', 'chauve'],
  chapeaux: ['aucun', 'casquette', 'maire', 'pompier', 'police', 'chantier', 'docteur', 'serviette', 'couronne', 'caisse'],
  tenues: ['simple', 'livreur', 'maire', 'blouse', 'salopette', 'uniforme', 'robe', 'serviette'],
};
// Ciel : haut, horizon, nuages, quantité de nuages. Lumière : soleil, force, ambiance, reflets, exposition
const CIELS = { jour: ['#2a78d6', '#cfe6f7', '#ffffff', .5], nuit: ['#050a24', '#26376f', '#2f3f78', .35], pluie: ['#6d7a8a', '#b4bdc6', '#cdd3d9', 1], éclipse: ['#120b28', '#9a4538', '#5b2f45', .5], souvenir: ['#c08f4e', '#f6e2b6', '#fff3d8', .45], couchant: ['#3f4da0', '#ffb074', '#ffc9a6', .6] };
const LUMIERE = { jour: ['#ffe6bd', 2.15, .3, .42, 1], nuit: ['#8fa8ff', .55, .22, .5, 1.15], pluie: ['#dbe5f0', .55, .5, .62, .92], éclipse: ['#ff9a6b', .7, .3, .5, 1.05], souvenir: ['#ffe0a6', 1.9, .3, .42, 1], couchant: ['#ff9f55', 2.4, .32, .5, 1] };
// Lumière indirecte : couleur du ciel, force du ciel, force des lampes dehors, force des rebonds
const AMBIANCE = { jour: ['#cddffa', 1.28, 0, 1.55], nuit: ['#5b76d6', .5, 1.5, 1], pluie: ['#cdd8e4', 1.75, .15, 1], éclipse: ['#b0607a', .8, .9, 1], souvenir: ['#f3dcae', 1.05, 0, 1.4], couchant: ['#c4a8dc', 1.25, .35, 1.6] };
const PLEIN = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
// Image finale : ombres de contact, profondeur de champ, halo, contraste de caméra
class Finition {
  constructor(r, l, h) {
    this.r = r; const cible = (a, b, o = {}) => new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, ...o });
    if (!r.capabilities.isWebGL2 || !(r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'))) { this.simple = true; r.toneMapping = THREE.ACESFilmicToneMapping; r.outputEncoding = THREE.sRGBEncoding; return; }
    this.a = cible(l, h, { samples: 4, depthTexture: new THREE.DepthTexture(l, h, THREE.UnsignedIntType) }); this.o = new THREE.WebGLRenderTarget(l >> 1, h >> 1); this.f = [cible(l >> 2, h >> 2), cible(l >> 2, h >> 2)];
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q);
    const m = (u, f) => new THREE.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), vertexShader: PLEIN, fragmentShader: 'varying vec2 v;' + f, depthTest: false, depthWrite: false });
    const prof = 'uniform sampler2D z; uniform float n, f; float P(vec2 q){ float d = texture2D(z, q).x; return n * f / (f - d * (f - n)); }';
    this.ao = m({ z: this.a.depthTexture, n: .5, f: 900, k: new THREE.Vector2(), px: new THREE.Vector2(1 / l, 1 / h) }, prof + `uniform vec2 k, px; vec3 E(vec2 q){ float d = P(q); return vec3((q * 2. - 1.) * k * d, -d); }
      void main(){ vec3 p = E(v); if (-p.z > 160.) { gl_FragColor = vec4(1.); return; } vec3 dx = E(v + vec2(px.x, 0.)) - p, dx2 = p - E(v - vec2(px.x, 0.)), dy = E(v + vec2(0., px.y)) - p, dy2 = p - E(v - vec2(0., px.y)); if (abs(dx2.z) < abs(dx.z)) dx = dx2; if (abs(dy2.z) < abs(dy.z)) dy = dy2; vec3 N = normalize(cross(dx, dy));
      float R = 1.5 + -p.z * .012, a = fract(52.98 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711, .00584)))) * 6.283, o = 0.; vec2 e = R / -p.z / k * .5;
      for (int i = 0; i < 12; i++) { float t = (float(i) + .5) / 12.; a += 2.4; vec3 w = E(v + vec2(cos(a), sin(a)) * e * sqrt(t)) - p; float d = length(w); o += max(0., dot(N, w) / (d + .001) - .08) * smoothstep(R * 1.6, R * .3, d); } gl_FragColor = vec4(vec3(clamp(1. - o / 12. * 2.1, 0., 1.)), 1.); }`);
    this.flou = m({ i: null, d: new THREE.Vector2() }, 'uniform sampler2D i; uniform vec2 d; void main(){ vec4 c = texture2D(i, v) * .227; c += (texture2D(i, v + d * 1.385) + texture2D(i, v - d * 1.385)) * .316; c += (texture2D(i, v + d * 3.23) + texture2D(i, v - d * 3.23)) * .0703; gl_FragColor = min(c, vec4(8.)); }');
    this.fin = m({ i: this.a.texture, o: this.o.texture, b: this.f[0].texture, z: this.a.depthTexture, n: .5, f: 900, px: new THREE.Vector2(2 / l, 2 / h), net: 60, expo: 1 }, prof + `uniform sampler2D i, o, b; uniform vec2 px; uniform float net, expo;
      vec3 aces(vec3 x){ return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
      void main(){ float d = P(v), s = 0., w = 0.; for (int x = -1; x <= 2; x++) for (int y = -1; y <= 2; y++) { vec2 q = v + (vec2(float(x), float(y)) - .5) * px; float g = 1. / (.02 * d + abs(P(q) - d)); s += texture2D(o, q).x * g; w += g; }
      vec3 c = texture2D(i, v).rgb, h = texture2D(b, v).rgb; c = mix(c, h, smoothstep(net * 1.5, net * 7., d) * .4); c *= mix(vec3(.26, .24, .3), vec3(1.), s / w); c += max(h - 1.5, 0.) * .16;
      c = aces(c * expo * .78); float y = dot(c, vec3(.3, .59, .11)); c = mix(vec3(y), c, 1.02); vec2 u = v - .5; c *= 1. - dot(u, u) * .42; gl_FragColor = vec4(pow(max(c, 0.), vec3(1. / 2.2)), 1.); }`);
  }
  // Appareils sans image haute précision : rendu direct, sans la finition
  direct(s, cam, expo) { this.simple = true; this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.outputEncoding = THREE.sRGBEncoding; s.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { m.needsUpdate = true; }); }); this.rend(s, cam, 0, expo); }
  passe(m, cible) { this.q.material = m; this.r.setRenderTarget(cible); this.r.render(this.s, this.cam); }
  rend(s, cam, net, expo) {
    const r = this.r; if (this.simple) { r.toneMappingExposure = expo; r.render(s, cam); return; }
    r.setRenderTarget(this.a); r.render(s, cam);
    if (this.essai === undefined) { const g = r.getContext(); this.essai = g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE; if (!this.essai) { r.setRenderTarget(null); return this.direct(s, cam, expo); } } const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    const t = Math.tan(cam.fov * Math.PI / 360); this.ao.uniforms.k.value.set(t * cam.aspect, t); this.passe(this.ao, this.o);
    const f = this.flou.uniforms; f.i.value = this.a.texture; f.d.value.set(1.6 / this.f[0].width, 0); this.passe(this.flou, this.f[1]); f.i.value = this.f[1].texture; f.d.value.set(0, 1.6 / this.f[0].height); this.passe(this.flou, this.f[0]);
    this.fin.uniforms.net.value = net; this.fin.uniforms.expo.value = expo; this.passe(this.fin, null); r.shadowMap.autoUpdate = auto;
  }
}

const mots = (t) => (t || '').replace(/[«»"“”…]/g, ' ').replace(/\s+([!?:;.,])/g, '$1').split(/\s+/).map((m) => m.replace(/^[-–—.,;:!?]+|[.,;:]+$/g, '')).filter(Boolean);
const poids = (m) => 1.6 + m.length;
const poidsTexte = (t) => mots(t).reduce((s, m) => s + poids(m), 0) + (/[.!?…]\s*»?\s*$/.test(t || '') ? 3 : 1);

class Moteur {
  constructor(toileSortie, { l = 720, h = 1280, ombre = 3072 } = {}) {
    this.l = l; this.h = h; this.sortie = toileSortie; toileSortie.width = l; toileSortie.height = h; this.g = toileSortie.getContext('2d');
    const r = this.r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(l, h, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const s = this.s = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(46, l / h, .5, 900); this.fin = new Finition(r, l, h); s.fog = new THREE.Fog('#cfe6f7', 90, 620);
    this.hemi = new THREE.HemisphereLight('#dff0ff', '#a98f6a', .8); const d = this.sun = new THREE.DirectionalLight('#fff', 2); d.position.set(10, 20, 14); d.castShadow = true; d.shadow.mapSize.set(ombre, ombre); d.shadow.bias = -.0006; d.shadow.normalBias = .04; Object.assign(d.shadow.camera, { left: -58, right: 58, top: 62, bottom: -46, near: 1, far: 260 });
    s.add(this.hemi, d, d.target, VILLE.dome);
    this.ciels = {}; this.pmrem = new THREE.PMREMGenerator(r);
    const goutte = new THREE.InstancedMesh(new THREE.BoxGeometry(.035, 1.5, .035), new THREE.MeshBasicMaterial({ color: '#e8f1fa', transparent: true, opacity: .42 }), 700); goutte.frustumCulled = false; this.pluie = goutte; s.add(goutte);
    this.lieux = {}; this.persos = {}; this.objets = {}; this.fumee = groupe(); this.feu = groupe();
    for (let i = 0; i < 16; i++) { const b = boule(.8, new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, roughness: 1 }), 0, 0, 0); b.castShadow = false; this.fumee.add(b); }
    for (let i = 0; i < 30; i++) { const b = boule(.8, new THREE.MeshBasicMaterial({ color: ['#ff5a1a', '#ffb02e', '#ffe27a', '#5b4a4a'][i % 4], transparent: true }), 0, 0, 0); b.castShadow = false; this.feu.add(b); }
    s.add(this.fumee, this.feu); this.foule = [];
  }
  ciel(k) {
    if (!this.ciels[k]) { const t = VILLE.ciel(...CIELS[k]), s = new THREE.Scene(), d = VILLE.dome.clone(); d.material = new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide }); s.add(d); const p = new THREE.Mesh(new THREE.CircleGeometry(700, 24), new THREE.MeshBasicMaterial({ color: k === 'nuit' ? '#14182a' : '#a09a88' })); p.rotation.x = -Math.PI / 2; p.position.y = -12; s.add(p); this.ciels[k] = { t, e: this.pmrem.fromScene(s, 0, 1, 1000).texture }; }
    return this.ciels[k];
  }
  charge(histoire) {
    let n = 0, avant = ''; this.coins = histoire.scenes.map((x) => { if (histoire.coins?.[x.lieu] !== undefined) return histoire.coins[x.lieu]; if (x.lieu !== avant) { n++; avant = x.lieu; } return hasard(n * 3.7 + (histoire.titre || '').length); });
    this.hist = histoire; for (const p of Object.values(this.persos)) this.s.remove(p); this.persos = {};
    this.troupe = { ...TROUPE, ...(histoire.troupe || {}) }; this.calcule(histoire.debuts, histoire.duree);
  }
  calcule(debuts, duree) {
    const sc = this.hist.scenes;
    if (!debuts || debuts.length !== sc.length) {
      const p = sc.map((s) => poidsTexte(s.texte)), tot = p.reduce((a, b) => a + b, 0) || 1, D = duree || tot * .068; let t = 0;
      debuts = p.map((x) => { const q = t; t += x / tot * D; return q; }); duree = D;
    }
    this.debuts = debuts; this.duree = duree;
    this.mots = [];
    sc.forEach((s, i) => { const a = debuts[i], b = i + 1 < sc.length ? debuts[i + 1] : duree, m = mots(s.texte), tot = m.reduce((q, x) => q + poids(x), 0); let t = a; const fin = b - Math.min(.12, (b - a) * .08); m.forEach((x) => { const e = t + (fin - a) * poids(x) / tot; this.mots.push({ m: x, a: t, b: e }); t = e; }); });
    if (this.hist.mots) this.mots = this.hist.mots.map(([m, a, b]) => ({ m, a, b }));
  }
  index(t) { let i = 0; while (i + 1 < this.debuts.length && t >= this.debuts[i + 1]) i++; return i; }
  acteur(cle, n) { const k = cle + n; if (!this.persos[k]) { this.persos[k] = perso(this.troupe[cle] || TROUPE.amie); this.s.add(this.persos[k]); } return this.persos[k]; }
  passant(i) {
    if (!this.foule[i]) { const c = ['#e8402a', '#2f7fd8', '#57c458', '#f7c93b', '#b48be8', '#ff7fb0', '#28b3a6', '#f58a3c']; this.foule[i] = perso({ peau: ['#f3c29b', '#8a5637', '#d9a273', '#f6d5bb', '#5f3a26'][i % 5], haut: c[(i * 3) % 8], bas: ['#33507d', '#3a2f4f', '#6b4a30'][i % 3], cheveux: ['#2a1b14', '#c9782e', '#f0cf6a', '#6b3a1e'][i % 4], coiffure: ['courte', 'pics', 'longue', 'afro', 'chignon'][i % 5] }); this.s.add(this.foule[i]); }
    return this.foule[i];
  }
  objet(k) { if (!this.objets[k]) { this.objets[k] = OBJETS[k](); this.s.add(this.objets[k]); } return this.objets[k]; }
  dessine(t) {
    if (!this.hist?.scenes.length) return;
    t = Math.max(0, Math.min(t, this.duree - .001));
    const i = this.index(t), sc = this.hist.scenes[i], u = t - this.debuts[i], d = (this.debuts[i + 1] ?? this.duree) - this.debuts[i], q = Math.min(1, u / d);
    const lieu = LIEUX[sc.lieu] || VILLE.REPERES[sc.lieu] ? sc.lieu : 'rue', temps = CIELS[sc.temps] ? sc.temps : 'jour', dehors = !!VILLE.DEHORS[lieu];
    if (LIEUX[lieu] && !this.lieux[lieu]) this.s.add(this.lieux[lieu] = LIEUX[lieu]());
    if (dehors && !this.ville) this.s.add(this.ville = VILLE.ville()); if (this.ville) this.ville.visible = dehors;
    for (const [k, g] of Object.entries(this.lieux)) g.visible = k === lieu;
    for (const g of [...Object.values(this.persos), ...this.foule, ...Object.values(this.objets)]) if (g) g.visible = false;
    // Le coin de la ville, l'angle du regard et la lumière
    const act = sc.acteurs || [], ob = sc.objets || [], monde = act.some((a) => a.qui === 'foule') || act.length > 2 || ob.some((o) => /^(voiture|camion$|pigeons)/.test(o));
    const w = hasard(i * 1.7 + 3), repere = VILLE.REPERES[lieu], choix = lieu === 'rue' && monde ? .99 : lieu === 'rue' ? this.coins[i] * .83 : (lieu === 'place' && (monde || sc.plan === 'très large')) ? 0 : this.coins[i], hz = dehors ? VILLE.cadre(this.ville, lieu, choix, w, t) : (w - .5) * .62;
    if (!dehors) this.lieux[lieu].rotation.y = -hz;
    const ciel = this.ciel(temps), L = LUMIERE[temps], S = new THREE.Vector3(-.15, .92, .74).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), dehors ? -hz : 0).multiplyScalar(130);
    VILLE.dome.material.map = ciel.t; VILLE.dome.rotation.y = -hz + t * .002; VILLE.dome.visible = dehors; this.s.environment = ciel.e; this.s.fog.color.set(CIELS[temps][1]).multiplyScalar(.72); this.s.fog.near = temps === 'pluie' ? 40 : 130; this.s.fog.far = temps === 'pluie' ? 330 : 1000;
    this.sun.position.copy(S); this.sun.target.position.set(0, 0, dehors ? -14 : 0); this.sun.color.set(L[0]); this.sun.intensity = dehors ? L[1] : 1.5 * (temps === 'nuit' ? .35 : 1); this.hemi.intensity = dehors ? L[2] : L[2] * 1.5;
    if (this.reflet !== temps + lieu) { this.reflet = temps + lieu; this.s.traverse((o) => { if (o.material?.isMeshStandardMaterial) o.material.envMapIntensity = L[3] * (o.material.metalness > .3 ? 1.5 : 1) * (dehors ? 1 : .8); }); }
    const noir = temps === 'nuit' || temps === 'éclipse'; VILLE.nuit.vitre.emissiveIntensity = noir ? .9 : 0; VILLE.nuit.lampe.emissiveIntensity = noir ? 3 : .15; VILLE.nuit.interne.emissiveIntensity = noir ? 1.1 : .5;
    this.pluie.visible = temps === 'pluie' && dehors; if (this.pluie.visible) { const m = new THREE.Matrix4(); for (let k = 0; k < 700; k++) { m.setPosition((hasard(k) - .5) * 34, 24 - ((hasard(k + 7) + t * (1.5 + hasard(k + 3) * .5)) % 1) * 25, 13 - hasard(k + 90) * 52); this.pluie.setMatrixAt(k, m); } this.pluie.instanceMatrix.needsUpdate = true; }
    // Lumière mesurée par Blender
    if (this.ville) VILLE.eclaire(this.ville, 'ville'); if (LIEUX[lieu]) VILLE.eclaire(this.lieux[lieu], lieu);
    const Z = AMBIANCE[temps], U = VILLE.LUM; U.ciel.value.set(Z[0]).multiplyScalar(Z[1] * (dehors ? 1 : .5)); U.soleil.value.copy(this.sun.color).multiplyScalar(this.sun.intensity * Z[3] * (dehors ? 1 : .7)); U.lampes.value.set(dehors ? '#ffc274' : '#fff0d6').multiplyScalar(dehors ? Z[2] : temps === 'nuit' ? .3 : .74);
    // Acteurs
    const ys = lieu === 'estrade' ? 1.6 : lieu === 'rue' && choix < .84 ? .4 : ['place', 'parc'].includes(lieu) ? .36 : 0, solo = act.filter((a) => a.qui !== 'foule'), n = solo.length; let mx = 0, vus = {};
    solo.forEach((a, k) => {
      vus[a.qui] = (vus[a.qui] || 0) + 1; const g = this.acteur(a.qui, vus[a.qui]), ecart = n > 2 ? 3 : 3.8, x = a.x ?? (k - (n - 1) / 2) * ecart; mx += x / n;
      const ry = a.vers === 'dos' ? Math.PI : a.vers === 'droite' ? 1.2 : a.vers === 'gauche' ? -1.2 : a.vers === 'face' || n === 1 ? 0 : (x > 0 ? -.38 : .38);
      g.userData.base = { p: new THREE.Vector3(x, ys + (a.y || 0), a.z ?? 0), ry }; g.userData.d = d; g.visible = true; g.scale.setScalar(a.taille || 1); pose(g, a, u, k);
    });
    const fo = act.find((a) => a.qui === 'foule');
    if (fo) for (let k = 0; k < 12; k++) { const g = this.passant(k), dos = fo.vers === 'dos', devant = lieu === 'estrade'; g.visible = true; g.userData.base = { p: new THREE.Vector3((k % 4 - 1.5) * 2.9 + (Math.floor(k / 4) % 2) * 1.1, .1, (devant ? 4.2 : dos ? 2 : -3.4) + Math.floor(k / 4) * (devant || dos ? 2 : -2.6) + hasard(k) * .7), ry: (dos || devant ? Math.PI : 0) + (hasard(k + 4) - .5) * .4 }; g.userData.d = d; pose(g, fo, u, k); }
    // Passants au loin
    if (dehors && act.length && ['rue', 'place', 'estrade'].includes(lieu) && temps !== 'pluie') { const R = VILLE.REPERES[lieu][Math.floor(choix * repere.length) % repere.length], c = Math.cos(hz), sn = Math.sin(hz); for (let k = 0; k < 5; k++) { const g = this.passant(12 + k), v = k % 2 ? 1 : -1, av = ((t * 3.2 + hasard(k + 4) * 60) % 60); let x, z, ry; if (lieu === 'rue') { x = (R.cote ? -14.2 * R.cote : k % 2 ? 14.6 : -14.6) + (hasard(k) - .5) * 3; z = R.m[1] - 8 - (v > 0 ? av : 60 - av); ry = v > 0 ? Math.PI : 0; } else { x = v * (av - 30); z = -126 - k * 2.2; ry = v * Math.PI / 2; }
      const X = x - R.m[0], Z = z - R.m[1]; g.visible = true; g.userData.base = { p: new THREE.Vector3(X * c - Z * sn, .38, X * sn + Z * c), ry: ry - hz }; g.userData.d = 2 * (t + k); pose(g, { fait: 'marche', air: 'content' }, t + k, k); } }
    // Objets
    const pr = solo[0] && this.persos[solo[0].qui + '1'];
    for (const o of ob) {
      const [k, mode] = String(o).split('-'); if (!OBJETS[k]) continue; const g = (k === 'papier' || k === 'distributeur') && sc.panneau ? this.objets[k + ':' + sc.panneau] ||= (() => { const p = OBJETS[k](sc.panneau); this.s.add(p); return p; })() : this.objet(k); g.visible = true; g.rotation.set(0, 0, 0); g.scale.setScalar(1);
      const px = pr ? pr.position.x : 0;
      if (k === 'meteorite') {
        const f = g.userData.flammes, tr = mode === 'part' ? -1 : 1; let y = 26 - q * 9, z = -12, x = 3 - q * 3, feu = 1;
        if (mode === 'arrive') { const e = 1 - Math.pow(1 - Math.min(1, u / Math.min(d, .9)), 3); y = 30 - e * 20.5; z = -4; x = 0; feu = Math.max(.12, 1 - e); }
        if (mode === 'sonne') { y = 9.5 + Math.sin(u * 3) * .25; z = -4; x = 0; feu = .12; g.rotation.z = Math.sin(u * 3) * .05; }
        if (mode === 'part') { const e = Math.max(0, u - .2) / d; y = 9.5 + e * e * 34; z = -4 - e * 20; x = e * 12; feu = .5 + e; }
        g.position.set(x, y + 0, z);
        f.children.forEach((b, m) => { const v = (hasard(m) + u * 1.7) % 1, a = hasard(m + 40) * 6.28, R = 4.2 * (1 - v * .7); b.position.set(Math.cos(a) * R, tr * (2 + v * 13) * feu, Math.sin(a) * R - 1); b.scale.setScalar((1.2 - v) * Math.min(1, feu * 1.4)); });
      } else if (k === 'toilettes' || k === 'chaise') { g.position.set(px, ys, (solo[0]?.z ?? 0) - .1); if (pr) g.rotation.y = pr.rotation.y; }
      else if (k === 'papier') { const c = mode === 'tombe'; if (mode === 'banc') { g.scale.setScalar(1.15); g.position.set(0, ys + 2.75, -2.62); g.rotation.x = -.2; } else if (c) { g.scale.setScalar(1.5); g.position.set(Math.sin(u * 3.5) * .9, Math.max(1.4, 7.5 - u * 4.6), 1); g.rotation.set(-.2, 0, Math.sin(u * 3.5) * .5); } else { g.position.set(px, ys + 3.05, (solo[0]?.z ?? 0) + 1.75); g.rotation.x = -.18; } }
      else if (k === 'baguette' && solo[0]?.fait === 'porte') { g.position.set(px, ys + 2.9, (solo[0].z ?? 0) + 1.9); g.rotation.z = .25; }
      else if (k === 'colis' && solo[0]?.fait === 'porte') g.position.set(px, ys + 2.2 + pr.userData.j.corps.position.y, 1.75);
      else if (k === 'telephone') { if (solo[0]?.fait === 'téléphone') { pr.updateMatrixWorld(true); const v = new THREE.Vector3(0, -1.75, .1); pr.userData.j.bd.localToWorld(v); g.position.copy(v); g.rotation.set(0, .6, .2); } else { g.position.set(px + 1.4, ys + 3.1 + Math.abs(Math.sin(u * 40)) * .06, 1.6); g.scale.setScalar(1.5); g.rotation.z = Math.sin(u * 50) * .12; } }
      else if (k === 'lit') g.position.set(px, 0, (solo[0]?.z ?? 0) + 1.2);
      else if (k === 'voiture' || k === 'camion') { g.position.set((u - d / 2) * -9, .05, -6.5); if (k === 'camion') { g.rotation.y = Math.PI; g.scale.setScalar(1.8); } }
      else if (k === 'pigeons' || k === 'croissants') { g.position.set(0, ys, pr ? 3.2 : 1); if (k === 'pigeons') g.children.forEach((b, m) => { b.position.y = Math.max(0, Math.sin(u * 9 + m * 2)) * .25; }); }
      else if (k === 'croissant' && mode === 'tombe') { const v = Math.min(u, 1.15), w = u - v; g.position.set(px + Math.sin(v * 2) * .4, 8 - v * 6.95 + Math.abs(Math.sin(w * 9)) * Math.exp(-w * 5), 2); g.rotation.set(v / 1.15 * 2 * Math.PI, v * 2, 0); g.scale.setScalar(1.8); }
      else if (k === 'pigeon' && mode === 'tete' && pr) { pr.updateMatrixWorld(true); const v = new THREE.Vector3(0, 1.35, 0); pr.userData.j.tete.localToWorld(v); g.position.copy(v); g.scale.setScalar(.8); g.rotation.y = pr.rotation.y; }
      else if ((k === 'pigeon' || k === 'chat') && !pr) { const poteau = this.objet('poteau'); poteau.visible = true; poteau.position.set(0, ys, 0); g.position.set(0, ys + 3, 0); g.rotation.y = Math.sin(u * 2.4) * .3; g.scale.setScalar(1.1); }
      else if (k === 'banc') { g.position.set(0, ys, (solo[0]?.fait === 'assis' ? solo[0].z ?? 0 : -2.2) - .25); }
      else if (k === 'maison') g.position.set(mode === 'voisin' ? 1 : 0, 0, -15);
      else if (k === 'trou') { if (mode === 'plafond') { g.position.set(0, 13.9, -1); g.rotation.x = Math.PI; } else g.position.set(pr ? px + 3.4 : 0, ys, pr ? -.9 : 0); if (pr) g.scale.setScalar(.72); }
      else if (k === 'distributeur' || k === 'ouvert') { const seul = !act.length || k === 'ouvert'; g.position.set(seul ? 0 : 3.4, ys, seul ? -2.4 : -1.6); g.rotation.y = seul ? 0 : -.45; }
      else if (k === 'abribus') g.position.set(0, ys, -3.4);
      else if (k === 'bus') { const e = mode === 'arrive' ? 1 - Math.pow(1 - Math.min(1, u / Math.min(d, 2.2)), 3) : mode === 'part' ? 1 + Math.pow(q, 2) * 1.6 : 1; g.position.set(34 * (1 - e), 0, -8.5); }
      else if (k === 'chatmaire') { if (mode === 'bureau' || mode === 'dort') { g.position.set(0, mode === 'dort' ? 2.65 : 3.1, .9); g.scale.setScalar(1.5); } else if (mode === 'chaise') { const c = this.objet('chaise'); c.visible = true; c.position.set(0, ys, 0); g.position.set(0, ys + 1.9, .2); g.scale.setScalar(1.3); } else if (mode === 'banc') { g.position.set(1.5, ys + 1.7, -.1); g.scale.setScalar(1.15); } else { g.position.set(px + (pr ? 3 : 0), ys, pr ? 0 : .5); g.scale.setScalar(1.6); } g.rotation.y = mode === 'dort' ? .35 : Math.sin(u * 1.5) * .18; g.paupieres.visible = mode === 'dort' || u % 2.6 < .14; }
      else if (k === 'file' || k === 'vie') { g.position.set(0, 0, 0); if (k === 'file') g.children[0].visible = !ob.some((o) => String(o).startsWith('camionnette')); }
      else if (k === 'arche') g.position.set(0, .05, -2.6);
      else if (k === 'feu') { const vert = mode === 'vert' || (mode === 'passe' && u > .5) || (mode === 'repasse' && u < .9), L = g.userData.l; L.r.userData.m.emissiveIntensity = vert ? .05 : 2.6; L.r.userData.m.color.set(vert ? '#3a0c08' : '#ff2a1c'); L.v.userData.m.emissiveIntensity = vert ? 2.6 : .05; L.v.userData.m.color.set(vert ? '#2bff6e' : '#06300f'); L.o.userData.m.emissiveIntensity = .05; L.o.userData.m.color.set('#3a2708'); if (act.length || ob.includes('file')) { g.position.set(sc.plan === 'moyen' ? -4.6 : -8.6, 0, -2.4); g.rotation.y = .3; } else { g.position.set(0, sc.plan === 'serré' ? -4 : -1.5, -3); g.rotation.y = .12; } }
      else if (k === 'camionnette') { g.position.set(-4.4, .05, mode === 'avance' ? -8 + Math.min(1, Math.max(0, u - .4) / 1.1) * 3 : -8); }
      else if (k === 'slip') { g.position.set(0, ys, pr ? -2.5 : 0); g.rotation.x = Math.sin(u * 2.2) * .03; }
      else if (k === 'micro') g.position.set(px + .9, ys, (solo[0]?.z ?? 0) + 1.7);
      else if (n === 1 && pr && (sc.plan || 'moyen') === 'moyen') { g.position.set(px + 1.25, ys, (solo[0].z ?? 0) + 2.2); g.scale.setScalar(.75); g.rotation.y = -.35; }
      else g.position.set(px + 2.6, ys, .9);
    }
    // Panneau écrit : « panneau » contient le texte, posé à côté du premier personnage ou au centre
    if (sc.panneau && !ob.some((o) => String(o).match(/^(papier|distributeur)/))) { const k = 'ecrit:' + sc.panneau; if (!this.objets[k]) { const w = Math.min(5.4, 2 + sc.panneau.length * .2); this.objets[k] = groupe(boite(.25, 3, .25, '#7a4a2a', 0, 1.5, 0), doux(w, 1.5, .2, '#fff', 0, 3.5, 0), enseigne(sc.panneau, w - .3, 1.1, null, '#d92b26', 0, 3.5, .12)); this.s.add(this.objets[k]); } const g = this.objets[k]; g.visible = true; g.position.set(pr ? pr.position.x + 3 : 0, ys, pr ? -.6 : 0); }
    // Effets
    const fx = sc.effets || [], cible = pr ? pr.position : new THREE.Vector3(0, 0, 0);
    this.fumee.visible = fx.includes('pouf') && u < .75;
    if (this.fumee.visible) this.fumee.children.forEach((b, k) => { const e = 1 - Math.pow(1 - u / .75, 3), a = k * 2.4; b.position.set(cible.x + Math.cos(a) * (1 + e * 2.3), ys + .8 + hasard(k) * 4.2 + e, cible.z + .9 + Math.sin(a) * (1 + e * 1.4)); b.scale.setScalar(1.6 + e * .6); b.material.opacity = 1 - e; });
    this.feu.visible = fx.includes('explosion');
    if (this.feu.visible) { const e = 1 - Math.pow(1 - Math.min(1, u / 1.4), 3), hz = lieu === 'horizon'; this.feu.children.forEach((b, k) => { const a = k * 2.4, tige = k % 3 === 0; b.position.set(Math.cos(a) * e * (tige ? 1 : 4.4), (tige ? hasard(k) * 7 * e : 5 * e + 1.5 + hasard(k) * 2.4 * e), Math.sin(a) * e * 2); b.position.add(hz ? new THREE.Vector3(0, 2.4, -42) : new THREE.Vector3(0, 0, -5)); b.scale.setScalar((hz ? 1.7 : 2) * (.3 + e)); b.material.opacity = Math.max(0, 1 - Math.max(0, u - 1.1) * .55); }); }
    // Caméra
    let dep = { serré: [.9, 4.7, 7.4, 4.5], moyen: [1.6, 4.5, 13, 3.9], large: [3, 7.6, 23, 5.2], 'très large': [5, 21, 40, 7], 'contre-plongée': [2.2, 1.2, 10.5, 5.4], plongée: [2, 17, 12.5, 1.4], profil: [7.5, 3.6, 7, 3.6], ciel: [0, 1.6, 15, 9.5] }[sc.plan] || [1.6, 4.5, 13, 3.9];
    let [cx, cy, cz, ly] = dep; if (n > 1 && (sc.plan === 'serré' || sc.plan === 'moyen' || !sc.plan)) cz += n * 1.5; if (sc.plan === 'serré' && n === 1 && solo[0].fait === 'assis') { cy -= .35; ly -= .35; }
    if (n === 1 && solo[0].taille && ['serré', 'moyen', 'contre-plongée'].includes(sc.plan)) { cy *= solo[0].taille; ly *= solo[0].taille; }
    if (lieu === 'estrade') { cy += 1.4; ly += 1.4; if (sc.plan === 'large') cy += 1.5; } if (['serré', 'moyen', 'contre-plongée'].includes(sc.plan) && pr) { const z = solo[0].z ?? 0; cz += z; }
    cz *= .88; if (!dehors) { cz = Math.min(cz, 19); cy = Math.min(cy, 13); } const sens = i % 2 ? 1 : -1, choc = Math.max(0, 1 - u / .16), pres = 1.045 - q * .07 + choc * choc * .07;
    this.cam.position.set(mx * .8 + sens * (cx * 1.3 + q * .9), cy, cz * pres); let sx = 0, sy = 0;
    if (fx.includes('secousse') || fx.includes('explosion')) { const f = Math.max(0, 1 - u / 1.1) * .32; sx = Math.sin(u * 71) * f; sy = Math.sin(u * 93) * f; }
    // Mouvements lents : « survol » descend sur la rue, « avance » s'approche en douceur
    const dx = q * q * (3 - 2 * q); if (sc.plan === 'survol') { this.cam.position.set(7 - dx * 5, 27 - dx * 13, 33 - dx * 9); ly = 2; } else if (sc.plan === 'avance') { this.cam.position.set(mx + 1.6 - dx * 1.2, 5.4 - dx * .8, 21 - dx * 8); ly = 4; }
    this.cam.lookAt(mx + sx, ly + sy, solo[0]?.z && sc.plan !== 'large' ? solo[0].z : sc.plan === 'ciel' ? -4 : 0);
    this.fin.rend(this.s, this.cam, Math.max(26, cz * 2.2), L[4]);
    this.habille(t, i, sc, u, d, temps, dehors);
  }
  habille(t, i, sc, u, d, temps, dehors) {
    const { g, l, h } = this, k = l / 720; g.globalCompositeOperation = 'source-over'; g.drawImage(this.r.domElement, 0, 0, l, h);
    if (temps === 'souvenir') { g.globalCompositeOperation = 'color'; g.globalAlpha = .55; g.fillStyle = '#c9935a'; g.fillRect(0, 0, l, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    const texte = (m, x, y, taille, rempli, bord, ep, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.font = `800 ${taille}px ${POLICE}`; const w = g.measureText(m).width, mx = l * .88; if (w > mx) { taille *= mx / w; g.font = `800 ${taille}px ${POLICE}`; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 10 * k; g.shadowOffsetY = 5 * k; g.strokeStyle = bord; g.lineWidth = ep; g.strokeText(m, 0, 0); g.shadowColor = 'transparent'; g.fillStyle = rempli; g.fillText(m, 0, 0); g.restore(); };
    if (sc.gros) { const e = Math.min(1, u / .14), z = e < 1 ? .5 + e * .65 : 1.15 - Math.min(1, (u - .14) / .1) * .15; const c = { rouge: '#ff3b3b', jaune: '#ffdf2e', vert: '#4dff8b', blanc: '#ffffff' }[sc.couleur] || '#ffdf2e'; const li = String(sc.gros).split('|'); li.forEach((m, n) => texte(m.trim(), l / 2, h * .155 + n * 104 * k, 96 * k * z, c, '#1a1320', 20 * k, -.05)); }
    if (this.hist.sousTitres === false) return;
    const m = this.mots.find((x) => t >= x.a - .02 && t < x.b); if (!m) return;
    const e = Math.min(1, (t - m.a + .02) / .07); texte(m.m.replace(/(.)([!?])$/, '$1 $2'), l / 2, h * .655, 70 * k * (.82 + e * .18), '#ffffff', '#111', 15 * k);
  }
}

/* ---------- Sons fabriqués, sans fichier ---------- */
function joue(ctx, dest, nom, t0) {
  const env = (v, a, dur) => { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + a); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); g.connect(dest); return g; };
  const bruit = (dur, type, f1, f2, v, a = .005) => { const n = Math.ceil(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(); s.buffer = b; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f1, t0); f.frequency.exponentialRampToValueAtTime(f2, t0 + dur); s.connect(f); f.connect(env(v, a, dur)); s.start(t0); };
  const note = (f1, f2, dur, v, type = 'sine', dec = 0) => { const o = ctx.createOscillator(); o.type = type; const g = ctx.createGain(), T = t0 + dec; g.gain.setValueAtTime(.0001, T); g.gain.exponentialRampToValueAtTime(v, T + .01); g.gain.exponentialRampToValueAtTime(.0001, T + dur); o.frequency.setValueAtTime(f1, T); o.frequency.exponentialRampToValueAtTime(f2, T + dur); o.connect(g); g.connect(dest); o.start(T); o.stop(T + dur + .02); };
  ({
    pouf: () => { bruit(.35, 'lowpass', 2400, 200, .5); note(420, 90, .22, .35); },
    boum: () => { bruit(1.6, 'lowpass', 900, 50, .8); note(110, 28, 1.3, .8); },
    whoosh: () => bruit(.4, 'bandpass', 300, 3200, .4, .18),
    pop: () => note(320, 940, .09, .35),
    applaudissements: () => { for (let k = 0; k < 46; k++) { const n = 900, b = ctx.createBuffer(1, n, ctx.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.exp(-i / 130); const s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = .08 + Math.random() * .1; s.buffer = b; s.connect(g); g.connect(dest); s.start(t0 + Math.random() * 1.5); } },
    téléphone: () => { for (let k = 0; k < 8; k++) note(k % 2 ? 1175 : 988, k % 2 ? 1175 : 988, .07, .16, 'square', k * .075); },
    sirène: () => { note(440, 440, .4, .14, 'square'); note(585, 585, .4, .14, 'square', .42); },
    suspense: () => { note(73, 62, 1.9, .5, 'sawtooth'); note(110, 92, 1.9, .2, 'sine'); },
    raté: () => { note(330, 310, .25, .2, 'triangle'); note(294, 277, .25, .2, 'triangle', .27); note(220, 150, .7, .25, 'triangle', .54); },
  }[nom] || (() => {}))();
}
async function mixe(moteur, voix, taux = 44100) {
  const ctx = new OfflineAudioContext(2, Math.ceil(taux * (moteur.duree + .2)), taux), sfx = ctx.createGain(); sfx.gain.value = .5; sfx.connect(ctx.destination);
  if (voix) { const s = ctx.createBufferSource(); s.buffer = voix; s.connect(ctx.destination); s.start(0); }
  moteur.hist.scenes.forEach((s, i) => (s.sons || []).forEach((n) => joue(ctx, sfx, n, moteur.debuts[i] + .01)));
  return ctx.startRendering();
}
// Cale chaque plan sur une voix importée : part du poids des mots, puis s'accroche au silence le plus proche.
function aligne(voix, scenes) {
  const x = voix.getChannelData(0), pas = Math.round(voix.sampleRate * .02), n = Math.floor(x.length / pas), e = new Float32Array(n); let max = 0;
  for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < pas; k += 4) { const v = x[i * pas + k]; s += v * v; } e[i] = Math.sqrt(s / (pas / 4)); max = Math.max(max, e[i]); }
  const parle = Array.from(e, (v) => v > max * .06), tot = parle.reduce((a, b) => a + b, 0), cum = []; parle.reduce((a, b, i) => cum[i] = a + b, 0);
  const pauses = []; for (let i = 0; i < n; i++) if (!parle[i]) { let j = i; while (j < n && !parle[j]) j++; if (j - i >= 5) pauses.push([i, j]); i = j; }
  const p = scenes.map((s) => poidsTexte(s.texte)), P = p.reduce((a, b) => a + b, 0); let s = 0, der = 0; const debuts = [];
  p.forEach((w, i) => { let f = cum.findIndex((c) => c >= s / P * tot); if (f < 0) f = n - 1; if (i) { let best = null; for (const [a, b] of pauses) { const c = Math.abs(b - f) - Math.min(20, b - a); if (Math.abs(b - f) < 50 && (best === null || c < best[0])) best = [c, b]; } if (best && best[1] > der + 15) f = best[1]; f = Math.max(f, der + 12); } else f = 0; debuts.push(f * .02); der = f; s += w; });
  return { debuts, duree: voix.duration };
}
window.MaVille = { decor: VILLE, pret: VILLE.pret, Moteur, TROUPE, AIDE, mixe, joue, aligne, mots };
}
