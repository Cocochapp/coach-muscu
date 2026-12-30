"""Curl incliné aux haltères : les bras pendent derrière le buste, coudes fixes."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Curl incliné haltères'
MUSCLES = dict(principaux=['biceps'], secondaires=['avantbras'])
VUES = {
    'profil': dict(azimut=90, hauteur=4, vise=(0, -0.02, 0.78), cadre=2.15),
    'trois-quarts': dict(azimut=40, hauteur=8, vise=(0, 0, 0.78), cadre=2.15),
}  # fin des vues
CONTACTS = ('Dossier', 'Assise', 'Poignee')
HANCHE_, RECUL = Vector((0, -.04, .60)), 34
CORPS = assis(HANCHE_, RECUL)
BAS, HAUT = 8, 128


def materiel(K): banc(K, HANCHE_, RECUL, (.99, 1.80), .26, .36); sol(K); return dict(K=K, h={c: haltere(K, .056, .068) for c, _ in COTES})


def poser(m, e, p, entre):
    m.corps(CORPS); omoplates(m, -2, 7); f = BAS + (HAUT - BAS) * p
    for c, s in COTES:
        au_sol(m, c, s, .20, HANCHE_.y - .50, 10); d = Vector((.13 * s, .05, -1)); v = Vector((.06 * s, -1, 0)); g, a, _ = bras(m, c, d, flechi(d, v, f), paume_flexion(d, v, f), -v); oriente(e['h'][c], g, a)
    return {}


def ajuster(m, e, p): r = angles_bras(m); r['coude_y_mm'] = m.tete('lowerarm_l').y * 1000; return r
