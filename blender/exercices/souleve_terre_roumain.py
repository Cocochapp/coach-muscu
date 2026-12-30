"""Soulevé de terre roumain aux haltères : les hanches reculent, le dos reste neutre."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Soulevé de terre roumain haltères'
MUSCLES = dict(principaux=['ischios'], secondaires=['fessiers', 'lombaires'])
VUES = {
    'profil': dict(azimut=90, hauteur=3, vise=(0, -.02, .94), cadre=2.2),
    'trois-quarts': dict(azimut=142, hauteur=8, vise=(0, -.02, .93), cadre=2.2),
}  # fin des vues
CONTACTS = ('Poignee',)
BAS = 72  # inclinaison du buste en bas


def materiel(K): sol(K); return dict(K=K, h={c: haltere(K, .058, .07) for c, _ in COTES})


def poser(m, e, p, entre):
    lean = entre(p, (0, BAS), (1, 2)); cu = math.radians(entre(p, (0, 30), (1, 4))); ti = math.radians(entre(p, (0, 3), (1, 3))); g = Vector((0, .02 - .468 * math.sin(ti), .092 + .468 * math.cos(ti))); h = g + Vector((0, .482 * math.sin(cu), .478 * math.cos(cu)))
    m.corps(assis(h, -lean)); omoplates(m, -2, 4 * p); dos_rond(m, 0, 0, 0, -entre(p, (0, 10), (1, 0)), -entre(p, (0, 10), (1, 0)))
    for c, s in COTES: au_sol(m, c, s, .15, .02, 6, (.2 * s, -4, .8))
    m.maj(); R = .5525
    for c, s in COTES:
        S = m.tete('upperarm_' + c); x = .185 * s; zg = S.z - R - .06
        # la charge reste à quelques centimètres devant la jambe, à toute hauteur
        def devant(z): return (g.y + (h.y - g.y) * min(1, max(0, (z - g.z) / (h.z - g.z))) if z > g.z else .02 + (g.y - .02) * (z - .092) / (g.z - .092)) - entre(min(1, max(0, (z - .3) / .6)), (0, .125), (.45, .150), (1, .178))
        W = None
        for _ in range(4): y = devant(zg); W = Vector((x, y - .03, 0)); dz = math.sqrt(max(.01, R * R - (W.x - S.x) ** 2 - (W.y - S.y) ** 2)); zg = S.z - dz - .085
        c0 = Vector((x, y, zg)); f = (Vector((x, y - .03, zg + .085)) - S).normalized(); f = Vector((f.x * .3, f.y * .3, -1)); m.poignee(c, c0, f, (0, 1, 0), Vector((S.x + .5 * s, S.y + .6, S.z - .28))); m.fermer(c); oriente(e['h'][c], c0, (1, .10 * s, 0))
    return dict(hanche_recul_mm=h.y * 1000, haltere_z_mm=zg * 1000, buste_penche_deg=lean, genou_z_mm=g.z * 1000)


def ajuster(m, e, p): return {}
