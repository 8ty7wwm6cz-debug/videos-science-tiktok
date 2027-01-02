# Étape 2 : Blender (Cycles) mesure la lumière sur chaque point de la ville et des pièces.
import warnings; warnings.filterwarnings('ignore')
# python cuisson.py dossier [échantillons] nom…  -> dossier/nom.cuit.npy (n, 5) : rebonds du soleil rvb, ciel, lampes
import bpy, sys, json, time, numpy as np
D, SPP, noms = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
def matiere(nom, c, lum=0):
    m = bpy.data.materials.new(nom); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial')
    if lum: e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (1, .85, .6, 1); e.inputs[1].default_value = lum; t.links.new(e.outputs[0], o.inputs[0])
    else: d = t.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (*[min(.85, x) for x in c], 1); t.links.new(d.outputs[0], o.inputs[0])
    return m
def objet(nom, P, I, mats=None, im=None):
    me = bpy.data.meshes.new(nom); n = len(I); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.astype(np.float32).ravel()); me.loops.add(n * 3); me.loops.foreach_set('vertex_index', I.astype(np.int32).ravel())
    me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * 3, 3, dtype=np.int32))
    for m in mats or []: me.materials.append(m)
    if im is not None: me.polygons.foreach_set('material_index', im.astype(np.int32))
    me.update(); me.validate() if im is None else None; o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o); return o
yup = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1)   # three (y en haut) -> Blender (z en haut)
S3 = np.array([-.15, .92, .74]); S3 /= np.linalg.norm(S3)
for nom in noms:
    t0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = SPP; cy.max_bounces = 4; cy.diffuse_bounces = 4; cy.use_denoising = False; cy.use_adaptive_sampling = False
    ms = json.load(open(f'{D}/{nom}.json')); b = np.fromfile(f'{D}/{nom}.bin', dtype=np.uint8); o = 0; ville = nom == 'ville'; LP, LN, LC, tri = [], [], [], {True: ([], []), False: ([], [])}; mats, total = [], 0
    for k, m in enumerate(ms):
        n, t = m['n'], m['t']; P = b[o:o + n * 12].view(np.float32).reshape(-1, 3); o += n * 12; N = b[o:o + n * 12].view(np.float32).reshape(-1, 3); o += n * 12; I = b[o:o + t * 4].view(np.uint32).reshape(-1, 3).astype(np.int64); o += t * 4
        c = P[I].mean(1); s = np.zeros((n, 3)); q = np.zeros(n)
        for j in range(3): np.add.at(s, I[:, j], c); np.add.at(q, I[:, j], 1)
        LP.append(P); LN.append(N); LC.append(s / np.maximum(q, 1)[:, None]); mats.append(matiere(f'm{k}', m['c'], {'lampe': 40, 'interne': 1.6, 'vitre': .9, 'lueur': 1.2}.get(m['lum'], 0) if ville else {'lueur': 2.5}.get(m['lum'], 0)))
        if not m['clair']: tri[bool(m['ombre'])][0].append(I + total); tri[bool(m['ombre'])][1].append(np.full(len(I), k))
        total += n
    P, N, Ce = np.concatenate(LP).astype(np.float64), np.concatenate(LN).astype(np.float64), np.concatenate(LC); obs = []
    for om, (a, im) in tri.items():
        if a: ob = objet(f'decor{om}', yup(P), np.concatenate(a), mats, np.concatenate(im)); ob.visible_shadow = True; obs.append((om, ob))
    # Une minuscule facette par point, décalée vers l'intérieur de sa surface
    d = Ce - P; l = np.linalg.norm(d, axis=1, keepdims=True); d *= np.minimum(.12, l * .25) / np.maximum(l, 1e-9); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); c = P + d + N * .05
    u = np.cross(N, np.where(np.abs(N[:, 1:2]) > .9, [[1., 0, 0]], [[0, 1., 0]])); u /= np.linalg.norm(u, axis=1, keepdims=True); v = np.cross(N, u); e = .02
    F = np.stack([c + u * e, c - u * e * .5 + v * e * .87, c - u * e * .5 - v * e * .87], 1).reshape(-1, 3); sonde = objet('sonde', yup(F), np.arange(total * 3).reshape(-1, 3), [matiere('sonde', (.8, .8, .8))])
    sonde.visible_shadow = sonde.visible_diffuse = sonde.visible_glossy = False; at = sonde.data.color_attributes.new('cuit', 'FLOAT_COLOR', 'CORNER'); sonde.data.color_attributes.active_color = at; bpy.context.view_layer.objects.active = sonde; sonde.select_set(True)
    w = bpy.data.worlds.new('monde'); sc.world = w; w.use_nodes = True; fond = w.node_tree.nodes['Background'] if 'Background' in w.node_tree.nodes else w.node_tree.nodes.new('ShaderNodeBackground')
    if not fond.outputs[0].is_linked: w.node_tree.links.new(fond.outputs[0], (w.node_tree.nodes.get('World Output') or w.node_tree.nodes.new('ShaderNodeOutputWorld')).inputs[0])
    sl = bpy.data.lights.new('soleil', 'SUN'); sl.angle = .01; so = bpy.data.objects.new('soleil', sl); sc.collection.objects.link(so)
    from mathutils import Vector; so.rotation_euler = Vector((S3[0], -S3[2], S3[1])).to_track_quat('Z', 'Y').to_euler()
    zone = None
    if not ville: al = bpy.data.lights.new('plafonnier', 'AREA'); al.shape = 'RECTANGLE'; al.size, al.size_y = 15, 20; zone = bpy.data.objects.new('plafonnier', al); zone.location = (0, -5, 15.4); sc.collection.objects.link(zone)
    def regle(ciel=0., soleil=0., lampe=False, plaf=0.):
        fond.inputs[0].default_value = (1, 1, 1, 1); fond.inputs[1].default_value = ciel; sl.energy = soleil
        for k, m in enumerate(ms):
            if m['lum']: mats[k].node_tree.nodes['Emission'].inputs[1].default_value = ({'lampe': 40, 'interne': 1.6, 'vitre': .9, 'lueur': 1.2}[m['lum']] if ville else 2.) if lampe else 0.
        if zone: zone.data.energy = plaf
    def cuit(passes, nomp):
        t = time.time(); bpy.ops.object.bake(type='DIFFUSE', pass_filter=passes, target='VERTEX_COLORS'); a = np.empty(total * 12, np.float32); at2 = sonde.data.color_attributes['cuit']; at2.data.foreach_get('color', a); a = a.reshape(-1, 3, 4)[..., :3].mean(1); print(nom, nomp, round(time.time() - t), 's, moyenne', a.mean(0).round(3), 'max', np.percentile(a, 99).round(2), flush=True); return a
    regle(ciel=1.); A = cuit({'DIRECT', 'INDIRECT'}, 'ciel')
    for om, ob in obs:
        if not ville and not om: ob.visible_shadow = False   # le soleil entre dans les pièces, comme dans le moteur
    regle(soleil=np.pi); B = cuit({'INDIRECT'}, 'soleil')
    for om, ob in obs: ob.visible_shadow = True
    regle(lampe=True, plaf=2600.); L = cuit({'DIRECT', 'INDIRECT'}, 'lampes')
    np.save(f'{D}/{nom}.cuit.npy', np.concatenate([B, A.mean(1, keepdims=True), L.mean(1, keepdims=True)], 1)); print(nom, total, 'points', round(time.time() - t0), 's', flush=True)
