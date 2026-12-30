"""Construit le mannequin (une seule fois) et l'enregistre : blender -b -P blender/mannequin.py -- sortie.blend
Base : MPFB / MakeHuman (modèles CC0). Repère : X = gauche du mannequin, -Y = devant, Z = haut, en mètres."""
import bpy, bmesh, sys, os
import numpy as np
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import addon_utils
import muscles, sculpture

# Formes MakeHuman ajoutées pour un corps plus musclé : (fichier, force)
CARRURE = [('torso/torso-muscle-pectoral-incr', .2), ('torso/torso-muscle-dorsi-incr', .45), ('torso/torso-vshape-incr', .12), ('stomach/stomach-tone-incr', .8)] + \
    [(f'arms/{c}-upperarm-shoulder-muscle-incr', .7) for c in 'lr'] + [(f'arms/{c}-upperarm-muscle-incr', .55) for c in 'lr'] + [(f'arms/{c}-lowerarm-muscle-incr', .45) for c in 'lr'] + \
    [(f'legs/{c}-upperleg-muscle-incr', .5) for c in 'lr'] + [(f'legs/{c}-lowerleg-muscle-incr', .6) for c in 'lr']

FORME = {"gender": 1.0, "age": 0.5, "muscle": 1.0, "weight": 0.5, "proportions": 0.9, "height": 0.6, "cupsize": 0.5, "firmness": 0.5,
         "race": {"asian": 0.0, "caucasian": 1.0, "african": 0.0}}


def lisser(me, ids, poids, tours):
    """Lissage laplacien limité à quelques sommets."""
    vois = {i: [] for i in ids}
    for e in me.edges:
        a, b = e.vertices
        if a in vois: vois[a].append(b)
        if b in vois: vois[b].append(a)
    co = np.array([v.co for v in me.vertices])
    for _ in range(tours):
        n = co.copy()
        for i in ids: n[i] = co[i] + (co[vois[i]].mean(0) - co[i]) * poids[i]
        co = n
    me.vertices.foreach_set('co', co.ravel()); me.update()


