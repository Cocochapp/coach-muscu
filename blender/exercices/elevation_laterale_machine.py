"""Élévation latérale à la machine : ce sont les coudes qui poussent les appuis."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Élévation latérale machine'
MUSCLES = dict(principaux=['cote'], secondaires=['trapeze_sup'], discret=['trapeze_sup'])
VUES = {
    'face': dict(azimut=0, hauteur=6, vise=(0, 0, .96), cadre=2.2),
    'trois-quarts': dict(azimut=36, hauteur=10, vise=(0, .06, .94), cadre=2.25),
}  # fin des vues
CONTACTS = ('Dossier', 'Assise', 'Poignee', 'Appui')
HANCHE_, RECUL = Vector((0, .10, .62)), 5
CORPS = assis(HANCHE_, RECUL)
BAS, HAUT = 14, 86  # angle du bras avec la verticale


def materiel(K):
    e = dict(K=K, siege=Siege(K, HANCHE_, RECUL, (1.02, 1.56), .40, .66), lev={}); sol(K)
    for c, s in COTES:
        S = CORPS @ Vector((.219 * s, -.022, 1.515)); e['S' + c] = S; g = groupe('Levier_' + c, Matrix.Translation(S)); e['lev'][c] = g  # au repos : bras vertical
        K.coussin('Appui', (.088 * s, -.02, -.225), (.055, .15, .15), g); K.boite('Plaque_appui', (.122 * s, .02, -.225), (.018, .20, .10), K.CADRE(), g); K.tube('Bras_levier', (.122 * s, .11, -.225), (.03 * s, .235, .0), .018, K.CADRE(), g)
        e['p' + c] = (K.tube('Poignee', (0, 0, 0), (0, 0, 1), .0165, K.MOUSSE()), K.tube('Tige_poignee', (0, 0, 0), (0, 0, 1), .012, K.ACIER()))
        K.disque('Axe', (S.x + .03 * s, S.y + .25, S.z), (0, 1, 0), .05, .06, K.ACIER()); K.tube('Support_axe', (S.x + .03 * s, S.y + .30, S.z), (.05 * s, .72, S.z - .14), .022, K.CADRE())
    return e


def poser(m, e, p, entre):
    m.corps(CORPS); omoplates(m, entre(p, (0, 0), (.4, 0), (1, 4)), 2); a = BAS + (HAUT - BAS) * p; m.maj()
    for c, s in COTES:
        S = m.tete('upperarm_' + c); q = rot((0, 1, 0), -a * s); d = q @ Vector((0, 0, -1)); av = q @ Vector((-.06 * s, -1, -.02)); g, ax, _ = bras(m, c, d, av, q @ Vector((-s, 0, 0)))
        e['lev'][c].matrix_world = Matrix.Translation(S) @ q.to_matrix().to_4x4(); au_sol(m, c, s, .20, HANCHE_.y - .46, 8); L = e['lev'][c].matrix_world; ax = ax if ax.dot(d) > 0 else -ax; T = e['K']._entre; T(e['p' + c][0], g - ax * .06, g + ax * .075); T(e['p' + c][1], L @ Vector((.122 * s, -.03, -.25)), g + ax * .07)
    h = p * .26; e['siege'].lever(h); return dict(leve_mm=h * 1000, montee_deg=a)


def ajuster(m, e, p): return angles_bras(m)
