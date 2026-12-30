"""Développé des épaules aux haltères, dos appuyé."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Développé épaules haltères'
MUSCLES = dict(principaux=['epaules'], secondaires=['cote', 'triceps'])
VUES = {
    'trois-quarts': dict(azimut=20, hauteur=36, vise=(0, -0.02, 1.0), cadre=2.3),
    'dos': dict(azimut=152, hauteur=22, vise=(0, 0.04, 1.0), cadre=2.35),
}  # fin des vues
CONTACTS = ('Dossier', 'Assise', 'Poignee')
HANCHE_, RECUL = Vector((0, .10, .57)), 12
CORPS = assis(HANCHE_, RECUL)


def materiel(K): banc(K, HANCHE_, RECUL, (.99, 1.52), .28); sol(K); return dict(K=K, h={c: haltere(K) for c, _ in COTES})


def poser(m, e, p, entre):
    m.corps(CORPS); omoplates(m, entre(p, (0, 0), (1, 17)), 2); dos_rond(m, 0, 0, 0, 4, 6)
    for c, s in COTES:
        au_sol(m, c, s, .24, HANCHE_.y - .50, 12); d = tourne((.80 * s, -.42, -.44), (.30 * s, -.10, .95), p); av = Vector((entre(p, (0, .02), (1, -.16)) * s, 0, 1))
        g, a, _ = bras(m, c, d, av, (.12 * s, -1, 0), (s, -.2, 0)); oriente(e['h'][c], g, a)
    return {}


def ajuster(m, e, p): return angles_bras(m)
