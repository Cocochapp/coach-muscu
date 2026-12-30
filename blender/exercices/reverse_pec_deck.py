"""Reverse pec deck : poitrine contre le support, arrêt dans l’alignement des épaules."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Reverse pec deck'
MUSCLES = dict(principaux=['arriere'], secondaires=['trapezes'])
VUES = {
    'dos': dict(azimut=180, hauteur=14, vise=(0, 0, 1.0), cadre=2.65),
    'trois-quarts': dict(azimut=142, hauteur=16, vise=(0, -0.12, 0.98), cadre=2.55),
}  # fin des vues
CONTACTS = ('Assise', 'Poignee', 'Appui')
HANCHE_ = Vector((0, .12, .60)); PENCHE = 3
CORPS = assis(HANCHE_, -PENCHE)
DEVANT, OUVERT, COUDE = 8, 88, 14


def materiel(K):
    y = min(surface(x, zz) for x in (.03, .10) for zz in (1.28, 1.36, 1.42)); g = groupe('Support', CORPS); K.coussin('Appui', (0, y - .036, 1.33), (.24, .08, .46), g); a = CORPS @ Vector((0, y - .08, 1.33)); h = HANCHE_
    K.boite('Montant', (0, a.y - .07, 1.02), (.10, .10, 2.02)); K.boite('Lien', (0, a.y - .02, a.z), (.10, .08, .20)); K.coussin('Assise', (0, h.y - .02, h.z - .130), (.32, .36, .08)); K.boite('Pied_assise', (0, h.y - .02, (h.z - .17) / 2), (.10, .12, h.z - .17)); K.boite('Base', (0, -.30, .03), (.12, 1.28, .06)); K.boite('Patin', (0, .32, .03), (.50, .08, .06)); K.boite('Patin', (0, -.88, .03), (.70, .10, .06))
    e = dict(K=K, pile=K.Pile(0, -.86, .09, 1.5, 4, 14, .30, .12), c=K.Cable('Cable_pile'), lev={}); [K.boite('Cage', (i * .20, -.86, .77), (.045, .10, 1.5)) for i in (-1, 1)]; K.boite('Cage_haut', (0, -.86, 1.53), (.46, .12, .06))
    K.boite('Potence', (0, a.y + .04, 2.03), (.56, .12, .06)); K.boite('Potence_bras', (0, a.y - .02, 2.03), (.10, .24, .06))
    for c, _ in COTES: e['lev'][c] = [K.tube(n, (0, 0, 0), (0, 0, 1), r, mt()) for n, r, mt in (('Axe', .026, K.ACIER), ('Bras_levier', .02, K.CADRE), ('Descente', .017, K.CADRE), ('Poignee', .0165, K.MOUSSE), ('Coude_levier', .014, K.ACIER))]
    sol(K); return e


def poser(m, e, p, entre):
    m.corps(CORPS); omoplates(m, 0, entre(p, (0, -8), (1, 14))); K = e['K']; T = K._entre; f = math.radians(DEVANT + (OUVERT - DEVANT) * p)
    for c, s in COTES:
        d = Vector((math.sin(f) * s, -math.cos(f), -.04)); v = Vector((-math.cos(f) * s, -math.sin(f), 0)); av = flechi(d, v, COUDE); g, a, E = bras(m, c, d, av, v, -v); S = m.tete('upperarm_' + c); z = Vector((0, 0, 1)); au_sol(m, c, s, .24, -.26, 14, (.6 * s, -3, 1.0))
        P = Vector((S.x, S.y, 2.0)); u = Vector((g.x - P.x, g.y - P.y, 0)); u.normalize(); X = Vector((g.x, g.y, 0)) + u * .10; ax, bl, de, pg, co = e['lev'][c]
        T(ax, P - z * .05, P + z * .03); T(bl, P - z * .03, Vector((X.x, X.y, 1.97))); T(de, Vector((X.x, X.y, 1.97)), Vector((X.x, X.y, g.z + .075))); T(co, Vector((X.x, X.y, g.z + .075)), g + z * .075); T(pg, g + z * .075, g - z * .06)
    h = p * .26; e['pile'].lev(h); e['c'].tendre(e['pile'].sommet, (0, -.86, 1.5)); return dict(leve_mm=h * 1000)


def ajuster(m, e, p): r = angles_bras(m); r['main_derriere_epaule_mm'] = (m.tete('hand_l').y - m.tete('upperarm_l').y) * 1000; return r
