"""Rowing à la machine, poitrine contre le support."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Rowing appui poitrine'
MUSCLES = dict(principaux=['trapezes'], secondaires=['dorsaux', 'arriere', 'biceps'])
VUES = {
    'dos': dict(azimut=148, hauteur=12, vise=(0, -0.14, 0.9), cadre=2.3),
    'profil': dict(azimut=90, hauteur=5, vise=(0, -0.34, 0.88), cadre=2.3),
}  # fin des vues
CONTACTS = ('Assise', 'Poignee', 'Appui')
HANCHE_ = Vector((0, .14, .60)); PENCHE = 8
CORPS = assis(HANCHE_, -PENCHE)


def geste(m, c, s):
    R = CORPS.to_quaternion(); S0, S1 = (CORPS @ (m.b['upperarm_' + c].head_local + Vector(v)) for v in ((0, -.035, 0), (0, .035, 0)))
    d0, d1 = Vector((.10 * s, -.96, -.26)), Vector((.36 * s, .60, -.72)); a0, a1 = Vector((-.02 * s, -.98, -.12)), Vector((-.26 * s, -.96, .06)); pa = Vector((-s, 0, 0))
    g0, g1 = calcul_bras(m, c, d0, a0, pa, S0)[3], calcul_bras(m, c, d1, a1, pa, S1)[3]; g1.x = g0.x; return d0, d1, a0, a1, Arc(g0, g1, (0, 0, -1), .86)


def materiel(K):
    M = CORPS; z = 1.36; y = min(surface(x, zz) for x in (.03, .10) for zz in (1.28, 1.36, 1.42)); g = groupe('Support', M); K.coussin('Appui', (0, y - .036, z), (.26, .08, .34), g)
    a = M @ Vector((0, y - .08, z)); K.tube('Tige_appui', a, (0, a.y - .12, .80), .024, K.CADRE()); K.boite('Montant', (0, a.y - .12, .42), (.09, .09, .80))
    h = HANCHE_; K.coussin('Assise', (0, h.y - .03, h.z - .130), (.32, .34, .08)); K.boite('Pied_assise', (0, h.y - .03, (h.z - .17) / 2), (.10, .12, h.z - .17)); K.boite('Base', (0, -.30, .03), (.12, 1.25, .06)); K.boite('Patin', (0, .30, .03), (.50, .08, .06)); K.boite('Patin', (0, -.90, .03), (.66, .10, .06)); K.tube('Repose_pieds', (-.30, -.42, .150), (.30, -.42, .150), .018, K.ACIER())
    e = dict(K=K, pile=K.Pile(0, -.93, .09, 1.5, 5, 14, .30, .12), c=K.Cable('Cable_pile')); [K.boite('Cage', (i * .20, -.93, .77), (.045, .10, 1.5)) for i in (-1, 1)]; K.boite('Cage_haut', (0, -.93, 1.53), (.46, .12, .06))
    e['lev'] = {c: (K.tube('Levier', (0, 0, 0), (0, 0, 1), .02, K.CADRE()), K.tube('Poignee', (0, 0, 0), (0, 0, 1), .0165, K.MOUSSE()), K.tube('Retour', (0, 0, 0), (0, 0, 1), .015, K.ACIER())) for c, _ in COTES}; sol(K); return e


def poser(m, e, p, entre):
    m.corps(CORPS); K = e['K']; T = K._entre; omoplates(m, 0, entre(p, (0, -14), (1, 17))); dos_rond(m, 0, 0, 0, -4, -3)
    if 'g' not in e: e['g'] = {c: geste(m, c, s) for c, s in COTES}
    for c, s in COTES:
        d0, d1, a0, a1, arc = e['g'][c]; g = arc(p); m.maj(); S = m.tete('upperarm_' + c); m.poignee(c, g, tourne(a0, a1, p), (-s, 0, 0), S + tourne(d0, d1, p) * .7); m.fermer(c); au_sol(m, c, s, .15, -.36, 6, (.22 * s, -3, 1.0), .245)
        lv, pg, re = e['lev'][c]; z = Vector((0, 0, 1)); b = g - z * .075; ext = b + Vector((s * .075, 0, 0)); pv = Vector((ext.x, arc.pivot.y, arc.pivot.z)); T(pg, b, g + z * .065); T(re, b, ext); T(lv, ext, pv)
        if 'axe' not in e: e['axe'] = 1; x = abs(pv.x) + .04; K.tube('Axe_leviers', (-x, pv.y, pv.z), (x, pv.y, pv.z), .024, K.ACIER()); K.boite('Palier', (0, pv.y, pv.z / 2), (.12, .10, max(.08, pv.z)), K.CADRE())
    h = p * .28; e['pile'].lev(h); e['c'].tendre(e['pile'].sommet, (0, -.93, 1.5)); return dict(leve_mm=h * 1000)


def ajuster(m, e, p): r = angles_bras(m); r['omoplates_mm'] = (m.tete('upperarm_l') - m.tete('upperarm_r')).length * 1000; return r
