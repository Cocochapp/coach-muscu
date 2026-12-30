"""Tractions assistées : le support sous les genoux suit le corps."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Tractions assistées'
MUSCLES = dict(principaux=['dorsaux'], secondaires=['biceps', 'trapezes'])
VUES = {
    'dos': dict(azimut=180, hauteur=4, vise=(0, 0, 1.36), cadre=2.95),
    'trois-quarts': dict(azimut=140, hauteur=6, vise=(0, -.06, 1.36), cadre=2.95),
}  # fin des vues
CONTACTS = ('Poignee', 'Support')
BARRE, ECART = 2.44, .40
BAS, HAUT = 1.845, 2.265  # hauteur des épaules


def materiel(K):
    e = dict(K=K); K.boite('Base', (0, -.36, .03), (.95, .12, .06)); [K.boite('Patin', (s * .46, -.06, .03), (.08, .95, .06)) for s in (-1, 1)]; [K.boite('Montant', (s * .46, -.46, 1.30), (.07, .09, 2.56)) for s in (-1, 1)]; K.boite('Chapeau', (0, -.46, 2.56), (1.0, .10, .08))
    for s in (-1, 1): K.tube('Bras', (s * .46, -.46, 2.52), (s * .46, -.02, BARRE + .02), .022, K.CADRE()); K.tube('Barre', (s * .46, -.02, BARRE + .02), (s * .30, .01, BARRE + .008), .0155, K.ACIER()); K.tube('Poignee', (s * .335, 0, BARRE), (s * .465, 0, BARRE), .0165, K.MOUSSE())
    g = groupe('Plateau'); e['pl'] = g; K.coussin('Support', (0, .10, -.038), (.44, .42, .075), g); K.boite('Cadre_support', (0, .06, -.095), (.30, .50, .04), K.CADRE(), g); e['bras'] = [K.tube('Bras_support', (0, 0, 0), (0, 0, 1), .024, K.CADRE()) for _ in range(2)]
    e['pile'] = K.Pile(0, -.60, .09, 2.3, 5, 14, .30, .12); e['c'] = K.Cable('Cable_pile'); sol(K); return e


def poser(m, e, p, entre):
    z = BAS + (HAUT - BAS) * p; b = entre(p, (0, 4), (1, 14)); m.corps(assis((0, 0, 1.4), b)); omoplates(m, entre(p, (0, 24), (.25, 10), (1, -4)), entre(p, (0, 0), (.4, 2), (1, 9))); dos_rond(m, 0, 0, 0, entre(p, (0, 2), (1, -4)), entre(p, (0, -2), (1, -4)))
    m.maj(); M = (m.tete('upperarm_l') + m.tete('upperarm_r')) / 2; m.corps(Matrix.Translation(Vector((0, entre(p, (0, .05), (1, .115)), z)) - M) @ m.rig.matrix_world); K = e['K']; gz = 0
    for c, s in COTES:
        m.poignee(c, Vector((s * ECART, 0, BARRE)), (entre(p, (0, .15), (1, -.05)) * s, entre(p, (0, -.06), (1, -.12)), 1), (0, -1, 0), Vector((s * .85, entre(p, (0, .3), (1, .22)), z - .6))); m.fermer(c)
        G, C = jambe(m, c, (.04 * s, -.16, -1), (.02 * s, .99, -.04), 58, (0, 0, -1)); gz += G.z / 2; gy = G.y
    P = Vector((0, gy + .02, gz - .062)); e['pl'].matrix_world = Matrix.Translation(P)
    for k, s in enumerate((-1, 1)): K._entre(e['bras'][k], P + Vector((s * .13, -.12, -.095)), P + Vector((s * .13, -.12, -.095)) + Vector((0, -.34 - gy - .02 + .0, -.10)))
    e['pile'].lev(.42 * (1 - p)); e['c'].tendre(e['pile'].sommet, (0, -.60, 2.5)); return dict(epaules_z_mm=z * 1000, support_z_mm=P.z * 1000)


def ajuster(m, e, p): r = angles_bras(m); r['menton_barre_mm'] = (m.tete('head').z - .05 - BARRE) * 1000; return r
