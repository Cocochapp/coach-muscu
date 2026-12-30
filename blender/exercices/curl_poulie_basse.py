"""Curl à la poulie basse, barre droite, paumes vers le haut."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Curl poulie basse'
MUSCLES = dict(principaux=['biceps'], secondaires=['avantbras'])
VUES = {
    'trois-quarts': dict(azimut=38, hauteur=7, vise=(0, -.28, 1.02), cadre=2.35),
    'profil': dict(azimut=90, hauteur=4, vise=(0, -.32, 1.02), cadre=2.35),
}  # fin des vues
CONTACTS = ('Poignee', 'Barre')
CORPS = assis((0, .10, 1.020), 2)
POULIE = Vector((0, -.80, .17))
BAS, HAUT = 14, 128


def materiel(K):
    e = dict(K=K, p=Poulie(K, POULIE, -1, 2.06)); e['barre'] = K.tube('Barre', (0, 0, 0), (0, 0, 1), .0145, K.ACIER()); e['prises'] = [K.tube('Poignee', (0, 0, 0), (0, 0, 1), .0165, K.MOUSSE()) for _ in range(2)]; e['att'] = K.tube('Attache', (0, 0, 0), (0, 0, 1), .009, K.ACIER()); sol(K); return e


def mains(m, p):
    r = {}
    for c, s in COTES: d = Vector((.10 * s, -.10, -1)); v = Vector((0, -1, 0)); f = BAS + (HAUT - BAS) * p; a = flechi((0, -.10, -1), v, f); a = Vector((-.12 * s, a.y * .9928, a.z * .9928)); r[c] = bras(m, c, d, a, paume_flexion((0, -.10, -1), v, f), -v)[0]  # mains toujours au même écart
    return r


def poser(m, e, p, entre):
    m.corps(CORPS); omoplates(m, -2, 4)
    for c, s in COTES: au_sol(m, c, s, .17, .08, 8, (.3 * s, -3, .7))
    r = mains(m, p); T = e['K']._entre; mil = (r['l'] + r['r']) / 2; ax = (r['l'] - r['r']).normalized(); T(e['barre'], mil - ax * .31, mil + ax * .31)
    for k, c in enumerate('lr'): T(e['prises'][k], r[c] - ax * .06, r[c] + ax * .06)
    v = (POULIE - mil).normalized(); T(e['att'], mil, mil + v * .06); a = mil + v * .06
    if 'r0' not in e: q = mains(m, 0); q = (q['l'] + q['r']) / 2; e['r0'] = q + (POULIE - q).normalized() * .06; return poser(m, e, p, entre)
    return dict(cables=dict(main=e['p'].c), leve_mm=e['p'].tendre(a, e['r0']), ecart_prises_mm=(r['l'] - r['r']).length * 1000)


def ajuster(m, e, p): return angles_bras(m)
