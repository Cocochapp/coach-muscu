"""Face pull à la corde : la corde vient vers le front, coudes hauts et ouverts."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Face pull'
MUSCLES = dict(principaux=['arriere'], secondaires=['trapezes', 'biceps'])
VUES = {
    'dos': dict(azimut=152, hauteur=10, vise=(0, -.28, 1.10), cadre=2.45),
    'profil': dict(azimut=62, hauteur=8, vise=(0, -.42, 1.08), cadre=2.5),
}  # fin des vues
CONTACTS = ('Poignee', 'Embout')
CORPS = assis((0, .18, 1.0), 4)
POULIE = Vector((0, -1.12, 1.66))


def materiel(K): e = dict(K=K, p=Poulie(K, POULIE, -1, 2.16), corde=Corde(K, .30)); sol(K); return e


def mains(m, p, entre):
    r = []
    for c, s in COTES:
        d = tourne((.02 * s, -.99, -.02), (.93 * s, -.02, .10), p); av = tourne(tourne((-.12 * s, -.98, .05), (.05 * s, -.9, .45), min(1, p * 2)), (-.40 * s, -.62, .68), max(0, p * 2 - 1)) if False else tourne((-.14 * s, -.98, .05), (-.46 * s, -.50, .74), p)
        g, a, _ = bras(m, c, d, av, tourne((-s, 0, .02), (-.80 * s, .50, 0), p), (s, 0, -.6)); a = a if a.z < 0 else -a; r.append((g, a))
    return r


def poser(m, e, p, entre):
    m.corps(CORPS); omoplates(m, 0, entre(p, (0, -13), (1, 15)))
    m.pied('l', Vector((.15, -.10, .092)), rot((0, 0, 1), 6), Vector((.25, -3, .7))); m.pied('r', Vector((-.15, .34, .105)), rot((0, 0, 1), -10) @ rot((1, 0, 0), 6), Vector((-.3, -3, .6)))
    r = mains(m, p, entre); a = e['corde'].tendre(r, POULIE)
    if 'r0' not in e: e['r0'] = e['corde'].tendre(mains(m, 0, entre), POULIE); return poser(m, e, p, entre)
    return dict(cables=dict(main=e['p'].c), leve_mm=e['p'].tendre(a, e['r0']), main_z_mm=r[0][0].z * 1000, main_y_mm=r[0][0].y * 1000, ecart_prises_mm=(r[0][0] - r[1][0]).length * 1000)


def ajuster(m, e, p): r = angles_bras(m); r['front_z_mm'] = (m.tete('head').z + .09) * 1000; return r
