"""Script unique : pose le mannequin, contrôle, rend.
blender -b rendus/mannequin.blend -P blender/animer.py -- ID MODE [VUE] [DOSSIER]
MODE : mesure (chiffres seulement), planche (8 images), rendu (toutes les images, reprise possible)."""
import bpy, sys, os, math, json, time, importlib, hashlib, glob
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI)
import matieres as M, materiel as Mt

IPS, EFFORT, PAUSE_HAUT, RETOUR, PAUSE_BAS = 30, 30, 9, 60, 6   # en images : 1 s, 0,3 s, 2 s, 0,2 s
UNIQUES = RETOUR + 1  # l'effort reprend une image du retour sur deux : 61 images suffisent pour 105


def doux(t): t = min(1, max(0, t)); return t * t * t * (t * (6 * t - 15) + 10)
def avancee(i): return doux(i / RETOUR)
def sequence(): return [2 * k for k in range(EFFORT)] + [RETOUR] * PAUSE_HAUT + [RETOUR - k for k in range(RETOUR)] + [0] * PAUSE_BAS


def entre(p, *cles):
    """Interpolation douce entre des clés (avancée, valeur), sans dépassement."""
    x = np.array([c[0] for c in cles], float); y = np.array([np.atleast_1d(c[1]) for c in cles], float); h = np.diff(x); d = np.diff(y, axis=0) / h[:, None]; m = np.zeros_like(y); m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(x) - 1):
        ok = d[i - 1] * d[i] > 0; w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
        m[i] = np.where(ok, (w1 + w2) / (w1 / np.where(ok, d[i - 1], 1) + w2 / np.where(ok, d[i], 1)), 0)
    i = min(len(h) - 1, max(0, int(np.searchsorted(x, p, 'right') - 1))); t = (p - x[i]) / h[i]
    r = (2 * t ** 3 - 3 * t ** 2 + 1) * y[i] + (t ** 3 - 2 * t ** 2 + t) * h[i] * m[i] + (3 * t ** 2 - 2 * t ** 3) * y[i + 1] + (t ** 3 - t ** 2) * h[i] * m[i + 1]
    return float(r[0]) if len(r) == 1 else Vector(r)


def repere(f, n):
    f = Vector(f).normalized(); n = Vector(n); n = (n - f * n.dot(f)).normalized(); return Matrix((f, n, f.cross(n))).transposed()


