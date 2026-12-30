"""Leg curl assis : cuisses calées, le genou tourne sur l’axe de la machine."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Leg curl assis'
MUSCLES = dict(principaux=['ischios'], secondaires=['mollets'])
VUES = {
    'profil': dict(azimut=90, hauteur=2, vise=(0, 0.04, 0.88), cadre=2.55),
    'trois-quarts': dict(azimut=112, hauteur=-4, vise=(0, 0.06, 0.86), cadre=2.5),
}  # fin des vues
CONTACTS = ('Dossier', 'Assise', 'Poignee', 'Boudin', 'Cale')
HANCHE_, RECUL = Vector((0, .20, .74)), 18
CORPS = assis(HANCHE_, RECUL)
TENDU, PLIE = 10, 104
CUISSE = 6  # cuisse un peu montante


def materiel(K):
    from mathutils import Vector as W
    s = Siege(K, HANCHE_, RECUL, (1.00, 1.62), .24, .66, True, .38); e = dict(K=K, siege=s); sol(K); a = math.radians(CUISSE); H = CORPS @ W((.115, .004, 1.022)); G = H + W((0, -math.cos(a), math.sin(a))) * .480; e['G'] = G
    e['bras'] = groupe('Bras_machine', Matrix.Translation(W((0, G.y, G.z))))
    for x in (-1,): K.disque('Axe', (x * .285, 0, 0), (1, 0, 0), .055, .03, K.ACIER(), e['bras']); K.tube('Arbre', (-.285, 0, 0), (-.40, 0, 0), .022, K.ACIER(), e['bras']); K.tube('Bras', (x * .285, 0, 0), (x * .285, .062, -.40), .018, K.CADRE(), e['bras']); K.boite('Flanc', (x * .40, G.y + .20, G.z - .02), (.04, .50, .09)); K.boite('Flanc_pied', (x * .40, G.y + .38, (G.z - .06) / 2), (.05, .07, G.z - .06))
    K.rouleau('Boudin', (-.27, .098, -.40), (.27, .098, -.40), .045, e['bras']); K.tube('Tige_boudin', (-.285, .098, -.40), (.285, .098, -.40), .014, K.ACIER(), e['bras'])
    K.rouleau('Cale', (-.25, G.y + .12, G.z + .128), (.25, G.y + .12, G.z + .128), .05); K.tube('Tige_cale', (-.40, G.y + .12, G.z + .128), (.25, G.y + .12, G.z + .128), .014, K.ACIER()); [K.boite('Support_cale', (-.40, G.y + .12, G.z + .06), (.035, .04, .16))]
    [K.tube('Poignee', (x * .31, HANCHE_.y - .16, .70), (x * .31, HANCHE_.y - .02, .70), .0165, K.MOUSSE()) for x in (-1, 1)]; [K.tube('Support_poignee', (x * .15, HANCHE_.y - .16, .57), (x * .31, HANCHE_.y - .16, .70), .012, K.ACIER()) for x in (-1, 1)]; return e


def poser(m, e, p, entre):
    m.corps(CORPS); omoplates(m, -2, 0); a = math.radians(CUISSE); f = TENDU + (PLIE - TENDU) * p; t = math.radians(f - CUISSE)  # angle du tibia sous l'horizontale
    for c, s in COTES:
        jambe(m, c, (.0, -math.cos(a), math.sin(a)), (.05 * s, -math.cos(t), -math.sin(t)), -6); m.poignee(c, Vector((.31 * s, HANCHE_.y - .09, .70)), (0, -.25, -1), (-s, 0, 0), Vector((.8 * s, 1.0, 1.0))); m.fermer(c)
    e['bras'].matrix_world = Matrix.Translation(Vector((0, e['G'].y, e['G'].z))) @ Matrix.Rotation(t - math.pi / 2, 4, 'X').inverted() if False else Matrix.Translation(Vector((0, e['G'].y, e['G'].z))) @ Matrix.Rotation(-(math.pi / 2 - t), 4, 'X'); h = p * .26; e['siege'].lever(h); return dict(leve_mm=h * 1000)


def ajuster(m, e, p): return {'genou_axe_mm_' + c: (Vector((0, *m.tete('calf_' + c)[1:])) - Vector((0, e['G'].y, e['G'].z))).length * 1000 for c in 'lr'}
