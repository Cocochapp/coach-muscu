"""Développé incliné aux haltères, banc à 25°."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Développé incliné haltères'
MUSCLES = dict(principaux=['pecs'], secondaires=['epaules', 'triceps'])
VUES = {
    'trois-quarts': dict(azimut=38, hauteur=18, vise=(0, -0.06, 0.8), cadre=2.35),
    'profil': dict(azimut=90, hauteur=6, vise=(0, -0.04, 0.8), cadre=2.35),
}  # fin des vues
CONTACTS = ('Dossier', 'Assise', 'Poignee')
HANCHE_, RECUL = Vector((0, -.14, .56)), 65
CORPS = assis(HANCHE_, RECUL)


def materiel(K): banc(K, HANCHE_, RECUL, (.97, 1.84), .28, .34); sol(K); return dict(K=K, h={c: haltere(K) for c, _ in COTES})


def poser(m, e, p, entre):
    m.corps(CORPS); omoplates(m, 0, 9 - 5 * p); R = CORPS.to_quaternion()
    for c, s in COTES:
        au_sol(m, c, s, .25, HANCHE_.y - .46, 12, (.45 * s, -3, 1.2)); d = tourne(R @ Vector((.70 * s, .20, -.68)), Vector((.12 * s, .10, 1)), p); av = Vector((entre(p, (0, .02), (1, -.09)) * s, .02, 1))
        g, a, _ = bras(m, c, d, av, entre(p, (0, (.30 * s, -1, 0)), (1, (0, -1, 0))), (s, -.3, 0)); oriente(e['h'][c], g, a)
    return {}


def ajuster(m, e, p): return angles_bras(m)