class Mannequin:
    """Pose par cibles : poignées (mains), chevilles (pieds), coudes et genoux orientés par des pôles. Tout est en coordonnées monde."""
    def __init__(s):
        s.rig = bpy.data.objects['Rig']; s.pb = s.rig.pose.bones; s.b = {b.name: b for b in s.rig.data.bones}; s.cible, s.pole, s.ik, s.main = {}, {}, {}, {}
        for b in s.pb: b.rotation_mode = 'QUATERNION'
        for c, sg in (('l', 1), ('r', -1)):
            h = lambda n: s.b[f'{n}_{c}'].head_local.copy()
            f = (h('middle_01') - h('hand')).normalized(); n = (h('index_01') - h('hand')).cross(h('pinky_01') - h('hand')) * sg
            # la paume regarde du côté où les doigts se plient
            plie = (s.b[f'middle_03_{c}'].tail_local - s.b[f'middle_01_{c}'].head_local).normalized()
            if n.dot(plie - f * plie.dot(f)) < 0: n = -n
            s.main[c] = (repere(f, n), f, (n - f * n.dot(f)).normalized())
            for os_, bout, nom in (('lowerarm', 'hand', 'bras'), ('calf', 'foot', 'jambe')):
                t, p = (bpy.data.objects.new(f'{x}_{nom}_{c}', None) for x in ('cible', 'pole'))
                for e in (t, p): bpy.context.collection.objects.link(e); e.hide_render = True
                k = s.pb[f'{os_}_{c}'].constraints.new('IK'); k.target, k.pole_target, k.chain_count, k.iterations = t, p, 2, 500; k.use_stretch = False
                r = s.pb[f'{bout}_{c}'].constraints.new('COPY_ROTATION'); r.target = t; t.rotation_mode = 'QUATERNION'
                s.cible[nom + c], s.pole[nom + c], s.ik[nom + c] = t, p, k
        s.regle = False

    def corps(s, mat): s.rig.matrix_world = mat
    def tourner(s, os_, axe, deg):
        """Rotation d'un os autour d'un axe du corps au repos (X gauche, -Y devant, Z haut)."""
        q = Quaternion(Vector(axe), math.radians(deg)); r = s.b[os_].matrix_local.to_quaternion(); s.pb[os_].rotation_quaternion = r.inverted() @ q @ r

    def pied(s, c, cheville, rot, genou):
        """rot : rotation monde appliquée au pied au repos (pointe devant, à plat)."""
        t = s.cible['jambe' + c]; t.location = cheville; t.rotation_quaternion = rot @ s.b['foot_' + c].matrix_local.to_quaternion(); s.pole['jambe' + c].location = genou

    def poignee(s, c, centre, doigts, paume, coude, creux=.030, avance=.085):
        """centre : axe de la poignée dans la main. doigts : du poignet vers les phalanges. paume : vers où regarde la paume."""
        base, _, _ = s.main[c]; mr = repere(doigts, paume); R = mr @ base.inverted(); f, n = mr.col[0], mr.col[1]
        t = s.cible['bras' + c]; t.location = Vector(centre) - f * avance - n * creux; t.rotation_quaternion = R.to_quaternion() @ s.b['hand_' + c].matrix_local.to_quaternion(); s.pole['bras' + c].location = coude

    def fermer(s, c, force=1.):
        """Ferme les doigts autour d'une barre."""
        _, f, n = s.main[c]; sg = 1
        for d, angs in (('index', (62, 80, 45)), ('middle', (66, 82, 45)), ('ring', (68, 82, 45)), ('pinky', (70, 80, 45))):
            for k, a in enumerate(angs):
                o = s.b.get(f'{d}_0{k + 1}_{c}')
                if o: ax = f.cross(n); s.tourner(o.name, ax, a * force)
        # pouce : il passe du côté de la paume, puis se referme par-dessus les doigts
        lat = s.b['index_01_' + c].head_local - s.b['pinky_01_' + c].head_local; lat = (lat - f * lat.dot(f) - n * lat.dot(n)).normalized(); A = Quaternion()
        for k, (x, y, z) in enumerate(((.62, .62, .48), (.55, .60, -.58), (.30, .15, -.94))):
            o = s.b[f'thumb_0{k + 1}_{c}']; t = (o.tail_local - o.head_local).normalized(); d = (f * x + n * y + lat * z).normalized(); d = t.lerp(d, min(1, force)).normalized()
            q = t.rotation_difference(A.inverted() @ d); A = A @ q; r = o.matrix_local.to_quaternion(); s.pb[o.name].rotation_quaternion = r.inverted() @ q @ r

    def maj(s): bpy.context.view_layer.update()
    def tete(s, os_): return s.rig.matrix_world @ s.pb[os_].head

    def regler(s):
        """Trouve l'angle des pôles une fois pour toutes, pour que coudes et genoux regardent vraiment leur pôle."""
        for nom, k in s.ik.items():
            haut, bas = (('upperarm_', 'lowerarm_') if nom.startswith('bras') else ('thigh_', 'calf_')); c = nom[-1]; best = None
            def err(a):
                k.pole_angle = a; s.maj(); A, B, P = s.tete(haut + c), s.tete(bas + c), s.pole[nom].location; T = s.cible[nom].location; ax = (T - A).normalized()
                u, v = B - A, P - A; u -= ax * u.dot(ax); v -= ax * v.dot(ax); return u.angle(v) if u.length > 1e-5 and v.length > 1e-5 else 9
            g = min((err(math.radians(a)), a) for a in range(-180, 180, 15)); 
            for pas in (5, 1, .2): g = min((err(math.radians(g[1] + j * pas)), g[1] + j * pas) for j in range(-3, 4))
            k.pole_angle = math.radians(g[1])
        s.maj()


def angle(a, b, c): return math.degrees((a - b).angle(c - b))


