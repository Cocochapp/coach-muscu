"""Image fixe de l'écran de repos : assis, dos appuyé, mains posées sur les cuisses. Aucun muscle coloré."""
from mathutils import Vector
from gestes import *
NOM = 'Repos'
MUSCLES = dict(principaux=[], secondaires=[])
VUES = {
    'fixe': dict(azimut=38, hauteur=7, vise=(0, -.06, 0.80), cadre=2.0),
}  # fin des vues
CONTACTS = ('Dossier', 'Assise')
HANCHE_, RECUL = Vector((0, -.04, .60)), 20
CORPS = assis(HANCHE_, RECUL)


def materiel(K): banc(K, HANCHE_, RECUL, (.99, 1.80), .26, .36); sol(K); return dict(K=K)


def poser(m, e, p, entre):
    m.corps(CORPS); omoplates(m, -3, 0)
    for c, s in COTES:
        au_sol(m, c, s, .20, HANCHE_.y - .52, 12); d = Vector((.20 * s, -.20, -1)); v = Vector((-.12 * s, -1, -.36)); bras(m, c, d, v, Vector((0, .36, -1)), Vector((0, 1, 0)), serre=.35)
    return {}


def ajuster(m, e, p): return angles_bras(m)
