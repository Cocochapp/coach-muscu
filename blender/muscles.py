"""Contours anatomiques, dessinés sur le mannequin au repos (côté gauche, l'autre est son miroir).
Chaque sommet reçoit la distance signée au bord du muscle, en cm : le bord reste net quelle que soit la finesse du maillage.
Trois repères possibles :
  membre : (u le long de l'os de 0 à 1, angle autour de l'os en degrés, 0 = direction de référence)
  tronc  : (hauteur z en m, angle en degrés, 0 = milieu du dos, 90 = flanc, 180 = devant)
  plan   : (x, z) en m, vu de face ou de dos"""
import numpy as np

QUADRICEPS = [(.03, 8), (.12, 34), (.25, 62), (.42, 82), (.6, 84), (.76, 72), (.87, 54), (.925, 36), (.93, 18), (.945, 0), (.95, -18), (.975, -36), (.965, -56), (.9, -70), (.8, -68), (.66, -50), (.48, -36), (.3, -24), (.14, -10)]
MUSCLES = {
    'quadriceps': dict(type='membre', os=('thigh_l', 'calf_l'), ref=(0, -1, 0), rayon=.085, groupes=('thigh_l', 'calf_l', 'pelvis'), contour=QUADRICEPS,
                       lignes=[[(.2, 30), (.4, 30), (.6, 25), (.78, 14), (.9, 10)], [(.3, -12), (.5, -14), (.68, -14), (.82, -10), (.92, -8)]]),
    'fessiers': dict(type='plan', cote='dos', contour=[(.012, 1.075), (.035, 1.112), (.08, 1.118), (.125, 1.09), (.16, 1.04), (.178, .985), (.17, .935), (.135, .905), (.085, .897), (.04, .905), (.014, .935), (.008, 1.0)], lignes=[], ymin=.0),
    'dorsaux': dict(type='tronc', contour=[(1.128, 3), (1.27, 3), (1.32, 15), (1.365, 32), (1.385, 48), (1.4, 66), (1.425, 84), (1.44, 100), (1.40, 108), (1.33, 106), (1.26, 100), (1.20, 88), (1.15, 66), (1.132, 40)], lignes=[], sans=('upperarm_l', 'lowerarm_l')),
    'trapezes': dict(type='tronc', contour=[(1.53, 2), (1.532, 22), (1.525, 44), (1.51, 62), (1.485, 60), (1.45, 47), (1.40, 38), (1.36, 26), (1.315, 11), (1.285, 2)], lignes=[], sans=('upperarm_l', 'lowerarm_l')),
    'trapeze_sup': dict(type='cou', contour=[(0.0, 1.69), (.035, 1.685), (.052, 1.65), (.064, 1.615), (.088, 1.59), (.13, 1.57), (.185, 1.555), (.188, 1.535), (.13, 1.525), (.07, 1.51), (0.0, 1.49)],
                        contour_face=[(.056, 1.632), (.062, 1.615), (.085, 1.585), (.13, 1.565), (.175, 1.55), (.17, 1.538), (.12, 1.545), (.08, 1.556), (.058, 1.585), (.050, 1.618)], lignes=[]),
    'cote': dict(type='membre', os=('upperarm_l', 'lowerarm_l'), ref=(1, 0, .9), rayon=.055, groupes=('upperarm_l', 'clavicle_l', 'spine_03'),
                 contour=[(-.2, 28), (-.21, 0), (-.18, -30), (-.05, -44), (.12, -47), (.28, -36), (.44, -17), (.56, -2), (.57, 6), (.46, 20), (.3, 38), (.12, 47), (-.05, 42)], lignes=[]),
    'biceps': dict(type='membre', os=('upperarm_l', 'lowerarm_l'), ref='flexion', rayon=.05, groupes=('upperarm_l', 'lowerarm_l'),
                   contour=[(.2, 16), (.32, 40), (.5, 54), (.68, 52), (.82, 34), (.93, 10), (.95, -6), (.84, -32), (.7, -50), (.5, -54), (.32, -42), (.2, -20)], lignes=[[(.3, 2), (.5, 2), (.75, 0)]]),
}


def courbe(pts, n=10, ferme=True):
    p = np.array(pts, float); m = len(p); r = []
    for i in range(m if ferme else m - 1):
        a, b, c, d = (p[(i + k) % m] if ferme else p[min(m - 1, max(0, i + k))] for k in (-1, 0, 1, 2))
        for t in np.arange(n) / n: r.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not ferme: r.append(p[-1])
    return np.array(r)