def tete_simple(corps, tete):
    """Remplace la tête par une tête de mannequin lisse, aux mêmes dimensions, sans yeux, nez, bouche ni oreilles."""
    me = corps.data; co = np.array([v.co for v in me.vertices])
    bm = bmesh.new(); bm.from_mesh(me)
    # le cou s'arrête à l'intérieur de la nouvelle tête
    lim = lambda y: tete.z - .018 - .05 * min(1, max(0, (tete.y + .03 - y) / .06))
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > lim(v.co.y) and abs(v.co.x) < .13], context='VERTS')
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
    # coupes horizontales : hauteur, demi-largeur, avant, arrière (depuis la base du crâne)
    C = COUPES; n = 28; bm = bmesh.new(); anneaux = []
    for z, w, f, b in C:
        r = []
        for k in range(n):
            t = 2 * np.pi * k / n; ex = .86  # section un peu carrée
            sx, sy = np.sign(np.sin(t)) * abs(np.sin(t)) ** ex, np.cos(t)
            r.append(bm.verts.new((w * sx, tete.y + (f + b) / 2 + (f - b) / 2 * sy, tete.z + z)))
        anneaux.append(r)
    for r1, r2 in zip(anneaux, anneaux[1:]):
        for k in range(n): bm.faces.new((r1[k], r1[(k + 1) % n], r2[(k + 1) % n], r2[k]))
    bm.faces.new(anneaux[0]); bm.faces.new(anneaux[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    m = bpy.data.meshes.new('Tete'); bm.to_mesh(m); bm.free()
    for p in m.polygons: p.use_smooth = True
    o = bpy.data.objects.new('Corps_tete', m); bpy.context.collection.objects.link(o)
    o.vertex_groups.new(name='head').add(range(len(m.vertices)), 1, 'REPLACE')
    li = o.modifiers.new('Lisse', 'SMOOTH'); li.factor = .5; li.iterations = 3
    sb = o.modifiers.new('Finesse', 'SUBSURF'); sb.levels = sb.render_levels = 2
    return o


COUPES = [(-.092, .012, -.098, -.06), (-.087, .029, -.112, -.045), (-.070, .048, -.117, .02), (-.045, .060, -.117, .055), (-.02, .066, -.114, .077), (.005, .069, -.112, .089), (.03, .070, -.112, .100),
          (.06, .075, -.113, .108), (.09, .075, -.108, .106), (.115, .066, -.092, .092), (.135, .048, -.066, .066), (.147, .026, -.034, .036), (.151, .008, -.006, .010)]


def souder(corps, crane):
    """Réunit la tête et le corps en une seule surface, puis fond le raccord sous la mâchoire et à la nuque."""
    from mathutils.bvhtree import BVHTree
    vl = bpy.context.view_layer; vl.objects.active = crane
    for m in list(crane.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    dg = vl.depsgraph; bc, bt = (BVHTree.FromObject(o, dg) for o in (corps, crane)); proche = lambda q: max(bc.find_nearest(q)[3], bt.find_nearest(q)[3])
    # l'union mélange les poids de quelques sommets : on les relit ensuite par position
    from mathutils.kdtree import KDTree
    tete = corps.vertex_groups['head'].index; avant = [(v.co.copy(), [(g.group, g.weight) for g in v.groups]) for v in corps.data.vertices] + [(v.co.copy(), [(tete, 1.)]) for v in crane.data.vertices]
    kp = KDTree(len(avant)); [kp.insert(c, i) for i, (c, _) in enumerate(avant)]; kp.balance()
    b = corps.modifiers.new('Union', 'BOOLEAN'); b.operation = 'UNION'; b.object = crane; b.solver = 'EXACT'; vl.objects.active = corps
    # la courbe d'intersection : points à la fois sur le corps et sur la tête
    bpy.ops.object.modifier_apply(modifier='Union'); me = corps.data
    tous = list(range(len(me.vertices)))
    for g in corps.vertex_groups: g.remove(tous)
    for v in me.vertices:
        for g, x in avant[kp.find(v.co)[1]][1]: corps.vertex_groups[g].add([v.index], x, 'REPLACE')
    bas = min(v.co.z for v in crane.data.vertices) - .05; haut = bas + .16
    zone = [v.index for v in me.vertices if bas < v.co.z < haut and abs(v.co.x) < .12]; joint = [me.vertices[i].co.copy() for i in zone if proche(me.vertices[i].co) < .0006]
    k = KDTree(len(joint)); [k.insert(c, i) for i, c in enumerate(joint)]; k.balance(); d = {i: k.find(me.vertices[i].co)[2] for i in zone}; ids = [i for i in zone if d[i] < .034]
    p = {i: .62 * min(1, (1 - d[i] / .034) * 1.8) for i in ids}; lisser(me, ids, p, 90); print('OUT raccord', len(joint), len(ids), 'sommets', len(me.vertices))
    # les poids du cou et de la tête se fondent aussi
    gs = {n: corps.vertex_groups[n] for n in ('head', 'neck_01', 'spine_03') if n in corps.vertex_groups}; ix = {g.index: n for n, g in gs.items()}; vois = {i: [] for i in ids}
    for e in me.edges:
        x, y = e.vertices
        if x in vois: vois[x].append(y)
        if y in vois: vois[y].append(x)
    w = {n: np.zeros(len(me.vertices)) for n in gs}
    for i in zone:
        for g in me.vertices[i].groups:
            if g.group in ix: w[ix[g.group]][i] = g.weight
    for _ in range(60):
        for n in w:
            a = w[n].copy()
            for i in ids: a[i] = .5 * w[n][i] + .5 * w[n][vois[i]].mean()
            w[n] = a
    for n in w:
        for i in ids: gs[n].add([i], float(w[n][i]), 'REPLACE')
    bpy.data.objects.remove(crane)


def coque(corps, nom, garder, plans, ecart, epais):
    """Vêtement : copie d'une zone du corps, coupée net par des plans, puis décollée de la peau."""
    o = corps.copy(); o.data = corps.data.copy(); o.name = nom
    bpy.context.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not garder(f.calc_center_median())], context='FACES')
    for co, no, test in plans:
        g = [e for e in bm.verts[:] + bm.edges[:] + bm.faces[:] if test(e.co if isinstance(e, bmesh.types.BMVert) else sum((v.co for v in e.verts), Vector()) / len(e.verts))]
        bmesh.ops.bisect_plane(bm, geom=g, plane_co=co, plane_no=no, clear_outer=True)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.normal_update()
    for v in bm.verts: v.co += v.normal * ecart
    bm.to_mesh(o.data); bm.free()
    s = o.modifiers.new('Epaisseur', 'SOLIDIFY'); s.thickness = epais; s.offset = -1
    return o


def torsion(rig, corps):
    """Un os de plus par avant-bras, pour que la peau se torde sur toute la longueur et pas seulement au poignet."""
    bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT'); eb = rig.data.edit_bones; axes = {}
    for c in 'lr':
        a = eb['lowerarm_' + c]; n = eb.new('torsion_' + c); n.head = a.head.lerp(a.tail, .5); n.tail = a.tail; n.roll = a.roll; n.parent = a; n.use_deform = True
        axes[c] = (a.head.copy(), a.tail.copy())
    bpy.ops.object.mode_set(mode='OBJECT')
    for c in 'lr':
        g, t = corps.vertex_groups['lowerarm_' + c], corps.vertex_groups.new(name='torsion_' + c); h, q = axes[c]; ax = q - h
        for v in corps.data.vertices:
            w = next((x.weight for x in v.groups if x.group == g.index), 0)
            if w: u = min(1, max(0, ((v.co - h).dot(ax) / ax.length_squared - .15) / .75)); t.add([v.index], w * u, 'REPLACE'); g.add([v.index], w * (1 - u), 'REPLACE')
        k = rig.pose.bones['torsion_' + c].constraints.new('COPY_ROTATION'); k.target = rig; k.subtarget = 'hand_' + c; k.use_x = k.use_z = False; k.owner_space = k.target_space = 'LOCAL'; k.influence = .85


def construire(sortie):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    addon_utils.modules_refresh(); bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
    from bl_ext.user_default.mpfb.services.humanservice import HumanService
    corps = HumanService.create_human(mask_helpers=True, detailed_helpers=True, extra_vertex_groups=True, feet_on_ground=True, scale=0.1, macro_detail_dict=FORME)
    from bl_ext.user_default.mpfb.services.targetservice import TargetService
    from bl_ext.user_default.mpfb.services.locationservice import LocationService
    for f, p in CARRURE: TargetService.load_target(corps, os.path.join(LocationService.get_mpfb_data('targets'), f + '.target.gz'), weight=p, name=f.split('/')[1])
    rig = HumanService.add_builtin_rig(corps, "game_engine", import_weights=True)
    corps.name, rig.name = 'Corps', 'Rig'
    bpy.context.view_layer.objects.active = corps
    # Fige la forme, puis enlève les volumes d'aide de MakeHuman.
    corps.shape_key_add(name='final', from_mix=True); co = np.empty(len(corps.data.vertices) * 3); corps.data.shape_keys.key_blocks['final'].data.foreach_get('co', co)
    corps.shape_key_clear(); corps.data.vertices.foreach_set('co', co)
    for m in list(corps.modifiers): corps.modifiers.remove(m)
    ib = corps.vertex_groups['body'].index
    dedans = {v.index for v in corps.data.vertices if any(g.group == ib and g.weight > .5 for g in v.groups)}
    bm = bmesh.new(); bm.from_mesh(corps.data); bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.index not in dedans], context='VERTS'); bm.to_mesh(corps.data); bm.free()
    os_ = {b.name for b in rig.data.bones}
    for g in list(corps.vertex_groups):
        if g.name not in os_: corps.vertex_groups.remove(g)
    # Échelle : 1,80 m.
    z = [v.co.z for v in corps.data.vertices]; print('OUT taille', round(max(z) - min(z), 3))
    b = {n.name: (n.head_local.copy(), n.tail_local.copy()) for n in rig.data.bones}
    me = corps.data
    tete = b['head'][0]
    # Visage : traits effacés, forme gardée.
    crane = tete_simple(corps, tete)
    bas = [v.index for v in me.vertices if abs(v.co.x) < .06 and v.co.y < b['pelvis'][0].y and b['thigh_l'][0].z - .12 < v.co.z < b['thigh_l'][0].z + .06]
    lisser(me, bas, {i: .5 for i in bas}, 25)
    # Maille deux fois plus fine, puis relief musculaire.
    for p in me.polygons: p.use_smooth = True
    sb = corps.modifiers.new('Fin', 'SUBSURF'); sb.levels = sb.render_levels = 2; bpy.context.view_layer.objects.active = corps; bpy.ops.object.modifier_apply(modifier='Fin'); me = corps.data
    sculpture.sculpter(rig, corps); print('OUT sommets', len(me.vertices))
    souder(corps, crane); me = corps.data
    # Short : de la taille au premier tiers de la cuisse.
    hanche, genou = b['thigh_l'][0], b['calf_l'][0]
    zt = hanche.z + .1; ax = (genou - hanche).normalized(); ourlet = hanche + (genou - hanche) * .32
    ag = Vector((-ax.x, ax.y, ax.z)); og = Vector((-ourlet.x, ourlet.y, ourlet.z))
    main = lambda c: abs(c.x) > .3
    short = coque(corps, 'Short', lambda c: c.z < zt + .05 and c.z > ourlet.z - .2 and not main(c),
                  [(Vector((0, 0, zt)), Vector((0, 0, 1)), lambda c: True), (ourlet, ax, lambda c: c.x > 0 and c.z < hanche.z - .06), (og, ag, lambda c: c.x < 0 and c.z < hanche.z - .06)], .007, .006)
    # Chaussures : enveloppe simple du pied, semelle plate.
    for c, s in (('l', 1), ('r', -1)):
        che = b[f'foot_{c}'][0]
        bm = bmesh.new(); bm.from_mesh(me); hz = che.z + .02
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.x * s < 0 or v.co.z > hz + .06], context='VERTS')
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, hz), plane_no=(0, 0, 1), clear_outer=True)
        bm.normal_update(); zmin = min(v.co.z for v in bm.verts)
        for v in bm.verts: v.co += v.normal * .008
        bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0)
        for z0 in (zmin - .012, zmin + .012):  # semelle : contour du pied, bords droits
            bas_ = [v.co.copy() for v in bm.verts if v.co.z < zmin + .05] if z0 < zmin else bas_
            for q in bas_: bm.verts.new((q.x, q.y, z0)).tag = True
        r = bmesh.ops.convex_hull(bm, input=[v for v in bm.verts if v.tag])
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.tag and not v.link_faces], context='VERTS')
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        m = bpy.data.meshes.new('Chaussure_' + c); bm.to_mesh(m); bm.free()
        o = bpy.data.objects.new('Chaussure_' + c, m); bpy.context.collection.objects.link(o)
        rm = o.modifiers.new('Maille', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = .005
        li = o.modifiers.new('Lisse', 'SMOOTH'); li.factor = .5; li.iterations = 14
        g = o.vertex_groups.new(name=f'foot_{c}'); g.add(range(len(m.vertices)), 1, 'REPLACE')
        dg = bpy.context.evaluated_depsgraph_get(); m2 = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = m2
        o.vertex_groups.clear(); gf, gb = o.vertex_groups.new(name=f'foot_{c}'), o.vertex_groups.new(name=f'ball_{c}')
        y0 = b[f'ball_{c}'][0].y
        for v in m2.vertices:
            w = min(1, max(0, (y0 + .02 - v.co.y) / .04)); gf.add([v.index], 1 - w, 'REPLACE'); gb.add([v.index], w, 'REPLACE')
        semelle = min(v.co.z for v in m2.vertices); a = m2.attributes.new('semelle', 'FLOAT', 'POINT')
        for v in m2.vertices: a.data[v.index].value = v.co.z - semelle
        for p in m2.polygons: p.use_smooth = True
        o.parent = rig
    print('OUT semelle', round(semelle, 4))
    # la couleur suit exactement le muscle sculpté
    for nom, parties in sculpture.COULEURS.items(): muscles.MUSCLES[nom] = dict(parties=[dict(r[0], contour=r[1]) for r in (sculpture.RELIEFS[x] if isinstance(x, str) else x for x in parties)])
    muscles.peindre(rig, [corps, short])
    for o in (corps, short):
        for p in o.data.polygons: p.use_smooth = True
        o.parent = rig
    torsion(rig, corps)
    for o in [x for x in bpy.data.objects if x.type == 'MESH']:
        a = o.modifiers.new('Armature', 'ARMATURE'); a.object = rig; a.use_deform_preserve_volume = True
        while o.modifiers[0].name != 'Armature': bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_move_to_index(modifier='Armature', index=0)
        if o.name == 'Corps':
            sb = None  # maille déjà fine
    print('OUT os', {k: tuple(round(x, 3) for x in v[0]) for k, v in b.items() if not k.endswith('_r') and not any(d in k for d in ('index', 'middle', 'ring', 'pinky', 'thumb'))})
    print('OUT doigts', [k for k in b if k.endswith('_l') and any(d in k for d in ('index', 'thumb'))])
    os.makedirs(os.path.dirname(sortie), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=sortie)


if __name__ == '__main__':
    construire(sys.argv[sys.argv.index('--') + 1])
