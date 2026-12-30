"""Pull-over à la poulie haute, barre droite."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Pull-over poulie haute'
MUSCLES = dict(principaux=['dorsaux'], secondaires=['triceps', 'abdos'], discret=['abdos'])
VUES = {
    'profil': dict(azimut=90, hauteur=4, vise=(0, -.30, 1.10), cadre=2.5),
    'trois-quarts': dict(azimut=138, hauteur=8, vise=(0, -.26, 1.10), cadre=2.5),
}  # fin des vues
CONTACTS = ('Poignee', 'Barre')
BUSTE, COUDE = 22, 14
CORPS = assis((0, .20, .965), -BUSTE)
POULIE = Vector((0, -.98, 2.06))
HAUT, BAS = 122, 8  # angle du bras avec le buste


def materiel(K):
    e = dict(K=K, p=Poulie(K, POULIE, -1, 2.24)); e['barre'] = K.tube('Barre', (0, 0, 0), (0, 0, 1), .0145, K.ACIER()); e['prises'] = [K.tube('Poignee', (0, 0, 0), (0, 0, 1), .0165, K.MOUSSE()) for _ in range(2)]; e['att'] = K.tube('Attache', (0, 0, 0), (0, 0, 1), .009, K.ACIER()); sol(K); return e


def mains(m, p):
    R = CORPS.to_quaternion(); r = {}
    for c, s in COTES:
        a = math.radians(HAUT + (BAS - HAUT) * p); d = R @ Vector((.03 * s, -math.sin(a), -math.cos(a))); bas = R @ Vector((0, math.cos(a), -math.sin(a))); av = flechi(d, -bas + Vector((-.25 * s, 0, 0)), COUDE)
        r[c] = bras(m, c, d, av, bas, Vector((.8 * s, 0, 0)) + bas)[0]
    return r


def poser(m, e, p, entre):
    m.corps(CORPS); omoplates(m, entre(p, (0, 14), (.6, 2), (1, -3)), 0); dos_rond(m, 0, 0, 0, -8, -6)
    for c, s in COTES: au_sol(m, c, s, .17, .10, 8, (.3 * s, -3, .8))
    r = mains(m, p); T = e['K']._entre; mil = (r['l'] + r['r']) / 2; ax = (r['l'] - r['r']).normalized(); T(e['barre'], mil - ax * .33, mil + ax * .33)
    for k, c in enumerate('lr'): T(e['prises'][k], r[c] - ax * .06, r[c] + ax * .06)
    v = (POULIE - mil).normalized(); T(e['att'], mil, mil + v * .07); a = mil + v * .07
    if 'r0' not in e: q = mains(m, 0); q = (q['l'] + q['r']) / 2; e['r0'] = q + (POULIE - q).normalized() * .07; return poser(m, e, p, entre)
    return dict(cables=dict(main=e['p'].c), leve_mm=e['p'].tendre(a, e['r0']), ecart_prises_mm=(r['l'] - r['r']).length * 1000)


def ajuster(m, e, p): return angles_bras(m)
