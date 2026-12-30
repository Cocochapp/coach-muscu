"""Extension des triceps à la corde : coudes fixes, la corde s’écarte en bas."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Extension triceps corde'
MUSCLES = dict(principaux=['triceps'], secondaires=['avantbras'], discret=['avantbras'])
VUES = {
    'profil': dict(azimut=90, hauteur=4, vise=(0, -.24, 1.08), cadre=2.45),
    'trois-quarts': dict(azimut=136, hauteur=8, vise=(0, -.20, 1.08), cadre=2.45),
}  # fin des vues
CONTACTS = ('Poignee', 'Embout')
CORPS = assis((0, .16, .995), -12)
POULIE = Vector((0, -.56, 2.04))
PLIE, TENDU = 104, 7


def materiel(K): e = dict(K=K, p=Poulie(K, POULIE, -1, 2.22), corde=Corde(K, .28)); sol(K); return e


def mains(m, p, entre):
    r = []
    for c, s in COTES:
        d = Vector((.14 * s, .06, -1)); o = entre(p, (0, -.30), (.6, -.16), (1, .06)); v = Vector((o * s, -1, 0)); f = PLIE + (TENDU - PLIE) * p; av = flechi(d, v, f)
        if p > .6: av = (av + Vector((.05 * s * (p - .6) / .4, 0, 0))).normalized()
        g, a, _ = bras(m, c, d, av, (-s, entre(p, (0, 0), (.6, .1), (1, .75)), 0), Vector((.3 * s, 1, 0))); a = a if a.dot(Vector((0, -.3, -1)) if p > .5 else Vector((0, 0, -1))) > 0 else -a; r.append((g, a))
    return r


def poser(m, e, p, entre):
    m.corps(CORPS); omoplates(m, -3, 3); dos_rond(m, 0, 0, 0, -4, 0)
    for c, s in COTES: au_sol(m, c, s, .17, .10, 8, (.3 * s, -3, .7))
    r = mains(m, p, entre); a = e['corde'].tendre(r, POULIE)
    if 'r0' not in e: e['r0'] = e['corde'].tendre(mains(m, 0, entre), POULIE); return poser(m, e, p, entre)
    return dict(cables=dict(main=e['p'].c), leve_mm=e['p'].tendre(a, e['r0']), ecart_prises_mm=(r[0][0] - r[1][0]).length * 1000)


def ajuster(m, e, p): r = angles_bras(m); r['coude_y_mm'] = m.tete('lowerarm_l').y * 1000; return r
