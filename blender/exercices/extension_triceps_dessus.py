"""Extension des triceps au-dessus de la tête, dos à la poulie haute."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Extension triceps au-dessus de la tête, poulie'
MUSCLES = dict(principaux=['triceps'], secondaires=['abdos'], discret=['abdos'])
VUES = {
    'profil': dict(azimut=90, hauteur=4, vise=(0, 0.38, 1.12), cadre=2.55),
    'trois-quarts': dict(azimut=128, hauteur=8, vise=(0, 0.34, 1.14), cadre=2.6),
}  # fin des vues
CONTACTS = ('Poignee', 'Brin', 'Embout')
BUSTE = 16  # penché vers l'avant, fixe
CORPS = assis((0, -.10, .985), -BUSTE)
POULIE = Vector((0, .98, 2.06))
PLIE, TENDU = 118, 10


def materiel(K): e = dict(K=K, p=Poulie(K, POULIE, 1, 2.24), corde=Corde(K, .20)); sol(K); return e


def mains(m, e, p):
    R = CORPS.to_quaternion(); r = []
    for c, s in COTES:
        d = R @ Vector((-.10 * s, -.30, 1)); v = R @ Vector((.05 * s, 1, .3)); f = PLIE + (TENDU - PLIE) * p; av = flechi(d, v, f)
        g, a, _ = bras(m, c, d, av, (-s, 0, 0), v * -1); r.append((g, a if a.dot(flechi(d, v, f + 90)) < 0 else -a))
    return r


def poser(m, e, p, entre):
    m.corps(CORPS); omoplates(m, 26, 0); dos_rond(m, 0, 0, 0, -6, -4)
    m.pied('l', Vector((.13, -.40, .092)), rot((0, 0, 1), 4), Vector((.2, -3, .7))); m.pied('r', Vector((-.14, .20, .125)), rot((1, 0, 0), 14), Vector((-.2, -3, .4))); m.tourner('ball_r', (1, 0, 0), -14)
    r = mains(m, e, p); a = e['corde'].tendre(r, POULIE)
    if 'r0' not in e: e['r0'] = e['corde'].tendre(mains(m, e, 0), POULIE); return poser(m, e, p, entre)
    return dict(cables=dict(main=e['p'].c), leve_mm=e['p'].tendre(a, e['r0']))


def ajuster(m, e, p): r = angles_bras(m); r['coude_y_mm'] = m.tete('lowerarm_l').y * 1000; r['coude_z_mm'] = m.tete('lowerarm_l').z * 1000; return r
