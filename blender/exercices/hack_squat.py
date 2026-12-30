"""Hack squat. Tout est construit rails verticaux, puis la machine entière est inclinée en arrière."""
import math
from mathutils import Vector, Matrix, Quaternion
NOM = 'Hack squat'
MUSCLES = dict(principaux=['quadriceps'], secondaires=['fessiers'])
VUES = {
    'profil': dict(azimut=90, hauteur=3, vise=(0, 0.2, 0.98), cadre=2.7),
    'trois-quarts': dict(azimut=38, hauteur=10, vise=(0, 0.22, 0.95), cadre=2.8),
}  # fin des vues
CONTACTS = ('Dossier', 'Epauliere', 'Appui_tete', 'Poignee', 'Plateforme')  # touchés exprès par le corps
INCLINAISON = 40       # degrés entre les rails et la verticale
CHEVILLE = (.185, -.30, .0905)  # écart, avancée devant les hanches, hauteur au-dessus de la plateforme
HANCHE = 1.022         # hauteur des hanches du mannequin debout
HAUT, BAS = .986, .527  # hauteur des hanches au-dessus de la plateforme : genoux presque tendus, cuisses parallèles
OUVERTURE = 8          # pointes de pieds vers l'extérieur, en degrés
BASE = Matrix.Translation((0, -.28, .30)) @ Matrix.Rotation(math.radians(-INCLINAISON), 4, 'X')


def materiel(K):
    import bpy
    def groupe(n, mat): o = bpy.data.objects.new(n, None); bpy.context.collection.objects.link(o); o.matrix_world = mat; return o
    m, ch = groupe('Machine', BASE), groupe('Chariot', BASE); W = lambda *v: BASE @ Vector(v)
    K.boite('Plateforme', (0, -.30, -.03), (.78, .56, .05), K.FONTE(), m)
    for k in range(5): K.boite('Strie', (0, -.50 + k * .1, -.0045), (.7, .012, .004), K.CADRE(), m, rond=.001)
    for x in (-.31, .31):
        K.tube('Rail', (x, .27, -.10), (x, .27, 1.95), .021, K.ACIER(), m)
        a = W(x, .27, 1.93); K.boite('Montant', (a.x, a.y, a.z / 2), (.06, .08, a.z), K.CADRE())
        b = W(x, .27, -.08); K.boite('Pied_avant', (b.x, b.y, max(.05, b.z / 2)), (.06, .08, max(.1, b.z)), K.CADRE())
        K.boite('Longeron', (x, (a.y - .62) / 2, .03), (.07, a.y + .72, .06), K.CADRE())
    c = W(0, -.30, -.06); K.boite('Socle', (0, c.y, c.z / 2), (.5, .10, max(.05, c.z)), K.CADRE())
    a = W(0, .27, 1.93); K.boite('Traverse', a, (.68, .07, .07), K.CADRE())
    # chariot
    K.coussin('Dossier', (0, .131, 1.27), (.40, .085, .74), ch); K.coussin('Appui_tete', (0, .066, 1.77), (.24, .075, .20), ch)
    K.boite('Chassis', (0, .222, 1.34), (.50, .10, .95), K.CADRE(), ch)
    for x in (-1, 1):
        for z in (.98, 1.66): K.tube('Coulisse', (x * .31, .27, z - .07), (x * .31, .27, z + .07), .036, K.CADRE(), ch); K.tube('Bras_chassis', (x * .2, .27, z), (x * .31, .27, z), .018, K.CADRE(), ch)
        K.coussin('Epauliere', (x * .150, .0, 1.622), (.105, .25, .085), ch); K.tube('Tige_epauliere', (x * .150, .08, 1.63), (x * .150, .24, 1.63), .016, K.CADRE(), ch)
        K.tube('Support_poignee', (x * .345, .25, 1.46), (x * .345, -.10, 1.46), .013, K.ACIER(), ch); K.tube('Bras_poignee', (x * .2, .25, 1.46), (x * .345, .25, 1.46), .013, K.ACIER(), ch); K.tube('Poignee', (x * .345, -.285, 1.46), (x * .345, -.09, 1.46), .016, K.MOUSSE(), ch)
        K.tube('Axe_disques', (x * .30, .47, 1.12), (x * .56, .47, 1.12), .02, K.ACIER(), ch)
        K.tube('Bras_disques', (x * .28, .27, 1.12), (x * .28, .47, 1.12), .024, K.CADRE(), ch)
        for k in range(2): K.disque('Disque', (x * (.40 + k * .05), .47, 1.12), (1, 0, 0), .165, .04, K.FONTE(), ch); K.disque('Moyeu', (x * (.40 + k * .05), .47, 1.12), (1, 0, 0), .05, .046, K.ACIER(), ch)
    K.boite('Sol', (0, .55, -.02), (1.35, 2.5, .04), K.SOL())
    return dict(chariot=ch)


def poser(m, e, p, entre):
    z = HAUT + (BAS - HAUT) * (1 - p)  # p = 0 : en bas, p = 1 : debout. L'effort est la remontée.
    corps = BASE @ Matrix.Translation((0, 0, z - HANCHE)); m.corps(corps); e['chariot'].matrix_world = corps
    R = BASE.to_quaternion(); W = lambda v: BASE @ Vector(v)
    for c, s in (('l', 1), ('r', -1)):
        x, y, h = CHEVILLE; m.pied(c, W((x * s, y, h)), R @ Quaternion((0, 0, 1), math.radians(OUVERTURE * s)), W((x * s * 2.9, -2.2, .75)))
        g = corps @ Vector((.345 * s, -.205, 1.46)); q = corps.to_quaternion()
        m.poignee(c, g, q @ Vector((-.25 * s, -.35, 1)), q @ Vector((-s, 0, -.1)), corps @ Vector((1.0 * s, -.2, .6)))
        m.fermer(c)
    return {}


def ajuster(m, e, p):
    T = m.tete; axe = (BASE.to_3x3() @ Vector((0, 0, 1))).normalized(); inv = BASE.inverted(); r = {}
    for c in 'lr':
        d = T('calf_' + c) - T('thigh_' + c); r['cuisse_plateforme_deg_' + c] = 90 - math.degrees(d.angle(-axe)); a, b, f = (inv @ T(n + c) for n in ('thigh_', 'calf_', 'foot_')); r['genou_hors_axe_mm_' + c] = float((b.x - (f.x + (b.y - f.y) * (-math.tan(math.radians(OUVERTURE)) * (1 if c == 'l' else -1)))) * 1000)
    return r
