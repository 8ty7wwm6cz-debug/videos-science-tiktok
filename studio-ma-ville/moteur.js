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

/* ---------- Décor ---------- */
const fenetresNuit = new THREE.MeshStandardMaterial({ color: C('#4f8fe0'), roughness: .25, emissive: C('#ffcf5a'), emissiveIntensity: 0 });
const arbre = (n = 1) => { const g = groupe(cyl(.28, .4, 2.4, '#7a4a2a', 0, 1.2, 0, 10)); for (let i = 0; i < 7; i++) g.add(boule(1.15, i % 2 ? '#3fae49' : '#57c458', Math.cos(i * 2.2 + n) * .95, 3.1 + hasard(i + n) * 1.7, Math.sin(i * 2.2 + n) * .9)); return g; };
const haie = (l) => { const g = groupe(doux(l, 1.5, 1.2, '#36a045', 0, .75, 0, .2)); for (let i = 0; i < l * 2.2; i++) g.add(boule(.24, i % 2 ? '#4dbb56' : '#2f9340', (hasard(i) - .5) * l, .3 + hasard(i + 9) * 1.2, .55)); return g; };
const lampadaire = () => groupe(cyl(.1, .16, 6, '#28304a', 0, 3, 0, 10), boite(1.2, .12, .12, '#28304a', .5, 6, 0), boule(.34, lueur('#fff3c4', .7), 1, 5.75, 0));
function fenetre(x, y, z, w = 1.7, h = 2) {
  return groupe(boite(w + .35, h + .35, .16, '#ffffff', x, y, z), boite(w, h, .2, fenetresNuit, x, y, z + .02), boite(.1, h, .24, '#ffffff', x, y, z + .03), boite(w, .1, .24, '#ffffff', x, y, z + .03));
}
function maison(mur, toit, porte, w = 9) {
  const g = groupe(boite(w, 8.4, 6, mur, 0, 4.2, 0));
  for (let i = 0; i < 9; i++) g.add(boite(w + .06, .05, 6.06, mat(mur, { opacity: 1, roughness: 1 }), 0, .9 + i * .9, 0));
  const s = new THREE.Shape(); s.moveTo(-w / 2 - .7, 0); s.lineTo(w / 2 + .7, 0); s.lineTo(0, 3.6); s.closePath();
  const t = new THREE.ExtrudeGeometry(s, { depth: 7, bevelEnabled: false }); g.add(maille(t, mat(toit), 0, 8.4, -3.5));
  g.add(boite(2, 3.4, .3, '#fff', 0, 1.9, 3), boite(1.6, 3.1, .36, porte, 0, 1.8, 3.02), boule(.12, '#f7c93b', .5, 1.8, 3.26), boite(2.8, .3, 1.4, '#e6e2dc', 0, .15, 3.7), boite(3, .25, 1.6, toit, 0, 4, 3.7));
  g.add(fenetre(-w / 2 + 1.7, 2.3, 3), fenetre(w / 2 - 1.7, 2.3, 3), fenetre(-w / 2 + 1.7, 6.2, 3), fenetre(0, 6.2, 3), fenetre(w / 2 - 1.7, 6.2, 3), boite(1, 2.4, 1, '#a8574a', w / 4, 11, -1));
  return g;
}
const voiture = (c) => { const g = groupe(doux(4.4, 1, 2, c, 0, 1, 0, .2), doux(2.4, .9, 1.8, '#9fd0f5', -.2, 1.85, 0, .2)); for (const x of [-1.4, 1.4]) for (const z of [-.95, .95]) { const r = cyl(.48, .48, .3, '#23252e', x, .5, z); r.rotation.x = Math.PI / 2; g.add(r); } return g; };
const sol = (w, d, c, y = 0, z = 0) => { const o = boite(w, .2, d, c, 0, y - .1, z); o.castShadow = false; return o; };
function nuages() { const g = groupe(); const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .93 }); g.userData.m = m; for (let i = 0; i < 9; i++) { const n = groupe(); for (let k = 0; k < 5; k++) { const b = boule(2.2, m, (k - 2) * 2.2, hasard(i * 7 + k) * 1.3, 0); b.scale.set(1, .55 + hasard(k + i) * .35, .7); b.castShadow = b.receiveShadow = false; n.add(b); } g.add(place(n, (i - 4) * 17 + hasard(i) * 8, 17 + hasard(i + 3) * 17, -55, 0, .7 + hasard(i + 5) * .6)); } return g; }
function rangee(z, n = 5) {
  const p = [['#ffb7c9', '#7d4a8f', '#fff2b8'], ['#8fd0f2', '#2f5d9b', '#e8402a'], ['#fff0b3', '#d8663f', '#2f8f83'], ['#b7e3c0', '#3e7a5e', '#f7a823'], ['#c9b8f0', '#54438f', '#ff7fb0']];
  return Array.from({ length: n }, (_, i) => { const q = p[(i + 1) % 5]; return place(maison(...q), (i - (n - 1) / 2) * 10.5, 0, z); });
}
function immeubles(z, n = 14) { return Array.from({ length: n }, (_, i) => { const h = 8 + hasard(i + 2) * 12; return boite(6, h, 5, ['#9fbfe6', '#b8c8ea', '#a9b6e0'][i % 3], (i - n / 2) * 7, h / 2, z - hasard(i) * 8); }); }
function interieur(mur, plinthe, solc, ...objets) {
  const murs = groupe(boite(26, 24, .4, mur, 0, 12, -6), boite(.4, 24, 22, mur, -9, 12, 4), boite(.4, 24, 22, mur, 9, 12, 4)); murs.children.forEach((m) => { m.castShadow = false; });
  return groupe(sol(26, 22, solc), murs, boite(26, .7, .5, plinthe, 0, .35, -5.9), objets);
}
const cadre = (c, x, y, w = 2.2, h = 2.8) => groupe(boite(w, h, .15, '#6b4226', x, y, -5.72), boite(w - .35, h - .35, .18, c, x, y, -5.7));
const table = (c = '#c98a4b') => groupe(cyl(1.7, 1.7, .22, c, 0, 2.5, 0, 32), cyl(.2, .2, 2.4, '#5b3a22', 0, 1.2, 0), cyl(.8, 1, .15, '#5b3a22', 0, .1, 0));
const lit = (c) => groupe(doux(4.2, 1, 7, '#7a4a2a', 0, .6, 0), doux(4, .7, 6.8, '#fff', 0, 1.3, 0, .2), doux(4.15, .8, 4.6, c, 0, 1.36, 1.2, .2), doux(4.4, 3.4, .5, '#7a4a2a', 0, 1.7, -3.5), doux(2.6, .5, 1.3, '#f4f7fb', 0, 1.85, -2.5, .2));
const LIEUX = {
  rue: () => groupe(sol(160, 120, '#6fce55', 0, -30), sol(160, 7, '#cfd3dc', .1, 0), sol(160, 14, '#4b5162', .06, 10.6), Array.from({ length: 20 }, (_, i) => boite(3, .04, .35, '#ffd84a', (i - 10) * 7, .1, 10)), Array.from({ length: 34 }, (_, i) => boite(.06, .03, 7, '#aeb3c0', (i - 17) * 4, .21, 0)), rangee(-13, 7), Array.from({ length: 7 }, (_, i) => [place(haie(3.4), (i - 3) * 10.5 - 3.4, 0, -5.2), place(haie(3.4), (i - 3) * 10.5 + 3.4, 0, -5.2), place(arbre(i), (i - 3) * 10.5 + 5.2, 0, -7)]), place(lampadaire(), -5, 0, -3), place(lampadaire(), 9, 0, -3), place(voiture('#e8402a'), -11, .1, 6.4), place(voiture('#2f7fd8'), 12, .1, 6.4)),
  place: () => {
    const g = groupe(sol(160, 130, '#6fce55', 0, -20), sol(56, 44, '#e2cfae', .08, -2), Array.from({ length: 12 }, (_, i) => boite(56, .03, .07, '#c9b28d', 0, .19, i * 3.6 - 22)), Array.from({ length: 14 }, (_, i) => boite(.07, .03, 44, '#c9b28d', (i - 7) * 4, .19, -2)));
    const m = groupe(boite(22, 10, 8, '#f0ebdf', 0, 6, -4), Array.from({ length: 5 }, (_, i) => boite(24 + i * .8, .4, 6 + i * 1.4, '#d9d2c3', 0, 1.8 - i * .4, 1)), Array.from({ length: 6 }, (_, i) => groupe(cyl(.6, .68, 8, '#fffdf6', (i - 2.5) * 3.8, 6, 1.6), boite(1.6, .4, 1.6, '#fffdf6', (i - 2.5) * 3.8, 10, 1.6), boite(1.6, .4, 1.6, '#fffdf6', (i - 2.5) * 3.8, 2.2, 1.6))), boite(23, 1.6, 4.6, '#fffdf6', 0, 11, .6), boite(3, 5, .4, '#8f2f3a', 0, 4.4, .1), fenetre(-7.6, 6, 0), fenetre(-3.8, 6, 0), fenetre(3.8, 6, 0), fenetre(7.6, 6, 0), enseigne('MAIRIE', 8, 1.3, null, '#1d2f6b', 0, 11, 2.95));
    const s = new THREE.Shape(); s.moveTo(-12, 0); s.lineTo(12, 0); s.lineTo(0, 3.6); m.add(maille(new THREE.ExtrudeGeometry(s, { depth: 4.6, bevelEnabled: false }), mat('#e6decb'), 0, 11.8, -1.7), cyl(1.1, 1.1, .3, '#fff', 0, 13.2, 3)); m.children.at(-1).rotation.x = Math.PI / 2;
    for (const x of [-6, 6]) m.add(boite(.95, 4, .1, '#2456c8', x - .95, 6, 3), boite(.95, 4, .1, '#fff', x, 6, 3), boite(.95, 4, .1, '#d92b26', x + .95, 6, 3));
    g.add(place(m, 0, 0, -16)); for (const x of [-15, -20, 15, 20]) g.add(place(arbre(x), x, 0, -10 + Math.abs(x) % 4)); g.add(place(lampadaire(), -9, 0, -4), place(lampadaire(), 9, 0, -4, Math.PI), place(maison('#8fd0f2', '#2f5d9b', '#e8402a'), -25, 0, -18), place(maison('#ffb7c9', '#7d4a8f', '#fff2b8'), 25, 0, -18));
    return g;
  },
  estrade: () => { const g = LIEUX.place(); g.add(boite(11, 1.4, 6, '#a8663a', 0, .7, -1.5), boite(11.1, .3, 6.1, '#c98a4b', 0, 1.4, -1.5), boite(1.8, 2.3, 1, '#8f2f3a', -2.9, 2.6, .4), enseigne('DISCOURS', 5, .8, '#f7c93b', '#1d2f6b', 0, .72, 1.56)); return g; },
  chambre: () => interieur('#7fb4ea', '#fff', '#c98a4b', place(lit('#f7a823'), 0, 0, -2), fenetre(-5, 6.5, -5.7, 2.6, 3), cadre('#e8402a', 4.6, 7), boite(1.8, 1.8, 1.8, '#7a4a2a', 3.6, .9, -4.6), cyl(.5, .8, .9, lueur('#ffe08a', .5), 3.6, 2.8, -4.6)),
  restaurant: () => interieur('#c9423a', '#5b2a22', '#e9d2a8', place(table('#fff'), -5.4, 0, -2), place(table('#fff'), 5.4, 0, -2), place(table('#fff'), 5.6, 0, 3.6), boule(.3, '#f7c93b', -5.4, 2.9, -2), cyl(.5, .3, .5, '#fff', 5.4, 2.85, -2), enseigne('CHEZ LULU', 7, 1.3, '#fff3d6', '#c9423a', 0, 9.4, -5.7), cadre('#ffd84a', -5.5, 6.2), cadre('#57c458', 5.5, 6.2), [-4, 0, 4].map((x) => groupe(cyl(.03, .03, 3, '#333', x, 11.5, -2), cyl(.3, .9, .7, lueur('#ffcf5a', .6), x, 9.9, -2)))),
  hopital: () => interieur('#8fd6ca', '#2f8f83', '#eef4f6', place(lit('#8fd0c8'), -5, 0, -1.6), boite(3, .9, .2, '#e8402a', 4.4, 8, -5.7), boite(.9, 3, .22, '#e8402a', 4.4, 8, -5.7), enseigne('URGENCES', 5.4, 1.1, '#4fb3a5', '#fff', -3, 9.4, -5.7), boite(1.8, 1.4, .8, '#2b3550', 4.6, 4.4, -4.6), boite(1.5, 1.1, .1, lueur('#35e07a', .5), 4.6, 4.4, -4.17), cyl(.1, .1, 3.8, '#aab4c0', 4.6, 1.9, -4.6)),
  bureau: () => interieur('#2f7a63', '#1d4d3c', '#a8663a', boite(7, .4, 2.8, '#7a4a2a', 0, 2.7, 1.2), boite(6.4, 2.5, 2, '#8f5a34', 0, 1.3, 1.2), enseigne('M. LE MAIRE', 2.8, .6, '#f7c93b', '#1d2f6b', 0, 2.1, 2.24), fenetre(-5, 6.5, -5.7, 2.6, 3.4), cadre('#f7c93b', 0, 7.4, 3, 3.6), boite(.9, 3.4, .1, '#2456c8', 4.4, 6, -5.6), boite(.9, 3.4, .1, '#fff', 5.3, 6, -5.6), boite(.9, 3.4, .1, '#d92b26', 6.2, 6, -5.6)),
  salon: () => interieur('#ffd9a0', '#fff', '#b97a4a', doux(7, 1.4, 2.6, '#e0567f', 0, .9, -3.6, .25), doux(7, 2.6, .9, '#e0567f', 0, 2, -4.8, .25), doux(.9, 2.2, 2.8, '#c9446b', -3.6, 1.2, -3.6, .2), doux(.9, 2.2, 2.8, '#c9446b', 3.6, 1.2, -3.6, .2), cadre('#7fb4ea', -3, 7.4), cadre('#57c458', 0, 7.8), cadre('#c9b8f0', 3, 7.4), sol(9, 7, '#7fc7b8', .12, 1.6), place(arbre(3), 6.8, 0, -4, 0, .8)),
  ecole: () => interieur('#f6e7b4', '#57a0d8', '#d6b27c', boite(10, 4.6, .3, '#2e6b4f', 0, 6.6, -5.7), boite(10.4, .3, .5, '#7a4a2a', 0, 4.2, -5.6), enseigne('LEÇON DU JOUR', 8, 1.4, null, '#fff', 0, 7.4, -5.5), boite(4, 2.4, 1.6, '#c98a4b', -5.4, 1.2, -3.2), place(table('#57a0d8'), 5.6, 0, 2.6, 0, .8)),
  magasin: () => interieur('#bfe6f5', '#e8402a', '#f1f3f5', [-5.6, 0, 5.6].map((x, k) => groupe(boite(4.6, 6.6, 1.2, '#fff', x, 3.3, -5), Array.from({ length: 12 }, (_, i) => doux(.8, 1.1, .8, ['#e8402a', '#f7c93b', '#57c458', '#2f7fd8', '#e0567f'][(i + k) % 5], x - 1.5 + (i % 4), 1.2 + Math.floor(i / 4) * 2, -4.3)))), enseigne('SUPER PRIX', 8, 1.4, '#e8402a', '#fff', 0, 9.2, -5.7)),
  horizon: () => { const v = groupe(immeubles(0, 9)); v.scale.setScalar(.42); return groupe(sol(200, 60, '#6fce55', 0, -10), place(boule(14, '#57b84a', 0, 0, 0), -16, -9, -34), place(boule(14, '#4aa844', 0, 0, 0), 17, -10, -36), place(v, 0, 1.4, -44), sol(60, 14, '#7ccf5c', 1.4, -44), boite(3, .06, 50, '#e2cfae', 0, .05, -20), place(arbre(1), -7, 0, -8), place(arbre(4), 8, 0, -12), Object.assign(groupe(boite(.3, 3, .3, '#7a4a2a', 4, 1.5, -2), enseigne('POINT RELAIS', 3.4, .9, '#f7c93b', '#1d2f6b', 4, 3, -1.8)), { name: 'relais' })); },
};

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
  papier: () => groupe(boite(2.2, 1.7, .04, '#fffbe6', 0, 0, 0), enseigne('VOUS ÉTIEZ ABSENTS', 2, .45, null, '#d92b26', 0, .45, .03), [0, -.25, -.5].map((y) => boite(1.6, .06, .01, '#9aa3b5', 0, y, .03))),
  telephone: () => groupe(doux(.45, .9, .12, '#1b1d2a', 0, 0, 0, .04), boite(.36, .7, .02, lueur('#7fd6ff', .7), 0, 0, .07)),
  meteorite,
  pigeon: () => pigeon(), chat: () => chat(), pigeons: () => groupe(Array.from({ length: 11 }, (_, i) => place(pigeon(i), (i % 4 - 1.5) * 2.1 + (i % 3) * .3, 0, Math.floor(i / 4) * 1.9 - 1, (hasard(i) - .5) * .9, .8))),
  croissant: () => croissant(), croissants: () => groupe(Array.from({ length: 26 }, (_, i) => place(croissant(), (hasard(i) - .5) * 9, .3 + hasard(i + 5) * .9, (hasard(i + 9) - .5) * 5, hasard(i + 3) * 6, 1.1))),
  baguette: () => groupe(Object.assign(doux(3, .5, .5, '#d98a35', 0, .3, 0, .2)), [-1, -.5, 0, .5, 1].map((x) => { const e = boite(.1, .06, .5, '#f6d79a', x, .56, 0); e.rotation.y = .6; return e; })),
  poivre: () => groupe(cyl(.42, .5, 1.1, '#f4f7fb', 0, .55, 0), cyl(.3, .44, .4, '#8b95a5', 0, 1.3, 0), enseigne('POIVRE', .8, .3, '#2b2b33', '#fff', 0, .6, .52)),
  chaise: () => groupe(doux(2.1, .3, 2, '#e8402a', 0, 1.5, .1, .1), doux(2.1, 2.6, .3, '#e8402a', 0, 2.9, -1.05, .1), [-.85, .85].map((x) => [-.75, .95].map((z) => boite(.22, 1.4, .22, '#7a4a2a', x, .7, z)))),
  micro: () => groupe(cyl(.05, .05, 3.4, '#28304a', 0, 1.7, 0), cyl(.5, .6, .12, '#28304a', 0, .06, 0), boule(.3, '#3a4055', 0, 3.6, 0)),
  poteau: () => groupe(cyl(.2, .26, 3, '#7a4a2a', 0, 1.5, 0), boite(1.6, .16, 1.6, '#5b3a22', 0, 2.95, 0)),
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
  lieux: Object.keys(LIEUX), objets: Object.keys(OBJETS),
  gestes: ['attend', 'parle', 'crie', 'téléphone', 'marche', 'court', 'saute', 'salue', 'applaudit', 'tremble', 'pointe', 'regarde en haut', 'assis', 'couché', 'tombe', 'se cache', 'lit', 'porte', 'danse'],
  airs: ['content', 'choqué', 'inquiet', 'fâché', 'clin', 'rire', 'dort', 'blasé'],
  plans: ['moyen', 'serré', 'large', 'très large', 'contre-plongée', 'plongée', 'profil', 'ciel'],
  temps: ['jour', 'nuit', 'pluie', 'éclipse', 'souvenir', 'couchant'],
  sons: ['pouf', 'boum', 'ding', 'whoosh', 'pop', 'applaudissements', 'téléphone', 'sirène', 'suspense', 'raté'],
  effets: ['pouf', 'secousse', 'explosion'],
  coiffures: ['courte', 'pics', 'longue', 'bigoudis', 'afro', 'chignon', 'chauve'],
  chapeaux: ['aucun', 'casquette', 'maire', 'pompier', 'police', 'chantier', 'docteur', 'serviette', 'couronne', 'caisse'],
  tenues: ['simple', 'livreur', 'maire', 'blouse', 'salopette', 'uniforme', 'robe', 'serviette'],
};
const CIELS = { jour: ['#2f8fea', '#bfe6ff'], nuit: ['#0b1440', '#33438f'], pluie: ['#66788f', '#aab6c2'], éclipse: ['#150f2e', '#8a3b3f'], souvenir: ['#c49a5a', '#f0dcae'], couchant: ['#5a55b8', '#ffa66b'] };
const LUMIERE = { jour: ['#fff0d2', 1.5, .6], nuit: ['#8fa8ff', .7, .34], pluie: ['#dfe8f2', .9, .7], éclipse: ['#ff9a6b', .65, .36], souvenir: ['#ffe2ae', 1.35, .6], couchant: ['#ffc08a', 1.5, .55] };