def scene(ex):
    s = bpy.context.scene; s.render.engine = 'BLENDER_EEVEE'; s.render.resolution_x, s.render.resolution_y = 720, 900; s.render.dither_intensity = 0; s.render.resolution_percentage = 100
    s.view_settings.view_transform = 'Standard'; s.eevee.taa_render_samples = 32; s.eevee.shadow_ray_count = 1; s.eevee.shadow_step_count = 8; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGB'; s.render.image_settings.compression = 30
    # débruitage (Open Image Denoise) : plus de grain dans les ombres
    g = bpy.data.node_groups.new('Debruite', 'CompositorNodeTree'); s.compositing_node_group = g; g.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); s.render.use_compositing = True
    rl, dn, so = g.nodes.new('CompositorNodeRLayers'), g.nodes.new('CompositorNodeDenoise'), g.nodes.new('NodeGroupOutput'); g.links.new(rl.outputs['Image'], dn.inputs['Image']); g.links.new(dn.outputs[0], so.inputs[0])
    try: s.eevee.use_raytracing = False
    except AttributeError: pass
    w = s.world = bpy.data.worlds.new('Fond'); w.use_nodes = True; t = w.node_tree; t.nodes.clear()
    out, mix, lp = t.nodes.new('ShaderNodeOutputWorld'), t.nodes.new('ShaderNodeMixShader'), t.nodes.new('ShaderNodeLightPath'); amb, fond = t.nodes.new('ShaderNodeBackground'), t.nodes.new('ShaderNodeBackground')
    amb.inputs[0].default_value = (1, 1, 1, 1); amb.inputs[1].default_value = .035; fond.inputs[0].default_value = M.lin(M.FOND)
    t.links.new(lp.outputs['Is Camera Ray'], mix.inputs[0]); t.links.new(amb.outputs[0], mix.inputs[1]); t.links.new(fond.outputs[0], mix.inputs[2]); t.links.new(mix.outputs[0], out.inputs[0])
    pr, se = ex.MUSCLES['principaux'], ex.MUSCLES['secondaires']; opt = dict(discret=ex.MUSCLES.get('discret', ()), cote=ex.MUSCLES.get('cote'))
    mats = [M.corps('Peau', M.PEAU, pr, se, **opt), M.corps('Tissu', M.SHORT, pr, se, .75, **opt)]
    for o in bpy.data.objects:
        if o.type != 'MESH': continue
        m = {'Corps': mats[0], 'Short': mats[1], 'Corps_tete': M.simple('Tete', M.PEAU, .55)}.get(o.name) or (M.simple('Chaussure', '#121316', .75) if o.name.startswith('Chaussure') else None)
        if m: o.data.materials.clear(); o.data.materials.append(m)
    return [m.node_tree.nodes['Effort'].outputs[0] for m in mats]


def camera(vue):
    s = bpy.context.scene; a, h = math.radians(vue['azimut']), math.radians(vue.get('hauteur', 6)); v = Vector(vue['vise']); d = 9.
    c = bpy.data.cameras.new('Camera'); c.lens = 50; c.sensor_width = 36; c.lens = 36 * d / vue['cadre']
    o = bpy.data.objects.new('Camera', c); s.collection.objects.link(o); s.camera = o
    # azimut 0 = de face, 90 = côté gauche du mannequin, 180 = de dos
    dirc = Vector((math.sin(a) * math.cos(h), -math.cos(a) * math.cos(h), math.sin(h))); o.location = v + dirc * d; o.rotation_euler = dirc.to_track_quat('Z', 'Y').to_euler()
    # une lumière principale douce, et deux grands contre-jours blancs qui détourent la silhouette
    for nom, da, el, e, t, ht in (('Cle', -58, 48, 95, 1.5, 1.5), ('Contre', 148, 22, 320, .9, 2.6), ('Contre2', -148, 22, 320, .9, 2.6)):
        L = bpy.data.lights.new(nom, 'AREA'); L.shape = 'RECTANGLE'; L.energy, L.size, L.size_y = e, t, ht; L.use_shadow_jitter = True; q = bpy.data.objects.new(nom, L); s.collection.objects.link(q); b, el = a + math.radians(da), math.radians(el)
        z = Vector((math.sin(b) * math.cos(el), -math.cos(b) * math.cos(el), math.sin(el))); q.location = v + z * 3.2; q.rotation_euler = z.to_track_quat('Z', 'Y').to_euler()


def arbre(o):
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); m = e.to_mesh(); mw = o.matrix_world; v = [mw @ x.co for x in m.vertices]; m.calc_loop_triangles(); t = [tuple(x.vertices) for x in m.loop_triangles]; e.to_mesh_clear(); return BVHTree.FromPolygons(v, t), v


def profondeur(bvh, pts):
    """Enfoncement maximal des points dans un objet fermé, en mm."""
    r = 0.
    for p in pts:
        q = bvh.find_nearest(p, .08)
        if q[0] is not None and (p - q[0]).dot(q[1]) < 0:
            n, x = 0, p.copy()
            while True:  # confirme par un rayon : nombre impair de traversées = dedans
                h = bvh.ray_cast(x, Vector((.31, .17, .93)).normalized())
                if h[0] is None or n > 20: break
                n += 1; x = h[0] + Vector((.31, .17, .93)).normalized() * 1e-5
            if n % 2: r = max(r, q[3])
    return r * 1000