def distance(q, poly, ferme=True):
    """Distance signée (positive dedans) de chaque point à un contour."""
    a, b = poly, np.roll(poly, -1, 0)
    if not ferme: a, b = poly[:-1], poly[1:]
    ab = b - a; t = np.clip(((q[:, None] - a) * ab).sum(2) / np.maximum((ab ** 2).sum(1), 1e-12), 0, 1)
    d = np.linalg.norm(q[:, None] - (a + t[..., None] * ab), axis=2).min(1)
    if not ferme: return d
    x, y = q[:, 0:1], q[:, 1:2]; cr = ((a[:, 1] > y) != (b[:, 1] > y)) & (x < (b[:, 0] - a[:, 0]) * (y - a[:, 1]) / np.where(b[:, 1] == a[:, 1], 1e-12, b[:, 1] - a[:, 1]) + a[:, 0])
    return np.where(cr.sum(1) % 2 == 1, d, -d)


def calculer(nom, co, poids, os_, m=None):
    m = m or MUSCLES[nom]
    if 'parties' in m:  # plusieurs chefs : chacun garde son bord, le sillon entre eux reste visible
        r = [calculer(nom, co, poids, os_, x) for x in m['parties']]; return np.max([x[0] for x in r], 0), np.min([x[1] for x in r], 0), r[0][2]
    p = co.copy(); g = p[:, 0] < 0; p[:, 0] = abs(p[:, 0]); ech = np.array([1., 1.]); masque = np.ones(len(p), bool)
    if m['type'] == 'membre':
        a, b = np.array(os_[m['os'][0]][0]), np.array(os_[m['os'][1]][0]); L = np.linalg.norm(b - a); ax = (b - a) / L
        ref = np.array(os_['hand_l'][0]) - b if isinstance(m['ref'], str) else np.array(m['ref'], float)
        ref = ref - ax * (ref @ ax); ref /= np.linalg.norm(ref); lat = np.cross(ax, ref)
        if lat[0] < 0: lat = -lat
        if 'vers' in m: lat = lat if lat @ np.array(m['vers'], float) > 0 else -lat
        elif m['os'][0] == 'upperarm_l': lat = np.cross(ax, ref); lat = lat if lat[1] < 0 else -lat
        v = p - a; q = np.stack([(v @ ax) / L, np.degrees(np.arctan2(v @ lat, v @ ref))], 1); ech = np.array([L, np.radians(1) * m['rayon']])
    elif m['type'] == 'tronc':
        q = np.stack([p[:, 2], np.degrees(np.arctan2(p[:, 0] / .165, (p[:, 1] + .015) / .105))], 1); ech = np.array([1, np.radians(1) * .14])
    else:
        q = p[:, [0, 2]]
    cen = courbe(m['contour']) * ech
    d = distance(q * ech, cen)
    if m['type'] == 'cou':
        f = distance(q * ech, courbe(m['contour_face']) * ech); t = np.clip((p[:, 1] + .045) / .03, 0, 1); d = f * (1 - t) + d * t
    if m['type'] == 'plan': d = np.minimum(d, (p[:, 1] - m['ymin']) * (1 if m['cote'] == 'dos' else -1))
    if 'groupes' in m:
        w = sum(poids.get(x, 0) for x in m['groupes']) + sum(poids.get(x[:-1] + 'r', 0) for x in m['groupes'] if x.endswith('_l')); masque = w > .35
    if 'sans' in m: masque = sum(poids.get(x, 0) + poids.get(x[:-1] + 'r', 0) for x in m['sans']) < .75
    d = np.where(masque, d, np.minimum(d, -.03))
    l = np.full(len(p), 1.)
    for li in m['lignes']: l = np.minimum(l, distance(q * ech, courbe(li, ferme=False) * ech, False))
    return np.clip(d * 100, -3, 3), np.clip(l * 100, 0, 3), g


def peindre(rig, objets):
    os_ = {b.name: (tuple(b.head_local), tuple(b.tail_local)) for b in rig.data.bones}
    for o in objets:
        me = o.data; co = np.array([v.co for v in me.vertices]); poids = {g.name: np.zeros(len(co)) for g in o.vertex_groups}; noms = {g.index: g.name for g in o.vertex_groups}
        for v in me.vertices:
            for x in v.groups: poids[noms[x.group]][v.index] = x.weight
        for nom in MUSCLES:
            d, l, droite = calculer(nom, co, poids, os_)
            for pre, val in (('m_', d),): me.attributes.new(pre + nom, 'FLOAT', 'POINT').data.foreach_set('value', val.astype(np.float32))
        me.attributes.new('droite', 'FLOAT', 'POINT').data.foreach_set('value', np.where(droite, 1., 0.).astype(np.float32))