const mots = (t) => (t || '').replace(/[«»"“”…]/g, ' ').replace(/\s+([!?:;.,])/g, '$1').split(/\s+/).map((m) => m.replace(/^[-–—.,;:!?]+|[.,;:]+$/g, '')).filter(Boolean);
const poids = (m) => 1.6 + m.length;
const poidsTexte = (t) => mots(t).reduce((s, m) => s + poids(m), 0) + (/[.!?…]\s*»?\s*$/.test(t || '') ? 3 : 1);

class Moteur {
  constructor(toileSortie, { l = 720, h = 1280, ombre = 2048 } = {}) {
    this.l = l; this.h = h; this.sortie = toileSortie; toileSortie.width = l; toileSortie.height = h; this.g = toileSortie.getContext('2d');
    const r = this.r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(l, h, false); r.outputEncoding = THREE.sRGBEncoding; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const s = this.s = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(40, l / h, .1, 220);
    this.hemi = new THREE.HemisphereLight('#dff0ff', '#a98f6a', .8); const d = this.sun = new THREE.DirectionalLight('#fff', 2); d.position.set(10, 20, 14); d.castShadow = true; d.shadow.mapSize.set(ombre, ombre); d.shadow.bias = -.0006; d.shadow.normalBias = .04; Object.assign(d.shadow.camera, { left: -20, right: 20, top: 24, bottom: -12, far: 80 });
    s.add(this.hemi, d); this.nuages = nuages(); s.add(this.nuages);
    this.ciels = {}; for (const [k, [a, b]] of Object.entries(CIELS)) this.ciels[k] = toile(8, 256, (g) => { const q = g.createLinearGradient(0, 0, 0, 200); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, 8, 256); });
    this.lieux = {}; this.persos = {}; this.objets = {}; this.fumee = groupe(); this.feu = groupe();
    for (let i = 0; i < 16; i++) { const b = boule(.8, new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, roughness: 1 }), 0, 0, 0); b.castShadow = false; this.fumee.add(b); }
    for (let i = 0; i < 30; i++) { const b = boule(.8, new THREE.MeshBasicMaterial({ color: ['#ff5a1a', '#ffb02e', '#ffe27a', '#5b4a4a'][i % 4], transparent: true }), 0, 0, 0); b.castShadow = false; this.feu.add(b); }
    s.add(this.fumee, this.feu); this.foule = [];
  }
  charge(histoire) {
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
    const lieu = LIEUX[sc.lieu] ? sc.lieu : 'rue', temps = CIELS[sc.temps] ? sc.temps : 'jour', dehors = ['rue', 'place', 'estrade', 'horizon'].includes(lieu);
    if (!this.lieux[lieu]) this.s.add(this.lieux[lieu] = LIEUX[lieu]());
    for (const [k, g] of Object.entries(this.lieux)) g.visible = k === lieu;
    for (const g of [...Object.values(this.persos), ...this.foule, ...Object.values(this.objets)]) if (g) g.visible = false;
    this.nuages.visible = dehors; this.nuages.position.x = t * .5; this.nuages.userData.m.color.set({ nuit: '#5a6bb0', éclipse: '#6b3b52', pluie: '#8794a3', souvenir: '#fff1cf', couchant: '#ffd3bd' }[temps] || '#ffffff');
    this.s.background = this.ciels[temps]; const L = LUMIERE[temps]; this.sun.color.set(L[0]); this.sun.intensity = dehors ? L[1] : L[1] * .62; this.hemi.intensity = dehors ? L[2] : L[2] * 1.25;
    fenetresNuit.emissiveIntensity = temps === 'nuit' || temps === 'éclipse' ? .9 : 0;
    if (lieu === 'horizon') this.lieux.horizon.getObjectByName('relais').visible = this.hist.scenes.some((x) => /point relais/i.test(x.texte));
    // Acteurs
    const act = sc.acteurs || [], ys = lieu === 'estrade' ? 1.55 : .1, solo = act.filter((a) => a.qui !== 'foule'), n = solo.length; let mx = 0, vus = {};
    solo.forEach((a, k) => {
      vus[a.qui] = (vus[a.qui] || 0) + 1; const g = this.acteur(a.qui, vus[a.qui]), ecart = n > 2 ? 3 : 3.8, x = a.x ?? (k - (n - 1) / 2) * ecart; mx += x / n;
      const ry = a.vers === 'dos' ? Math.PI : a.vers === 'droite' ? 1.2 : a.vers === 'gauche' ? -1.2 : a.vers === 'face' || n === 1 ? 0 : (x > 0 ? -.38 : .38);
      g.userData.base = { p: new THREE.Vector3(x, ys + (a.y || 0), a.z ?? 0), ry }; g.userData.d = d; g.visible = true; g.scale.setScalar(a.taille || 1); pose(g, a, u, k);
    });
    const fo = act.find((a) => a.qui === 'foule');
    if (fo) for (let k = 0; k < 12; k++) { const g = this.passant(k), dos = fo.vers === 'dos', devant = lieu === 'estrade'; g.visible = true; g.userData.base = { p: new THREE.Vector3((k % 4 - 1.5) * 2.9 + (Math.floor(k / 4) % 2) * 1.1, .1, (devant ? 4.2 : dos ? 2 : -3.4) + Math.floor(k / 4) * (devant || dos ? 2 : -2.6) + hasard(k) * .7), ry: (dos || devant ? Math.PI : 0) + (hasard(k + 4) - .5) * .4 }; g.userData.d = d; pose(g, fo, u, k); }
    // Objets
    const ob = sc.objets || [], pr = solo[0] && this.persos[solo[0].qui + '1'];
    for (const o of ob) {
      const [k, mode] = String(o).split('-'); if (!OBJETS[k]) continue; const g = this.objet(k); g.visible = true; g.rotation.set(0, 0, 0); g.scale.setScalar(1);
      const px = pr ? pr.position.x : 0;
      if (k === 'meteorite') {
        const f = g.userData.flammes, tr = mode === 'part' ? -1 : 1; let y = 26 - q * 9, z = -12, x = 3 - q * 3, feu = 1;
        if (mode === 'arrive') { const e = 1 - Math.pow(1 - Math.min(1, u / Math.min(d, .9)), 3); y = 30 - e * 20.5; z = -4; x = 0; feu = Math.max(.12, 1 - e); }
        if (mode === 'sonne') { y = 9.5 + Math.sin(u * 3) * .25; z = -4; x = 0; feu = .12; g.rotation.z = Math.sin(u * 3) * .05; }
        if (mode === 'part') { const e = Math.max(0, u - .2) / d; y = 9.5 + e * e * 34; z = -4 - e * 20; x = e * 12; feu = .5 + e; }
        g.position.set(x, y + (dehors ? 0 : 0), z);
        f.children.forEach((b, m) => { const v = (hasard(m) + u * 1.7) % 1, a = hasard(m + 40) * 6.28, R = 4.2 * (1 - v * .7); b.position.set(Math.cos(a) * R, tr * (2 + v * 13) * feu, Math.sin(a) * R - 1); b.scale.setScalar((1.2 - v) * Math.min(1, feu * 1.4)); });
      } else if (k === 'toilettes' || k === 'chaise') { g.position.set(px, ys, (solo[0]?.z ?? 0) - .1); if (pr) g.rotation.y = pr.rotation.y; }
      else if (k === 'papier') { const c = mode === 'tombe'; if (c) { g.scale.setScalar(1.5); g.position.set(Math.sin(u * 3.5) * .9, Math.max(1.4, 7.5 - u * 4.6), 1); g.rotation.set(-.2, 0, Math.sin(u * 3.5) * .5); } else { g.position.set(px, ys + 3.05, (solo[0]?.z ?? 0) + 1.75); g.rotation.x = -.18; } }
      else if (k === 'baguette' && solo[0]?.fait === 'porte') { g.position.set(px, ys + 2.9, (solo[0].z ?? 0) + 1.9); g.rotation.z = .25; }
      else if (k === 'colis' && solo[0]?.fait === 'porte') g.position.set(px, ys + 2.2 + pr.userData.j.corps.position.y, 1.75);
      else if (k === 'telephone') { if (solo[0]?.fait === 'téléphone') { pr.updateMatrixWorld(true); const v = new THREE.Vector3(0, -1.75, .1); pr.userData.j.bd.localToWorld(v); g.position.copy(v); g.rotation.set(0, .6, .2); } else { g.position.set(px + 1.4, ys + 3.1 + Math.abs(Math.sin(u * 40)) * .06, 1.6); g.scale.setScalar(1.5); g.rotation.z = Math.sin(u * 50) * .12; } }
      else if (k === 'lit') g.position.set(px, 0, (solo[0]?.z ?? 0) + 1.2);
      else if (k === 'voiture' || k === 'camion') { g.position.set((u - d / 2) * -7, .1, 5.4); g.rotation.y = Math.PI; if (k === 'camion') g.position.z = -4.5 + 2; }
      else if (k === 'pigeons' || k === 'croissants') { g.position.set(0, ys, pr ? 3.2 : 1); if (k === 'pigeons') g.children.forEach((b, m) => { b.position.y = Math.max(0, Math.sin(u * 9 + m * 2)) * .25; }); }
      else if (k === 'croissant' && mode === 'tombe') g.children.length && (g.position.set(px + Math.sin(u * 2) * .4, Math.max(.2, 8 - u * 7), 2), g.rotation.set(u * 3, u * 2, 0), g.scale.setScalar(1.8));
      else if (k === 'pigeon' && mode === 'tete' && pr) { pr.updateMatrixWorld(true); const v = new THREE.Vector3(0, 1.35, 0); pr.userData.j.tete.localToWorld(v); g.position.copy(v); g.scale.setScalar(.8); g.rotation.y = pr.rotation.y; }
      else if ((k === 'pigeon' || k === 'chat') && !pr) { const poteau = this.objet('poteau'); poteau.visible = true; poteau.position.set(0, ys, 0); g.position.set(0, ys + 3, 0); g.rotation.y = Math.sin(u * 2.4) * .3; g.scale.setScalar(1.1); }
      else if (k === 'micro') g.position.set(px + .9, ys, (solo[0]?.z ?? 0) + 1.7);
      else if (n === 1 && pr && (sc.plan || 'moyen') === 'moyen') { g.position.set(px + 1.25, ys, (solo[0].z ?? 0) + 2.2); g.scale.setScalar(.75); g.rotation.y = -.35; }
      else g.position.set(px + 2.6, ys, .9);
    }
    // Panneau écrit : « panneau » contient le texte, posé à côté du premier personnage ou au centre
    if (sc.panneau) { const k = 'ecrit:' + sc.panneau; if (!this.objets[k]) { const w = Math.min(5.4, 2 + sc.panneau.length * .2); this.objets[k] = groupe(boite(.25, 3, .25, '#7a4a2a', 0, 1.5, 0), doux(w, 1.5, .2, '#fff', 0, 3.5, 0), enseigne(sc.panneau, w - .3, 1.1, null, '#d92b26', 0, 3.5, .12)); this.s.add(this.objets[k]); } const g = this.objets[k]; g.visible = true; g.position.set(pr ? pr.position.x + 3 : 0, ys, pr ? -.6 : 0); }
    // Effets
    const fx = sc.effets || [], cible = pr ? pr.position : new THREE.Vector3(0, 0, 0);
    this.fumee.visible = fx.includes('pouf') && u < .75;
    if (this.fumee.visible) this.fumee.children.forEach((b, k) => { const e = 1 - Math.pow(1 - u / .75, 3), a = k * 2.4; b.position.set(cible.x + Math.cos(a) * (1 + e * 2.3), ys + .8 + hasard(k) * 4.2 + e, cible.z + .9 + Math.sin(a) * (1 + e * 1.4)); b.scale.setScalar(1.6 + e * .6); b.material.opacity = 1 - e; });
    this.feu.visible = fx.includes('explosion');
    if (this.feu.visible) { const e = 1 - Math.pow(1 - Math.min(1, u / 1.4), 3), hz = lieu === 'horizon'; this.feu.children.forEach((b, k) => { const a = k * 2.4, tige = k % 3 === 0; b.position.set(Math.cos(a) * e * (tige ? 1 : 4.4), (tige ? hasard(k) * 7 * e : 5 * e + 1.5 + hasard(k) * 2.4 * e), Math.sin(a) * e * 2); b.position.add(hz ? new THREE.Vector3(0, 2.4, -42) : new THREE.Vector3(0, 0, -5)); b.scale.setScalar((hz ? 1.7 : 2) * (.3 + e)); b.material.opacity = Math.max(0, 1 - Math.max(0, u - 1.1) * .55); }); }
    // Caméra
    let dep = { serré: [.5, 4.5, 5.6, 4.55], moyen: [.6, 3.9, 9.6, 3.35], large: [1, 5.2, 16.5, 4], 'très large': [2, 8, 27, 6.4], 'contre-plongée': [1.5, 1.1, 8, 4.7], plongée: [1.5, 13, 9.5, 1.6], profil: [7.5, 3.6, 7, 3.6], ciel: [0, 1.6, 15, 9.5] }[sc.plan] || [.6, 3.9, 9.6, 3.35];
    let [cx, cy, cz, ly] = dep; if (n > 1 && (sc.plan === 'serré' || sc.plan === 'moyen' || !sc.plan)) cz += n * 1.5; if (sc.plan === 'serré' && n === 1 && solo[0].fait === 'assis') { cy -= .35; ly -= .35; }
    if (n === 1 && solo[0].taille && ['serré', 'moyen', 'contre-plongée'].includes(sc.plan)) { cy *= solo[0].taille; ly *= solo[0].taille; }
    if (lieu === 'estrade') { cy += 1.4; ly += 1.4; if (sc.plan === 'large') { cy += 3.6; cz += 3; ly -= .9; } } if (['serré', 'moyen', 'contre-plongée'].includes(sc.plan) && pr) { const z = solo[0].z ?? 0; cz += z; }
    const sens = i % 2 ? 1 : -1, choc = Math.max(0, 1 - u / .16), pres = 1.045 - q * .07 + choc * choc * .07;
    this.cam.position.set(mx * .8 + sens * (cx + q * .35), cy, cz * pres); let sx = 0, sy = 0;
    if (fx.includes('secousse') || fx.includes('explosion')) { const f = Math.max(0, 1 - u / 1.1) * .32; sx = Math.sin(u * 71) * f; sy = Math.sin(u * 93) * f; }
    this.cam.lookAt(mx + sx, ly + sy, solo[0]?.z && sc.plan !== 'large' ? solo[0].z : sc.plan === 'ciel' ? -4 : 0);
    this.r.render(this.s, this.cam);
    this.habille(t, i, sc, u, d, temps, dehors);
  }
  habille(t, i, sc, u, d, temps, dehors) {
    const { g, l, h } = this, k = l / 720; g.globalCompositeOperation = 'source-over'; g.drawImage(this.r.domElement, 0, 0, l, h);
    if (temps === 'pluie' && dehors) { g.strokeStyle = 'rgba(235,245,255,.5)'; g.lineWidth = 2 * k; g.beginPath(); for (let n = 0; n < 90; n++) { const y = ((hasard(n + 7) + t * (1.6 + hasard(n))) % 1) * h * 1.1 - 60, x = hasard(n + 90) * l * 1.1 - y * .08; g.moveTo(x, y); g.lineTo(x - 5 * k, y + 46 * k); } g.stroke(); }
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
    ding: () => { note(880, 878, .9, .32); note(1760, 1758, .5, .1); note(698, 696, 1.2, .32, 'sine', .42); note(1396, 1394, .6, .1, 'sine', .42); },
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
window.MaVille = { Moteur, TROUPE, AIDE, mixe, joue, aligne, mots };
}
