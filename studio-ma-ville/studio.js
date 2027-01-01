// Interface du studio : édition, aperçu, voix, écriture par Claude, export MP4.
{
const $ = (i) => document.getElementById(i), V = window.MaVille, A = V.AIDE, IPS = 60;
const copie = (o) => JSON.parse(JSON.stringify(o)), borne = (v, a, b) => Math.max(a, Math.min(b, v));
const opt = (sel, liste, val) => { sel.replaceChildren(...liste.map((x) => { const [v, n] = Array.isArray(x) ? x : [x, x]; return new Option(n, v, false, v === val); })); };
const cree = (t, p = {}, ...e) => { const o = Object.assign(document.createElement(t), p); o.append(...e); return o; };
const VIDE = () => ({ titre: 'Nouvelle histoire', scenes: [{ texte: 'Dans ma ville, il y a une règle.', lieu: 'rue', plan: 'moyen', temps: 'jour', acteurs: [{ qui: 'moi', fait: 'parle', air: 'content' }] }] });
let hist, plan = 0, t = 0, lit = false, voix = null, source = null, ctx = null, passe = [], moteur, ids = [], moi = 'exemple', film = null, stop = false, occupe = false, db = null, dbVersion = '';

/* Mémoire : le navigateur tout de suite, et la base de la page pour retrouver ses histoires sur un autre appareil */
const boite = (() => { try { return localStorage; } catch { return null; } })(), CLE = 'ma-ville-';
const lisLocal = () => { try { return JSON.parse(boite.getItem(CLE + 'histoires')) || {}; } catch { return {}; } };
let toutes = lisLocal(), exemple = null, minuteur = 0, enCours = Promise.resolve();
const ecrisLocal = () => { try { boite.setItem(CLE + 'histoires', JSON.stringify(toutes)); boite.setItem(CLE + 'actuelle', moi); } catch {} };
function garde() {
  if (moi === 'exemple') { moi = 'h' + Date.now().toString(36); hist.titre += hist.titre === exemple.titre ? ' (ma version)' : ''; voixDe(moi, null, true); }
  toutes[moi] = { ...copie(hist), modif: Date.now() }; ecrisLocal(); listeHistoires();
  const id = moi, corps = JSON.stringify(toutes[id]); clearTimeout(minuteur);
  minuteur = setTimeout(() => { if (db) enCours = enCours.then(() => db.doc('histoires/' + id).set({ corps, modif: Date.now() })).catch(() => {}); }, 900);
}
function base(f) { return new Promise((r, j) => { try { const q = indexedDB.open(CLE + 'voix', 1); q.onupgradeneeded = () => q.result.createObjectStore('v'); q.onerror = j; q.onsuccess = () => { const o = f(q.result.transaction('v', 'readwrite').objectStore('v')); o.onsuccess = () => r(o.result); o.onerror = j; }; } catch (e) { j(e); } }); }
const FOURNIE = 'voix/plus-on-marche.mp3'; // voix gratuite livrée avec l'histoire « Plus on marche, plus on est riche »
let octets = null; // le fichier audio brut de l'histoire ouverte
const voixDe = (id, blob, reprise) => { if (reprise) blob = octets; return base((s) => blob ? s.put(blob, id) : s.delete(id)).catch(() => {}); };
const son = () => ctx ||= new (window.AudioContext || window.webkitAudioContext)();

/* ---------- Ouvrir, annuler ---------- */
async function ouvre(id) {
  arrete(); moi = id; hist = copie(id === 'exemple' ? exemple : toutes[id]); plan = 0; t = 0; passe = []; voix = null; octets = null; film = null; $('film').hidden = $('enregistrer').hidden = true; $('etat-export').textContent = '';
  try { boite.setItem(CLE + 'actuelle', id); } catch {}
  charge(); listeHistoires(); tout();
  try { octets = id === 'exemple' ? await (await fetch('voix/cinq-minutes.mp3')).arrayBuffer() : await base((s) => s.get(id)).catch(() => null) || (hist.voix === FOURNIE ? await (await fetch(FOURNIE)).arrayBuffer() : null); if (moi !== id || !octets) return; voix = await new OfflineAudioContext(1, 44100, 44100).decodeAudioData(octets.slice(0)); } catch { voix = null; }
  cale(); tout();
}
function charge() { moteur.charge(hist); cale(); }
function cale() { if (voix && !(hist.debuts && hist.debuts.length === hist.scenes.length)) { const a = V.aligne(voix, hist.scenes); moteur.calcule(a.debuts, a.duree); } else if (!voix) { const m = hist.mots; delete hist.mots; moteur.calcule(null, null); if (m) hist.mots = m; } else moteur.calcule(hist.debuts, hist.duree); }
function change(f, { recharge = true, leger = false } = {}) {
  passe.push(copie(hist)); if (passe.length > 60) passe.shift(); const avant = V.mots(hist.scenes.map((s) => s.texte).join(' ')).join(' '), n = hist.scenes.length; f(hist);
  if (V.mots(hist.scenes.map((s) => s.texte).join(' ')).join(' ') !== avant || hist.scenes.length !== n) { delete hist.debuts; delete hist.mots; delete hist.duree; }
  garde(); recharge ? charge() : cale(); plan = borne(plan, 0, hist.scenes.length - 1); if (!lit) t = moteur.debuts[plan] + Math.min(.35, dureePlan(plan) * .5); leger ? resume() : tout(); $('annuler').disabled = false;
}
const dureePlan = (i) => (moteur.debuts[i + 1] ?? moteur.duree) - moteur.debuts[i];

/* ---------- Affichage ---------- */
function listeHistoires() { const l = Object.entries(toutes).sort((a, b) => (b[1].modif || 0) - (a[1].modif || 0)).map(([k, h]) => [k, h.titre || 'Sans titre']); opt($('choix'), [...l, ['exemple', exemple.titre + ' (exemple)']], moi); $('suppr').disabled = moi === 'exemple'; }
function resume() {
  $('titre-page').textContent = hist.titre || 'Dans ma ville'; const d = moteur.duree; $('bilan').textContent = `${hist.scenes.length} plans, ${Math.round(d)} s${voix ? '' : ' (estimation sans voix)'}`; $('tete').max = d;
  $('trop').hidden = d <= 60.5; $('trop').textContent = `La vidéo dure ${Math.round(d)} s. Pour rester sous la minute, raccourcis le texte ou accélère la voix.`;
  $('etat-voix').textContent = voix ? `Voix importée : ${Math.round(voix.duration)} s.` : 'Pas de voix pour le moment : la vidéo n’aura que les bruitages.'; $('annuler').disabled = !passe.length;
  $('plans').querySelectorAll('button').forEach((b, i) => { b.setAttribute('aria-pressed', i === plan); if (hist.scenes[i]) b.firstChild.textContent = hist.scenes[i].texte || '(silence)'; });
}
function vignettes() { $('plans').replaceChildren(...hist.scenes.map((s, i) => { const b = cree('button', { type: 'button', onclick: () => { arrete(); plan = i; t = moteur.debuts[i] + Math.min(.35, dureePlan(i) * .5); champs(); resume(); } }, cree('span', { textContent: s.texte || '(silence)' }), cree('b', { textContent: `${i + 1}. ${s.lieu}` })); return b; })); }
const noms = () => [...Object.entries(moteur.troupe).map(([k, p]) => [k, p.nom || k]), ['foule', 'La foule']];
function champs() {
  const s = hist.scenes[plan]; if (document.activeElement !== $('f-texte')) $('f-texte').value = s.texte || '';
  const choix = (nom, cle, liste, val) => { const e = cree('select', { id: 'f-' + cle }); opt(e, liste, val ?? liste[0]); e.onchange = () => change((h) => { h.scenes[plan][cle] = e.value; }); return cree('label', { textContent: nom }, e); };
  const gros = cree('input', { id: 'f-gros', value: s.gros || '', placeholder: 'POUF !' }); gros.onchange = () => change((h) => { h.scenes[plan].gros = gros.value; });
  $('reglages').replaceChildren(choix('Décor', 'lieu', A.lieux, s.lieu), choix('Cadrage', 'plan', A.plans, s.plan), choix('Ambiance', 'temps', A.temps, s.temps || 'jour'), cree('label', { textContent: 'Gros texte' }, gros), choix('Couleur du texte', 'couleur', ['jaune', 'rouge', 'vert', 'blanc'], s.couleur));
  $('acteurs').replaceChildren(...(s.acteurs || []).map((a, k) => { const sel = (cle, liste, n) => { const e = cree('select', { id: `a-${k}-${cle}`, ariaLabel: n }); opt(e, liste, a[cle] || (cle === 'air' ? 'content' : 'attend')); e.onchange = () => change((h) => { h.scenes[plan].acteurs[k][cle] = e.value; }); return e; }; return cree('div', { className: 'acteur' }, sel('qui', noms(), 'Personnage'), sel('fait', A.gestes, 'Geste'), sel('air', A.airs, 'Expression'), cree('button', { type: 'button', className: 'clair', textContent: '×', ariaLabel: 'Retirer ce personnage', onclick: () => change((h) => { h.scenes[plan].acteurs.splice(k, 1); }) })); }));
  const O = [...A.objets.filter((o) => o !== 'meteorite' && o !== 'papier'), 'meteorite', 'meteorite-arrive', 'meteorite-sonne', 'meteorite-part', 'papier', 'papier-tombe'];
  for (const [id, cle, l] of [['p-objets', 'objets', O], ['p-sons', 'sons', A.sons], ['p-effets', 'effets', A.effets]]) $(id).replaceChildren(...l.map((x) => { const on = (s[cle] || []).includes(x), b = cree('button', { type: 'button', textContent: x.replace('meteorite', 'météorite').replace('telephone', 'téléphone').replace('-', ' : '), onclick: (e) => { e.preventDefault(); if (cle === 'sons' && !on) { const c = son(); c.resume(); V.joue(c, c.destination, x, c.currentTime + .02); } change((h) => { const q = h.scenes[plan]; q[cle] = on ? q[cle].filter((y) => y !== x) : [...(q[cle] || []), x]; }); } }); b.setAttribute('aria-pressed', on); return b; }));
}
let habitant = 'moi';
function persos() {
  if (!moteur.troupe[habitant]) habitant = 'moi'; opt($('qui'), noms().slice(0, -1), habitant); const p = moteur.troupe[habitant];
  const maj = (cle, v) => { change((h) => { h.troupe = { ...(h.troupe || {}), [habitant]: { ...p, [cle]: v } }; if (!h.scenes[plan].acteurs?.some((a) => a.qui === habitant)) { const i = h.scenes.findIndex((s) => s.acteurs?.some((a) => a.qui === habitant)); if (i >= 0) plan = i; } }); };
  const nom = cree('input', { id: 'l-nom', value: p.nom || '' }); nom.onchange = () => maj('nom', nom.value);
  const couleur = (n, cle, d) => { const e = cree('input', { id: 'l-' + cle, type: 'color', value: p[cle] || d }); e.onchange = () => maj(cle, e.value); return cree('label', { textContent: n }, e); };
  const liste = (n, cle, l) => { const e = cree('select', { id: 'l-' + cle }); opt(e, l, p[cle] || l[0]); e.onchange = () => maj(cle, e.value); return cree('label', { textContent: n }, e); };
  const coche = (n, cle) => { const e = cree('select', { id: 'l-' + cle }); opt(e, ['non', 'oui'], p[cle] ? 'oui' : 'non'); e.onchange = () => maj(cle, e.value === 'oui'); return cree('label', { textContent: n }, e); };
  $('look').replaceChildren(cree('label', { textContent: 'Nom' }, nom), couleur('Peau', 'peau', '#f3c29b'), couleur('Haut', 'haut', '#f7a823'), couleur('Pantalon', 'bas', '#33507d'), couleur('Cheveux', 'cheveux', '#2a1b14'), couleur('Chaussures', 'chaussures', '#ffffff'), liste('Coiffure', 'coiffure', A.coiffures), liste('Chapeau', 'chapeau', A.chapeaux), liste('Tenue', 'tenue', A.tenues), coche('Moustache', 'moustache'), coche('Lunettes', 'lunettes'));
}
function tout() { vignettes(); champs(); persos(); resume(); }

/* ---------- Lecture ---------- */
let depart = 0, tour = 0, enVoix = false;
async function lance() {
  if (lit) return arrete(); const c = son(); c.resume(); $('lire').disabled = true; const m = await V.mixe(moteur, voix); $('lire').disabled = false; if (t >= moteur.duree - .2) t = 0; else if (!$('v-plans').hidden) t = moteur.debuts[plan];
  source = c.createBufferSource(); source.buffer = m; source.connect(c.destination); source.start(0, t); depart = c.currentTime - t; lit = true; $('lire').textContent = 'Pause';
}
function arrete() { if (source) { try { source.stop(); } catch {} source = null; } lit = false; $('lire').textContent = 'Lire'; }
function boucle() {
  requestAnimationFrame(boucle); if (!hist || occupe) return; tour++;
  if (lit) { t = ctx.currentTime - depart; if (t >= moteur.duree) { t = moteur.duree - .01; arrete(); } const i = moteur.index(t); if (i !== plan) { plan = i; resume(); if (!$('v-plans').hidden) $('plans').children[i]?.scrollIntoView({ block: 'nearest', inline: 'center' }); if (!$('v-plans').hidden) champs(); } }
  else if (tour % (enVoix ? 30 : 6)) return;
  moteur.dessine(t); $('tete').value = t; $('temps').textContent = `${Math.floor(t)} / ${Math.round(moteur.duree)} s`;
}

/* ---------- Écriture par Claude ---------- */
const REGLES = () => `Tu écris des vidéos TikTok très drôles, sarcastiques et absurdes, en français parlé, jouées par des personnages cubiques en 3D.
STYLE : narrateur à la première personne (« moi »), phrases très courtes, au présent ou au passé composé, humour pince-sans-rire. Première phrase obligatoire : « Dans ma ville, … » avec une règle absurde comprise en 2 secondes. Un détail visuel ridicule par phrase. Puis « Mais pourquoi ? » et une origine idiote impliquant le maire. Puis le narrateur a un problème personnel avec la règle, ça empire (3 marches), un gag répété 3 fois, puis une chute qui retourne la règle contre celui qui l'a créée et répond à un détail du début. Aucune morale, aucune blague déjà vue.
LONGUEUR : 165 à 190 mots AU TOTAL, 32 à 42 plans, 3 à 8 mots par plan. Jamais plus d'une minute.
Tout public : pas de sexe, pas de sang, pas de marque ni de personne réelle.
VALEURS AUTORISÉES (exactement ces mots)
lieu: ${A.lieux.join(', ')}
plan: ${A.plans.join(', ')}
temps: ${A.temps.join(', ')}
fait: ${A.gestes.join(', ')}
air: ${A.airs.join(', ')}
sons: ${A.sons.join(', ')}
effets: ${A.effets.join(', ')}
objets: ${A.objets.filter((o) => o !== 'meteorite').join(', ')} (toilettes, colis et telephone vont avec le premier personnage du plan)
qui: ${Object.entries(V.TROUPE).map(([k, p]) => `${k} (${p.nom})`).join(', ')}, foule. Tu peux créer jusqu'à 3 habitants dans "troupe" avec: nom, peau, haut, bas, cheveux, chaussures (couleurs #rrggbb), coiffure (${A.coiffures.join(', ')}), chapeau (${A.chapeaux.join(', ')}), tenue (${A.tenues.join(', ')}), moustache, lunettes (true/false).
MISE EN SCÈNE : change de cadrage à chaque plan, 1 à 3 personnages, montre ce que dit la phrase. "gros" = texte géant de 1 à 2 mots, sur 1 plan sur 4. Un bruitage sur 1 plan sur 2. temps "souvenir" pour l'origine.
RÉPONDS UNIQUEMENT avec ce JSON, sans commentaire :
{"titre":"…","troupe":{"cle":{"nom":"…"}},"scenes":[{"texte":"Dans ma ville, …","lieu":"rue","plan":"moyen","temps":"jour","acteurs":[{"qui":"moi","fait":"parle","air":"content"}],"objets":[],"gros":"","couleur":"jaune","sons":["pop"],"effets":[]}]}`;
function nettoie(h) {
  const dans = (v, l, d) => l.includes(v) ? v : d, mots = (l, ok) => (Array.isArray(l) ? l : []).filter((x) => ok.includes(String(x).split('-')[0])).slice(0, 3), coul = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d; const troupe = {};
  for (const [k, p] of Object.entries(h.troupe || {}).slice(0, 5)) if (/^[\p{L}\w-]{1,24}$/u.test(k) && k !== 'foule' && p && typeof p === 'object') troupe[k] = { nom: String(p.nom || k).slice(0, 40), peau: coul(p.peau, '#e8b48c'), haut: coul(p.haut, '#28b3a6'), bas: coul(p.bas, '#33507d'), cheveux: coul(p.cheveux, '#2a1b14'), chaussures: coul(p.chaussures, '#ffffff'), coiffure: dans(p.coiffure, A.coiffures, 'courte'), chapeau: dans(p.chapeau, A.chapeaux, 'aucun'), tenue: dans(p.tenue, A.tenues, 'simple'), moustache: p.moustache === true, lunettes: p.lunettes === true };
  const qui = [...Object.keys(V.TROUPE), ...Object.keys(troupe), 'foule'], scenes = (h.scenes || []).filter((s) => s && typeof s.texte === 'string').slice(0, 70).map((s) => ({ texte: s.texte.slice(0, 200), lieu: dans(s.lieu, A.lieux, 'rue'), plan: dans(s.plan, A.plans, 'moyen'), temps: dans(s.temps, A.temps, 'jour'), acteurs: (Array.isArray(s.acteurs) ? s.acteurs : []).filter((a) => a && qui.includes(a.qui)).slice(0, 4).map((a) => ({ qui: a.qui, fait: dans(a.fait, A.gestes, 'attend'), air: dans(a.air, A.airs, 'content') })), objets: mots(s.objets, A.objets), panneau: String(s.panneau || '').slice(0, 28), gros: String(s.gros || '').slice(0, 24), couleur: dans(s.couleur, ['jaune', 'rouge', 'vert', 'blanc'], 'jaune'), sons: mots(s.sons, A.sons), effets: mots(s.effets, A.effets) }));
  if (!scenes.length) throw new Error('vide'); return { titre: String(h.titre || 'Nouvelle histoire').slice(0, 70), troupe, scenes };
}
let claude = null;
async function ecrire() {
  const e = $('etat-idee'); if (!claude) { e.textContent = 'L’écriture automatique n’est pas disponible ici. Demande une histoire à Claude dans la conversation, ou pars de zéro.'; return; }
  $('ecrire').disabled = true; e.textContent = 'Claude cherche une idée…'; const idee = $('idee').value.trim(), deja = [exemple.titre, ...Object.values(toutes).map((h) => h.titre)].slice(-25).join(' ; ');
  try {
    const r = await claude(`${REGLES()}\n\nHistoires déjà faites, à ne pas refaire : ${deja}.\n${idee ? 'Règle demandée : ' + idee : 'Invente une règle totalement nouvelle.'}`, { onText: ({ text }) => { const n = (text.match(/"texte"/g) || []).length; if (n) e.textContent = `Écriture en cours : ${n} plans…`; } });
    const j = r.text.slice(r.text.indexOf('{'), r.text.lastIndexOf('}') + 1), h = nettoie(JSON.parse(j)); moi = 'h' + Date.now().toString(36); toutes[moi] = { ...h, modif: Date.now() }; const id = moi; await ouvre(id); garde(); e.textContent = 'Histoire prête. Vérifie les plans, puis ajoute ta voix.'; $('idee').value = ''; onglet('plans');
  } catch (x) { e.textContent = x?.code === 'rate_limited' ? 'Trop de demandes à la suite. Attends un peu puis réessaie.' : x?.code === 'not_granted' ? 'Claude n’a pas eu l’autorisation d’écrire depuis cette page.' : 'L’histoire est arrivée incomplète. Réessaie, ton idée est toujours là.'; }
  $('ecrire').disabled = false;
}

/* ---------- Export ---------- */
async function exporte() {
  arrete(); await document.fonts.load('800 60px Poppins'); const barre = $('barre').firstElementChild, etat = (m) => { $('etat-export').textContent = m; }; stop = false; occupe = true; $('exporter').disabled = true; $('stop').hidden = $('barre').hidden = false; $('enregistrer').hidden = $('film').hidden = true; film = null; const debut = performance.now();
  const avance = (q) => { barre.style.width = q * 100 + '%'; const s = (performance.now() - debut) / 1000; etat(`${Math.round(q * 100)} %${q > .04 ? `, encore ${Math.max(1, Math.round(s / q - s))} s environ` : ''}`); };
  try {
    await V.pret; const mix = await V.mixe(moteur, voix, 48000); let cfg = null;
    if (window.VideoEncoder) for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42001f']) { const c = { codec, width: 720, height: 1280, bitrate: 8e6, framerate: IPS }; if ((await VideoEncoder.isConfigSupported(c).catch(() => ({}))).supported) { cfg = c; break; } }
    let ac = null; if (window.AudioEncoder) for (const [codec, nom] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) { const c = { codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 }; if ((await AudioEncoder.isConfigSupported(c).catch(() => ({}))).supported) { ac = { c, nom }; break; } }
    film = cfg && ac ? await parImages(mix, cfg, ac, avance) : await enDirect(mix, avance);
    if (film) { $('film').src = URL.createObjectURL(film); $('film').hidden = false; $('enregistrer').hidden = !dl; etat(`Vidéo prête : ${(film.size / 1e6).toFixed(1).replace('.', ',')} Mo, fabriquée en ${Math.round((performance.now() - debut) / 1000)} s.${dl ? '' : ' L’enregistrement n’est pas disponible dans cette fenêtre : ouvre la page sur claude.ai.'}`); } else etat('Fabrication arrêtée.');
  } catch (e) { console.error(e); etat('Ce navigateur n’a pas réussi à fabriquer la vidéo. Essaie avec Chrome ou Safari à jour, de préférence sur ordinateur.'); }
  occupe = false; $('exporter').disabled = false; $('stop').hidden = $('barre').hidden = true;
}
async function parImages(mix, cfg, ac, avance) {
  const cible = new Mp4Muxer.ArrayBufferTarget(), mux = new Mp4Muxer.Muxer({ target: cible, video: { codec: 'avc', width: 720, height: 1280, frameRate: IPS }, audio: { codec: ac.nom, sampleRate: 48000, numberOfChannels: 2 }, fastStart: 'in-memory', firstTimestampBehavior: 'offset' }); let panne = null; const error = (e) => { panne = e; };
  const v = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error }); v.configure(cfg); const a = new AudioEncoder({ output: (c, m) => mux.addAudioChunk(c, m), error }); a.configure(ac.c);
  const n = Math.floor(moteur.duree * IPS), g = mix.getChannelData(0), d = mix.getChannelData(1), fin = Math.min(mix.length, Math.round(n / IPS * 48000));
  for (let i = 0; i < fin; i += 4800) { const l = Math.min(4800, fin - i), b = new Float32Array(l * 2); b.set(g.subarray(i, i + l)); b.set(d.subarray(i, i + l), l); const q = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: l, numberOfChannels: 2, timestamp: Math.round(i / 48000 * 1e6), data: b }); a.encode(q); q.close(); }
  for (let i = 0; i < n; i++) {
    if (panne) throw panne; if (stop) { v.close(); a.close(); return null; }
    moteur.dessine(i / IPS); const f = new VideoFrame($('c'), { timestamp: Math.round(i / IPS * 1e6), duration: Math.round(1e6 / IPS) }); v.encode(f, { keyFrame: i % 120 === 0 }); f.close();
    if (i % 5 === 0) { avance(i / n); await new Promise((r) => setTimeout(r)); } while (v.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 4));
  }
  await Promise.all([v.flush(), a.flush()]); if (panne) throw panne; mux.finalize(); return new Blob([cible.buffer], { type: 'video/mp4' });
}
async function enDirect(mix, avance) {
  const c = son(); await c.resume(); const d = c.createMediaStreamDestination(), s = c.createBufferSource(); s.buffer = mix; s.connect(d); const type = ['video/mp4', 'video/webm'].find((x) => MediaRecorder.isTypeSupported(x)), r = new MediaRecorder(new MediaStream([...$('c').captureStream(IPS).getTracks(), ...d.stream.getTracks()]), { mimeType: type, videoBitsPerSecond: 8e6 }), l = []; r.ondataavailable = (e) => l.push(e.data); const fini = new Promise((q) => { r.onstop = q; });
  r.start(1000); s.start(); const t0 = c.currentTime; await new Promise((q) => { const f = () => { const u = c.currentTime - t0; if (stop || u >= moteur.duree) return q(); moteur.dessine(u); avance(u / moteur.duree); requestAnimationFrame(f); }; f(); }); r.stop(); s.stop(); await fini; return stop ? null : new Blob(l, { type });
}
let dl = null;

