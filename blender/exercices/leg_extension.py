"""Leg extension : dos collé, le genou tourne sur l’axe de la machine."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Leg extension'
MUSCLES = dict(principaux=['quadriceps'], secondaires=[])
VUES = {
    'profil': dict(azimut=90, hauteur=4, vise=(0, 0.03, 0.84), cadre=2.5),
    'trois-quarts': dict(azimut=38, hauteur=18, vise=(0, 0.04, 0.76), cadre=2.35),
}  # fin des vues
CONTACTS = ('Dossier', 'Assise', 'Poignee', 'Boudin')
HANCHE_, RECUL = Vector((0, .20, .70)), 14
CORPS = assis(HANCHE_, RECUL)
PLIE, TENDU = 98, 6
CUISSE = 4


def materiel(K):
    s = Siege(K, HANCHE_, RECUL, (1.00, 1.62), .44, .66, True, .38); e = dict(K=K, siege=s); sol(K); a = math.radians(CUISSE); H = CORPS @ Vector((.115, .004, 1.022)); G = H + Vector((0, -math.cos(a), math.sin(a))) * .480; e['G'] = G
    e['bras'] = groupe('Bras_machine', Matrix.Translation(Vector((0, G.y, G.z))))
    for x in (-1,): K.disque('Axe', (x * .285, 0, 0), (1, 0, 0), .055, .03, K.ACIER(), e['bras']); K.tube('Arbre', (-.285, 0, 0), (-.40, 0, 0), .022, K.ACIER(), e['bras']); K.tube('Bras', (x * .285, 0, 0), (x * .285, -.05, -.385), .018, K.CADRE(), e['bras']); K.boite('Flanc', (x * .40, G.y + .22, G.z - .05), (.04, .56, .08)); K.boite('Flanc_pied', (x * .40, G.y + .38, (G.z - .08) / 2), (.05, .07, G.z - .08))
    K.rouleau('Boudin', (-.27, -.078, -.385), (.27, -.078, -.385), .045, e['bras']); K.tube('Tige_boudin', (-.285, -.078, -.385), (.285, -.078, -.385), .014, K.ACIER(), e['bras'])
    [K.tube('Poignee', (x * .31, HANCHE_.y - .16, .64), (x * .31, HANCHE_.y - .02, .64), .0165, K.MOUSSE()) for x in (-1, 1)]; [K.tube('Support_poignee', (x * .15, HANCHE_.y - .16, .53), (x * .31, HANCHE_.y - .16, .64), .012, K.ACIER()) for x in (-1, 1)]; return e


def poser(m, e, p, entre):
    m.corps(CORPS); omoplates(m, -2, 0); a = math.radians(CUISSE); t = math.radians(PLIE + (TENDU - PLIE) * p - CUISSE)
    for c, s in COTES:
        jambe(m, c, (.0, -math.cos(a), math.sin(a)), (.05 * s, -math.cos(t), -math.sin(t)), -4); m.poignee(c, Vector((.31 * s, HANCHE_.y - .09, .64)), (0, -.25, -1), (-s, 0, 0), Vector((.8 * s, 1.0, 1.0))); m.fermer(c)
    e['bras'].matrix_world = Matrix.Translation(Vector((0, e['G'].y, e['G'].z))) @ Matrix.Rotation(-(math.pi / 2 - t), 4, 'X'); h = p * .26; e['siege'].lever(h); return dict(leve_mm=h * 1000)


def ajuster(m, e, p): return {'genou_axe_mm_' + c: (Vector((0, *m.tete('calf_' + c)[1:])) - Vector((0, e['G'].y, e['G'].z))).length * 1000 for c in 'lr'}
