"""Relevé de genoux suspendu à la barre : le bassin s’enroule en haut, sans élan."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Relevé de genoux suspendu'
MUSCLES = dict(principaux=['abdos'], secondaires=['avantbras'], discret=['avantbras'])
VUES = {
    'profil': dict(azimut=72, hauteur=2, vise=(0, 0, 1.28), cadre=2.75),
    'trois-quarts': dict(azimut=28, hauteur=-3, vise=(0, 0, 1.28), cadre=2.75),
}  # fin des vues
CONTACTS = ('Poignee',)
BARRE = Vector((0, 0, 2.42))


def materiel(K):
    K.tube('Barre', (-.66, 0, 2.42), (.66, 0, 2.42), .0155, K.ACIER()); [K.tube('Poignee', (s * .20, 0, 2.42), (s * .36, 0, 2.42), .0165, K.MOUSSE()) for s in (-1, 1)]
    for s in (-1, 1): K.boite('Montant', (s * .66, .22, 1.24), (.07, .07, 2.46)); K.boite('Bras', (s * .66, .10, 2.42), (.06, .28, .06)); K.boite('Pied', (s * .66, .22, .03), (.09, .95, .06))
    K.boite('Traverse', (0, .22, 2.44), (1.32, .06, .06)); sol(K); return dict(K=K)


def poser(m, e, p, entre):
    q = entre(p, (0, 0), (.45, 4), (1, 34)); m.corps(assis((0, 0, 1.3), q)); f = q + entre(p, (0, 2), (1, 20)); dos_rond(m, f * .38, f * .34, f * .28, entre(p, (0, 4), (1, 6)), entre(p, (0, 4), (1, 10))); omoplates(m, 20, 0)
    # les épaules restent sous la barre : on replace tout le corps pour cela
    m.maj(); M = (m.tete('upperarm_l') + m.tete('upperarm_r')) / 2; m.corps(Matrix.Translation(Vector((0, .045, 1.815)) - M) @ m.rig.matrix_world)
    for c, s in COTES:
        m.poignee(c, Vector((s * .28, 0, 2.42)), (.02 * s, 0, 1), (0, -1, 0), Vector((s * 1.2, -.5, 2.0))); m.fermer(c)
        h = math.radians(entre(p, (0, 6), (1, 112))); g = math.radians(entre(p, (0, 14), (.5, 78), (1, 100))); u = Vector((.10 * s, -math.sin(h), -math.cos(h))); jambe(m, c, u, (.02 * s, -math.sin(h - g), -math.cos(h - g)), 18)
    return dict(bassin_enroule_deg=q)


def ajuster(m, e, p):
    M = (m.tete('upperarm_l') + m.tete('upperarm_r')) / 2; return dict(epaules_y_mm=M.y * 1000, epaules_z_mm=M.z * 1000)
