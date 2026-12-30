"""Développé incliné à la machine : leviers au-dessus et derrière la tête."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Développé incliné machine'
MUSCLES = dict(principaux=['pecs'], secondaires=['epaules', 'triceps'])
VUES = {
    'trois-quarts': dict(azimut=36, hauteur=16, vise=(0, 0.1, 0.9), cadre=2.35),
    'profil': dict(azimut=90, hauteur=6, vise=(0, 0.14, 0.9), cadre=2.35),
}  # fin des vues
CONTACTS = ('Dossier', 'Assise', 'Poignee')
HANCHE_, RECUL = Vector((0, .10, .56)), 32
CORPS = assis(HANCHE_, RECUL)
COUDE = 52  # angle entre le bras et le buste, en bas


def geste(m, c, s):
    """Départ et arrivée des mains, calculés une fois depuis les bras."""
    R = CORPS.to_quaternion(); S = CORPS @ m.b['upperarm_' + c].head_local; a = math.radians(COUDE)
    d0, d1 = R @ Vector((math.sin(a) * .93 * s, math.sin(a) * .30, -math.cos(a))), R @ Vector((.24 * s, -.90, .18)); av = R @ Vector((-.10 * s, -.93, .32)); pa = R @ Vector((0, .3, -1))
    g0, g1 = calcul_bras(m, c, d0, av, pa, S)[3], S + (calcul_bras(m, c, d1, av, pa, S)[3] - S) * .945; return d0, d1, av, pa, g0, g1, Arc(g0, g1, R @ Vector((0, .2, 1)), .95)


def materiel(K):
    import bpy
    s = Siege(K, HANCHE_, RECUL, (.98, 1.80), .40, .80); sol(K); e = dict(K=K, siege=s, leviers={})
    for c, _ in COTES: e['leviers'][c] = (K.tube('Levier', (0, 0, 0), (0, 0, 1), .021, K.CADRE()), K.tube('Poignee', (0, 0, 0), (0, 0, 1), .0165, K.MOUSSE()), K.tube('Retour', (0, 0, 0), (0, 0, 1), .017, K.ACIER()))
    return e


def poser(m, e, p, entre):
    m.corps(CORPS); K = e['K']; omoplates(m, 0, 6)
    if 'g' not in e: e['g'] = {c: geste(m, c, s) for c, s in COTES}
    for c, s in COTES:
        d0, d1, av, pa, g0, g1, arc = e['g'][c]; g = arc(p); S = CORPS @ m.b['upperarm_' + c].head_local; d = tourne(d0, d1, p)
        au_sol(m, c, s, .20, HANCHE_.y - .50); m.poignee(c, g, av, pa, S + d * .9); m.fermer(c)
        x = Vector((1, 0, 0)); T = K._entre; lv, pg, re = e['leviers'][c]; ext = g + x * s * .10; pv = Vector((ext.x, arc.pivot.y, arc.pivot.z)); T(pg, g - x * s * .06, ext); T(re, ext, ext + (pv - ext).normalized() * .02); T(lv, ext, pv)
        if 'axe' not in e:
            z = pv.z; y = pv.y; e['axe'] = 1; K.tube('Axe_leviers', (-abs(ext.x) - .05, y, z), (abs(ext.x) + .05, y, z), .024, K.ACIER()); K.boite('Mat', (0, .84, (z + .05) / 2), (.10, .09, z + .05), K.CADRE()); K.boite('Bras_mat', (0, (y + .84) / 2, z), (.08, abs(.84 - y) + .06, .07), K.CADRE())
    h = p * .30; e['siege'].lever(h); return dict(leve_mm=h * 1000)


def ajuster(m, e, p): return angles_bras(m)