/* ---------- Branchements ---------- */
const ONGLETS = [['idee', 'Idée'], ['plans', 'Plans'], ['persos', 'Habitants'], ['voix', 'Voix'], ['export', 'Exporter']];
function onglet(k) { ONGLETS.forEach(([x], i) => { $('v-' + x).hidden = x !== k; $('onglets').children[i].setAttribute('aria-selected', x === k); }); }
$('onglets').append(...ONGLETS.map(([k, n]) => { const b = cree('button', { type: 'button', textContent: n, onclick: () => onglet(k) }); b.setAttribute('role', 'tab'); return b; }));
$('lire').onclick = lance; $('tete').oninput = () => { arrete(); t = +$('tete').value; plan = moteur.index(t); champs(); resume(); };
$('choix').onchange = () => ouvre($('choix').value); $('ecrire').onclick = ecrire;
$('vierge').onclick = () => { moi = 'h' + Date.now().toString(36); toutes[moi] = { ...VIDE(), modif: Date.now() }; ouvre(moi).then(garde); onglet('plans'); };
$('annuler').onclick = () => { if (!passe.length) return; hist = passe.pop(); garde(); charge(); plan = borne(plan, 0, hist.scenes.length - 1); tout(); };
let sur = 0; $('suppr').onclick = () => { if (Date.now() - sur > 4000) { sur = Date.now(); $('suppr').textContent = 'Confirmer ?'; setTimeout(() => { $('suppr').textContent = 'Supprimer'; }, 4000); return; } sur = 0; const id = moi; delete toutes[id]; ecrisLocal(); voixDe(id, null); clearTimeout(minuteur); if (db) enCours = enCours.then(() => db.doc('histoires/' + id).delete()).catch(() => {}); $('suppr').textContent = 'Supprimer'; ouvre('exemple'); };
$('f-texte').oninput = () => change((h) => { h.scenes[plan].texte = $('f-texte').value; }, { recharge: false, leger: true });
$('plus-acteur').onclick = () => change((h) => { (h.scenes[plan].acteurs ||= []).push({ qui: 'amie', fait: 'attend', air: 'content' }); });
$('dupli').onclick = () => change((h) => { h.scenes.splice(plan + 1, 0, copie(h.scenes[plan])); plan++; });
const bouge = (d) => change((h) => { const j = plan + d; if (j < 0 || j >= h.scenes.length) return; [h.scenes[plan], h.scenes[j]] = [h.scenes[j], h.scenes[plan]]; plan = j; }); $('gauche').onclick = () => bouge(-1); $('droite').onclick = () => bouge(1);
$('retire').onclick = () => { if (hist.scenes.length > 1) change((h) => { h.scenes.splice(plan, 1); }); };
$('qui').onchange = () => { habitant = $('qui').value; const i = hist.scenes.findIndex((s) => s.acteurs?.some((a) => a.qui === habitant)); if (i >= 0) { arrete(); plan = i; t = moteur.debuts[i] + .3; } persos(); resume(); };
$('nouveau').onclick = () => { const k = 'perso' + Date.now().toString(36); habitant = k; change((h) => { h.troupe = { ...(h.troupe || {}), [k]: { ...V.TROUPE.amie, nom: 'Nouvel habitant' } }; (h.scenes[plan].acteurs ||= []).push({ qui: k, fait: 'salue', air: 'content' }); }); };
$('copier').onclick = async () => { const x = hist.scenes.map((s) => s.texte).join(' '); try { await navigator.clipboard.writeText(x); $('etat-copie').textContent = 'Texte copié.'; } catch { $('etat-copie').textContent = x; } };
$('fichier').onchange = async () => { const f = $('fichier').files[0]; if (!f) return; $('etat-voix').textContent = 'Lecture du fichier…'; try { const b = await f.arrayBuffer(), v = await new OfflineAudioContext(1, 44100, 44100).decodeAudioData(b.slice(0)); arrete(); octets = b; voix = v; delete hist.voix; delete hist.debuts; delete hist.mots; delete hist.duree; garde(); voixDe(moi, b); charge(); tout(); } catch { $('etat-voix').textContent = 'Ce fichier n’a pas pu être lu. Essaie en MP3 ou en WAV.'; } $('fichier').value = ''; };
/* ---------- Voix gratuite, calculée sur l'appareil ---------- */
const VOIX = [['malice', 'Voix 1, malicieuse'], ['M1', 'Homme 1'], ['M2', 'Homme 2'], ['M3', 'Homme 3'], ['M4', 'Homme 4'], ['M5', 'Homme 5'], ['F1', 'Femme 1'], ['F2', 'Femme 2'], ['F3', 'Femme 3'], ['F4', 'Femme 4'], ['F5', 'Femme 5']];
{ let g = {}; try { g = JSON.parse(boite.getItem(CLE + 'reglage-voix')) || {}; } catch {} opt($('v-qui'), VOIX, VOIX.some(([k]) => k === g.qui) ? g.qui : 'malice'); opt($('v-debit'), [['1.05', 'Posé'], ['1.2', 'Normal'], ['1.35', 'Rapide']], ['1.05', '1.2', '1.35'].includes(g.debit) ? g.debit : '1.2'); }
$('v-qui').onchange = $('v-debit').onchange = () => { try { boite.setItem(CLE + 'reglage-voix', JSON.stringify({ qui: $('v-qui').value, debit: $('v-debit').value })); } catch {} };
$('creer-voix').onclick = async () => {
  arrete(); const id = moi, scenes = copie(hist.scenes), textes = JSON.stringify(scenes.map((s) => s.texte)), etat = (m) => { $('etat-creation').textContent = m; }, barre = $('barre-voix').firstElementChild;
  enVoix = true; $('creer-voix').disabled = true; $('stop-voix').hidden = $('barre-voix').hidden = false; barre.style.width = '0'; etat('Préparation de la voix…');
  try {
    const r = await window.VoixGratuite.cree(scenes, { voix: $('v-qui').value, vitesse: +$('v-debit').value, avance: (q, m) => { barre.style.width = q * 100 + '%'; etat(m); } }), v = await new OfflineAudioContext(1, 44100, 44100).decodeAudioData(r.octets.slice(0));
    if (moi !== id || JSON.stringify(hist.scenes.map((s) => s.texte)) !== textes) { etat('L’histoire a changé pendant la création : appuie encore sur « Créer la voix ».'); }
    else { passe = passe.map(({ debuts, mots, duree, ...h }) => h); delete hist.voix; octets = r.octets; voix = v; Object.assign(hist, { debuts: r.debuts, mots: r.mots, duree: r.duree }); garde(); voixDe(moi, r.octets); charge(); t = 0; plan = 0; tout(); etat(`Voix prête : ${Math.round(r.duree)} s. Les plans et les sous-titres sont calés dessus.`); }
  } catch (e) { etat({ arret: 'Création arrêtée.', reseau: 'La voix n’a pas pu être chargée. Vérifie ta connexion, puis réessaie : ce qui est déjà reçu est gardé.', vide: 'Écris d’abord un texte dans tes plans.' }[e?.code] || 'Cet appareil n’a pas réussi à calculer la voix. Ferme les autres onglets et réessaie, ou utilise un ordinateur.'); }
  enVoix = false; $('creer-voix').disabled = false; $('stop-voix').hidden = $('barre-voix').hidden = true;
};
$('stop-voix').onclick = () => window.VoixGratuite.arrete(); $('ecouter').onclick = () => { if (!lit) { t = 0; plan = 0; } lance(); };
$('sans-voix').onclick = () => { arrete(); octets = null; voix = null; delete hist.voix; delete hist.debuts; delete hist.mots; delete hist.duree; garde(); voixDe(moi, null); charge(); tout(); };
$('exporter').onclick = exporte; $('stop').onclick = () => { stop = true; };
$('enregistrer').onclick = async () => { const ext = film.type.includes('webm') ? 'webm' : 'mp4'; try { await dl.save({ filename: (hist.titre || 'ma-ville').normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() + '.' + ext, data: film }); $('etat-export').textContent = 'Vidéo enregistrée.'; } catch (e) { $('etat-export').textContent = e?.code === 'declined' ? 'Enregistrement annulé. La vidéo est toujours là.' : e?.code === 'host_unavailable' ? 'Cette application ne peut pas enregistrer de fichier. Ouvre la page dans un navigateur.' : 'L’enregistrement a échoué. Réessaie dans un instant.'; } };
document.addEventListener('visibilitychange', () => { if (document.hidden && lit) arrete(); });

