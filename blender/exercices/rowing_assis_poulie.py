"""Rowing assis à la poulie, poignée serrée, buste immobile."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Rowing assis poulie'
MUSCLES = dict(principaux=['trapezes'], secondaires=['dorsaux', 'biceps', 'arriere'])
VUES = {
    'profil': dict(azimut=90, hauteur=5, vise=(0, -0.4, 0.92), cadre=2.55),
    'trois-quarts': dict(azimut=142, hauteur=14, vise=(0, -0.3, 0.9), cadre=2.5),
}  # fin des vues
CONTACTS = ('Assise', 'Poignee', 'Repose_pied')
HANCHE_ = Vector((0, .30, .50))
CORPS = assis(HANCHE_, 2)
POULIE = Vector((0, -.98, .74))
PIED = Vector((.13, -.60, .40))


def materiel(K):
    e = dict(K=K, p=Poulie(K, POULIE, -1, 1.92)); h = HANCHE_; K.coussin('Assise', (0, h.y - .10, h.z - .128), (.32, .62, .075)); K.boite('Poutre', (0, -.34, .26), (.10, 1.34, .07)); K.boite('Pied', (0, .26, .13), (.46, .08, .26)); K.boite('Pied_assise', (0, h.y - .10, .32), (.10, .30, .09))
    for s in (-1, 1): K.boite('Repose_pied', (s * .15, PIED.y - .118, PIED.z + .055), (.16, .03, .30), K.FONTE(), rot=(math.radians(-14), 0, 0))
    K.tube('Barre_pieds', (-.2, PIED.y - .14, .30), (.2, PIED.y - .14, .30), .02, K.CADRE()); e['g'] = [K.tube('Poignee', (0, 0, 0), (0, 0, 1), .0165, K.MOUSSE()) for _ in range(2)]; e['v'] = [K.tube('Etrier', (0, 0, 0), (0, 0, 1), .009, K.ACIER()) for _ in range(4)]; sol(K); return e


def centre(p, entre): return entre(p, (0, (0, -.335, .985)), (1, (0, .065, .705)))


def poser(m, e, p, entre):
    m.corps(CORPS); omoplates(m, 0, entre(p, (0, -13), (1, 16))); g = centre(p, entre); K = e['K']; T = K._entre; m.maj()
    for c, s in COTES:
        m.pied(c, Vector((PIED.x * s, PIED.y, PIED.z)), rot((0, 0, 1), 3 * s) @ rot((1, 0, 0), -76), Vector((.30 * s, -.3, 3))); S = m.tete('upperarm_' + c)
        d = tourne((.10 * s, -.80, -.60), (.22 * s, .62, -.76), p); m.poignee(c, g + Vector((.052 * s, 0, 0)), entre(p, (0, (.0, -.80, -.55)), (1, (-.30 * s, -.95, -.12))), (-s, 0, 0), S + d * .7); m.fermer(c)
    v = (POULIE - g).normalized(); a = g + v * .17
    for k, s in enumerate((-1, 1)): x = Vector((s * .052, 0, 0)); b, h = g + x + Vector((0, .0, -.062)), g + x + Vector((0, 0, .062)); T(e['g'][k], b, h); T(e['v'][2 * k], b, a); T(e['v'][2 * k + 1], h, a)
    q = centre(0, entre); return dict(cables=dict(main=e['p'].c), leve_mm=e['p'].tendre(a, q + (POULIE - q).normalized() * .17), poignee_z_mm=g.z * 1000)


def ajuster(m, e, p): r = angles_bras(m); r['nombril_z_mm'] = (CORPS @ Vector((0, 0, 1.13))).z * 1000; return r
