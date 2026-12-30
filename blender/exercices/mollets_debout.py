"""Mollets debout à la machine : talons sous la plateforme en bas, pause en haut."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Mollets debout'
MUSCLES = dict(principaux=['mollets'], secondaires=[])
VUES = {
    'dos': dict(azimut=148, hauteur=6, vise=(0, 0, 1.12), cadre=2.55),
    'profil': dict(azimut=90, hauteur=2, vise=(0, 0, 1.12), cadre=2.55),
}  # fin des vues
CONTACTS = ('Epauliere', 'Poignee', 'Plateforme')
MARCHE = .20
BAS, HAUT = -20, 38  # talon sous la plateforme, puis pointe de pied


def materiel(K):
    K.boite('Plateforme', (0, -.225, MARCHE / 2), (.62, .20, MARCHE), K.FONTE()); K.boite('Socle', (0, -.42, .04), (.70, .34, .08)); K.boite('Patin', (0, .42, .03), (.66, .08, .06)); [K.boite('Longeron', (x * .33, .0, .03), (.05, .90, .06)) for x in (-1, 1)]
    ch = groupe('Chariot'); e = dict(K=K, ch=ch, pile=K.Pile(0, -.62, .10, 1.7, 6, 14, .30, .12), c=K.Cable('Cable_pile')); [K.boite('Cage', (i * .20, -.62, 1.08), (.05, .10, 2.10)) for i in (-1, 1)]; K.boite('Chapeau', (0, -.62, 2.14), (.48, .14, .07))
    for s in (-1, 1):
        K.coussin('Epauliere', (s * .150, -.02, 1.624), (.11, .24, .085), ch); K.tube('Tige_epauliere', (s * .150, -.12, 1.655), (s * .150, -.58, 1.72), .02, K.CADRE(), ch); K.tube('Poignee', (s * .150, -.275, 1.52), (s * .150, -.275, 1.64), .0165, K.MOUSSE(), ch)
    K.tube('Traverse', (-.20, -.58, 1.72), (.20, -.58, 1.72), .026, K.CADRE(), ch); sol(K); return e


def poser(m, e, p, entre):
    a = BAS + (HAUT - BAS) * p; q = rot((1, 0, 0), a); dec = []; y0 = -.175
    for c, s in COTES:
        o = rot((0, 0, 1), 4 * s); b = m.b['ball_' + c].head_local; f = m.b['foot_' + c].head_local; B = Vector((.15 * s, y0, MARCHE + .022)); C = B + o @ (q @ (f - b)); dec.append(C)
        m.pied(c, C, o @ q, Vector((.2 * s, -4, .8))); m.tourner('ball_' + c, (1, 0, 0), -a)
    C = (dec[0] + dec[1]) / 2; y = C.y * .55 + .02; H = Vector((0, y, 0)); H.z = C.z + math.sqrt(.941 ** 2 - (H.y - C.y) ** 2 - .03 ** 2); m.corps(assis(H, 0)); D = H - Vector((0, .004, 1.022)); e['ch'].matrix_world = Matrix.Translation(D)
    for c, s in COTES: m.poignee(c, Vector((.150 * s, -.275, 1.58)) + D, (-.35 * s, -.55, .75), (-s * .8, -.5, 0), Vector((.75 * s, -.2, .9)) + D); m.fermer(c)
    if 'z0' not in e: e['z0'] = 0; e['z0'] = (poser(m, e, 0, entre), e['zz'])[1]; return poser(m, e, p, entre)
    e['zz'] = D.z; h = max(0, D.z - e['z0']); e['pile'].lev(h); e['c'].tendre(e['pile'].sommet, (0, -.62, 2.1)); return dict(leve_mm=h * 1000, pied_deg=a, talon_mm=(C.z - .069 - MARCHE - .022) * 1000)


def ajuster(m, e, p): return {}