(async () => {
  try {
    exemple = await (await fetch('histoires/cinq-minutes.json')).json(); await Promise.race([document.fonts.load('800 60px Poppins', 'éÀ'), new Promise((r) => setTimeout(r, 2500))]);
    moteur = new V.Moteur($('c'), { ombre: matchMedia('(max-width:760px)').matches ? 1024 : 2048 }); let id = 'exemple'; try { id = boite.getItem(CLE + 'actuelle') || id; } catch {}
    // Histoire fournie avec la page : ajoutée une seule fois, on peut ensuite la modifier ou la supprimer
    try { if (!boite?.getItem(CLE + 'recu-marche')) { if (!toutes.hplusonmarche) toutes.hplusonmarche = await (await fetch('histoires/plus-on-marche.json')).json(); ecrisLocal(); boite?.setItem(CLE + 'recu-marche', '1'); } } catch {}
    // Pour qui a déjà des histoires ici : ouvre la nouvelle une seule fois, sans passer par le menu
    try { if (boite && toutes.hplusonmarche && Object.keys(toutes).length > 1 && !boite.getItem(CLE + 'vu-marche')) { id = 'hplusonmarche'; boite.setItem(CLE + 'vu-marche', '1'); } } catch {}
    // Nouvelle voix gratuite de cette histoire : posée une seule fois à la place de l'ancienne, si le texte n'a pas été modifié
    try {
      if (toutes.hplusonmarche && !boite?.getItem(CLE + 'voix-marche')) {
        const n = await (await fetch('histoires/plus-on-marche.json')).json(), h = toutes.hplusonmarche, dit = (x) => x.scenes.map((s) => s.texte).join('|');
        if (n.voix === FOURNIE && dit(n) === dit(h)) { Object.assign(h, { voix: n.voix, debuts: n.debuts, mots: n.mots, duree: n.duree, modif: Date.now() }); await voixDe('hplusonmarche', null); ecrisLocal(); id = 'hplusonmarche'; }
        boite?.setItem(CLE + 'voix-marche', '1');
      }
    } catch {}
    onglet('idee'); boucle(); $('attente').hidden = true; await ouvre(toutes[id] ? id : 'exemple');
  } catch (e) { console.error(e); $('attente').hidden = false; $('attente').textContent = 'La 3D ne démarre pas dans ce navigateur. Essaie avec Chrome ou Safari à jour.'; }
  window.claude?.use?.('sample').then((s) => { claude = s; }).catch(() => {});
  window.claude?.use?.('downloads').then((d) => { dl = d; if (film && d) $('enregistrer').hidden = false; }).catch(() => {});
  window.claude?.use?.('db').then(async (d) => { if (!d) return; db = d; const s = await d.collection('histoires').get(); let neuf = false; s.docs.forEach((x) => { try { const h = JSON.parse(x.data().corps); if (!Array.isArray(h.scenes) || !h.scenes.length) return; if (!toutes[x.id] || (toutes[x.id].modif || 0) < (h.modif || 0)) { toutes[x.id] = h; neuf ||= true; } } catch {} }); if (neuf) { ecrisLocal(); listeHistoires(); } }).catch(() => {});
})();
}