def mesurer(ex, m, etat, pas=1, controle=10):
    """Angles, contacts et traversées, image par image."""
    L = []; T = m.tete
    contact = set(getattr(ex, 'CONTACTS', ())); libres = [o for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith(('Corps', 'Short', 'Chaussure', 'Cable', 'Sol'))]
    for i in range(0, UNIQUES, pas):
        p = avancee(i); info = poser(ex, m, etat, p); r = dict(i=i, p=round(p, 4))
        for c in 'lr':
            r['genou_' + c] = 180 - angle(T('thigh_' + c), T('calf_' + c), T('foot_' + c)); r['coude_' + c] = 180 - angle(T('upperarm_' + c), T('lowerarm_' + c), T('hand_' + c))
            r['hanche_' + c] = angle(T('spine_03'), T('thigh_' + c), T('calf_' + c)); r['bras_' + c] = angle(T('pelvis') if 0 else T('upperarm_' + c) + (T('pelvis') - T('spine_03')), T('upperarm_' + c), T('lowerarm_' + c))
            for n, o in (('main_', 'bras'), ('pied_', 'jambe')): b = {'bras': 'hand_', 'jambe': 'foot_'}[o] + c; r[n + c] = (T(b) - m.cible[o + c].location).length * 1000; r['pos_' + n + c] = tuple(T(b))
            r['pos_coude_' + c], r['pos_genou_' + c] = tuple(T('lowerarm_' + c)), tuple(T('calf_' + c))
            q = m.rig.matrix_world.to_quaternion() @ (m.pb['foot_' + c].matrix.to_quaternion() @ m.b['foot_' + c].matrix_local.to_quaternion().inverted()); r['pied_rot_' + c] = tuple(q)
        if i % controle == 0:
            bv, v = arbre(bpy.data.objects['Corps']); bs, vs = arbre(bpy.data.objects['Short']); pts = v + vs
            r['traverse'], r['contact'] = {}, {}
            for o in libres:
                bo, vo = arbre(o); lo, hi = np.min(vo, 0) - .002, np.max(vo, 0) + .002; A = np.array(pts); d = profondeur(bo, [pts[k] for k in np.where(((A > lo) & (A < hi)).all(1))[0]])
                if d > 1: r['contact' if o.name.split('.')[0] in contact else 'traverse'][o.name] = round(d, 1)
            r['jeu'] = {}
            for o in libres:  # distance entre le corps et les appuis, en mm
                if o.name.split('.')[0] in contact: bo, _ = arbre(o); r['jeu'][o.name] = round(min(x[3] for x in (bo.find_nearest(q, .3) for q in pts[::3]) if x[3] is not None) * 1000, 1)
            for n, cb in info.get('cables', {}).items():
                e = [cb.a.lerp(cb.b, k / 80) for k in range(int(80 * (1 - info.get('attache', .0))) + 1)]; r['cable_' + n] = min(min(bvh.find_nearest(q)[3] for q in e) * 1000 if not (z := max(profondeur(bvh, [q]) for q in e)) else -z for bvh in (bv, bs))
        r.update({k: v for k, v in info.items() if isinstance(v, (int, float))}); L.append(r)
    return L


def resume(L):
    S = {}; cles = [k for k in L[0] if isinstance(L[0][k], float) and k != 'p']
    for k in cles: v = [x[k] for x in L if k in x]; S[k] = (round(v[0], 1), round(v[-1], 1), round(min(v), 1), round(max(v), 1))
    t = lambda k: np.array([x[k] for x in L]); sauts = {}
    for k in [k for k in L[0] if k.startswith('pos_')]:
        d = np.linalg.norm(np.diff(t(k), axis=0), axis=1) * 1000; acc = np.linalg.norm(np.diff(t(k), 2, axis=0), axis=1) * 1000; sauts[k[4:]] = dict(course=round(float(np.linalg.norm(t(k).max(0) - t(k).min(0)) * 1000), 1), pas_max=round(float(d.max()), 1), saccade_max=round(float(acc.max()), 2))
    S['mouvement_mm'] = sauts; S['traverse_mm'] = {k: max(x['traverse'].get(k, 0) for x in L if 'traverse' in x) for k in {n for x in L for n in x.get('traverse', {})}}
    S['jeu_appuis_mm'] = {k: max(x['jeu'].get(k, 999) for x in L if 'jeu' in x) for k in next(x['jeu'] for x in L if 'jeu' in x)}
    S['contact_mm'] = {k: (min(x['contact'].get(k, 0) for x in L if 'contact' in x), max(x['contact'].get(k, 0) for x in L if 'contact' in x)) for k in {n for x in L for n in x.get('contact', {})}}
    for c in 'lr': q = t('pied_rot_' + c); S['pied_tourne_deg_' + c] = round(float(np.degrees(2 * np.arccos(np.clip(abs(q @ q[0]), 0, 1))).max()), 2)
    return S


