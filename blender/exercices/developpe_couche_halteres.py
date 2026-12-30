"""Développé couché aux haltères."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Développé couché haltères'
MUSCLES = dict(principaux=['pecs'], secondaires=['triceps', 'epaules'])
VUES = {
    'trois-quarts': dict(azimut=40, hauteur=24, vise=(0, -0.12, 0.62), cadre=2.3),
    'profil': dict(azimut=90, hauteur=8, vise=(0, -0.12, 0.68), cadre=2.35),
}  # fin des vues
CONTACTS = ('Dossier', 'Poignee')
HANCHE_, RECUL = Vector((0, -.32, .545)), 90
CORPS = assis(HANCHE_, RECUL)


def materiel(K):
    banc(K, HANCHE_, RECUL, (.93, 1.86), .28); sol(K); return dict(K=K, h={c: haltere(K) for c, _ in COTES})


def poser(m, e, p, entre):
    m.corps(CORPS); omoplates(m, 0, 10 - 6 * p); R = CORPS.to_quaternion()
    for c, s in COTES:
        au_sol(m, c, s, .30, HANCHE_.y - .40, 12, (.50 * s, -3, 1.3))
        d = tourne(R @ Vector((.68 * s, .16, -.70)), R @ Vector((.10 * s, -1, -.10)), p); av = Vector((entre(p, (0, .02), (1, -.07)) * s, .02, 1))
        g, a, _ = bras(m, c, d, av, entre(p, (0, (.35 * s, -1, 0)), (1, (0, -1, 0))), (s, -.3, 0)); oriente(e['h'][c], g, a)
    return {}


def ajuster(m, e, p): return angles_bras(m)