def poser(ex, m, etat, p):
    info = ex.poser(m, etat, p, entre) or {}
    m.maj()
    if not m.regle: m.regler(); m.regle = True
    if hasattr(ex, 'ajuster'): info.update(ex.ajuster(m, etat, p) or {}); m.maj()
    return info


def empreinte(ex, vue):
    h = hashlib.sha256(json.dumps(ex.VUES[vue], sort_keys=True).encode())
    for f in [ex.__file__] + [os.path.join(ICI, x) for x in ('animer.py', 'materiel.py', 'gestes.py', 'matieres.py', 'muscles.py', 'sculpture.py', 'mannequin.py')]:
        t = open(f, encoding='utf8').read(); h.update((t.split('VUES =')[0] + t.split('# fin des vues')[-1] if 'VUES =' in t else t).encode())
    return h.hexdigest()[:12]


def principal(ID, mode, vue=None, dossier=None):
    ex = importlib.import_module('exercices.' + ID); effort = scene(ex); m = Mannequin(); etat = ex.materiel(Mt); t0 = time.time()
    if mode == 'essai':  # contrôle rapide : 6 petites images par vue, et les mesures
        s = bpy.context.scene; s.eevee.taa_render_samples = 10; s.render.resolution_percentage = 50; os.makedirs(dossier, exist_ok=True); poser(ex, m, etat, .5)
        for v in ex.VUES:
            camera(ex.VUES[v])
            for k, i in enumerate((0, 14, 24, 34, 44, 60)):
                p = avancee(i); poser(ex, m, etat, p); s.render.filepath = f'{dossier}/{ID}-{v}-{k}.png'
                for n in effort: n.default_value = p
                bpy.ops.render.render(write_still=True)
            for o in [o for o in s.collection.objects if o.type in ('LIGHT', 'CAMERA')]: bpy.data.objects.remove(o)
        L = mesurer(ex, m, etat, 5, 20); json.dump(dict(resume=resume(L)), open(f'{dossier}/{ID}.json', 'w'), default=str); print('OUT essai', ID, round(time.time() - t0, 1), 's'); return
    if mode == 'mesure':
        poser(ex, m, etat, .5); L = mesurer(ex, m, etat); S = resume(L); os.makedirs(dossier, exist_ok=True)
        json.dump(dict(resume=S, images=L), open(f'{dossier}/{ID}-mesures.json', 'w'), indent=1, default=str)
        for k, v in S.items(): print('OUT', k, v)
        return
    camera(ex.VUES[vue]); s = bpy.context.scene; poser(ex, m, etat, .5)
    if mode == 'planche': idx, rep = [0, 12, 20, 26, 32, 40, 48, 60], f'{dossier}/{ID}-{vue}-essai'; s.eevee.taa_render_samples = 16; s.render.resolution_percentage = 100
    else: idx, rep = range(UNIQUES), f'{dossier}/{ID}/{vue}'
    os.makedirs(rep, exist_ok=True); marque = f'{rep}/empreinte.txt'; e = empreinte(ex, vue)
    if mode == 'planche' or not os.path.exists(marque) or open(marque).read() != e:  # réglages changés : on repart de zéro
        for f in glob.glob(rep + '/*.png'): os.remove(f)
    open(marque, 'w').write(e); faits, temps = 0, []
    for i in idx:
        f = f'{rep}/{i:03d}.png'
        if os.path.exists(f): continue
        t = time.time(); p = avancee(i); poser(ex, m, etat, p)
        for n in effort: n.default_value = p
        s.render.filepath = rep + '/en-cours.png'; bpy.ops.render.render(write_still=True); os.replace(rep + '/en-cours.png', f); faits += 1; temps.append(time.time() - t)
    if temps:
        with open(f'{rep}/temps.txt', 'a') as g: g.write(f'{faits} images en {sum(temps):.1f} s, total avec démarrage {time.time() - t0:.1f} s\n')
        print(f'OUT {ID} {vue} {faits} images, {np.median(temps):.2f} s par image, total {time.time() - t0:.1f} s')


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    if a[1] == 'essai':
        import traceback
        for x in a[0].split(','):
            bpy.ops.wm.open_mainfile(filepath='rendus/mannequin.blend')
            if 'gestes' in sys.modules: sys.modules['gestes']._repos.clear()
            try: principal(x, 'essai', None, a[2])
            except Exception as e: print('OUT Error', x, repr(e), traceback.format_exc().replace('\n', ' | ')[-600:])
    else: principal(*a[:2], *( (None, a[2]) if a[1] == 'mesure' else a[2:4]))
