"""Tirage vertical, prise neutre à largeur d'épaules."""
import math
from mathutils import Vector, Matrix, Quaternion
NOM = 'Tirage vertical prise neutre'
MUSCLES = dict(principaux=['dorsaux'], secondaires=['biceps', 'trapezes'])
VUES = {
    'dos': dict(azimut=180, hauteur=6, vise=(0, -.1, 1.14), cadre=2.45),
    'trois-quarts': dict(azimut=52, hauteur=6, vise=(0, -.32, 1.14), cadre=2.45),
}  # fin des vues
CONTACTS = ('Siege', 'Poignee', 'Boudin')
BUSTE = 17             # inclinaison du buste vers l'arrière, fixe
HANCHE = Vector((0, .06, .605))
ECART = .235           # demi-largeur entre les poignées
DEPART, ARRIVEE = 1.705, 1.02  # hauteur de la poignée : bras tendus, puis haut de la poitrine
POULIE = Vector((0, -.110, 2.17))
PILE_Y = -1.02
CORPS = Matrix.Translation(HANCHE) @ Matrix.Rotation(math.radians(-BUSTE), 4, 'X') @ Matrix.Translation((0, -.004, -1.022))


def materiel(K):
    K.coussin('Siege', (0, .05, .477), (.36, .36, .075)); K.boite('Pied_siege', (0, .05, .22), (.09, .09, .43))
    K.boite('Base', (0, -.42, .035), (.10, 1.45, .07)); K.boite('Base_avant', (0, PILE_Y, .035), (.62, .16, .07)); K.boite('Base_arriere', (0, .27, .035), (.50, .09, .07))
    K.boite('Montant', (0, PILE_Y + .17, 1.13), (.09, .07, 2.2)); K.boite('Potence', (0, (PILE_Y - .02) / 2 - .03, 2.265), (.08, abs(PILE_Y) + .06, .07))
    K.tube('Support_boudin', (0, -.33, .50), (0, -.33, .705), .02, K.CADRE()); K.boite('Bras_boudin', (0, -.60, .52), (.06, .56, .05))
    for s in (-1, 1): K.rouleau('Boudin', (s * .035, -.33, .705), (s * .27, -.33, .705), .055)
    K.tube('Axe_boudin', (-.29, -.33, .705), (.29, -.33, .705), .013)
    K.poulie('Poulie_avant', POULIE + Vector((0, -.05, 0)), (1, 0, 0)); K.poulie('Poulie_arriere', (0, PILE_Y + .05, 2.17), (1, 0, 0))
    e = dict(pile=K.Pile(0, PILE_Y, .12, 2.1, 5, 14))
    e['c1'], e['c2'], e['c3'] = K.Cable('Cable_barre'), K.Cable('Cable_haut'), K.Cable('Cable_pile')
    e['c2'].tendre((0, POULIE.y - .05, 2.22), (0, PILE_Y + .05, 2.22))
    e['barre'] = [K.tube('Barre', (0, 0, 0), (0, 0, 1), .014) for _ in range(5)]; e['grip'] = [K.tube('Poignee', (0, 0, 0), (0, 0, 1), .0165, K.MOUSSE()) for _ in range(2)]; e['K'] = K
    K.boite('Sol', (0, -.40, -.02), (1.35, 1.9, .04), K.SOL())
    return e


def centre(p, entre):
    """Milieu de la poignée : d'abord les épaules s'abaissent, puis les coudes descendent."""
    return entre(p, (0, (0, -.110, DEPART)), (.16, (0, -.112, DEPART - .037)), (1, (0, -.072, ARRIVEE)))


def poser(m, e, p, entre):
    m.corps(CORPS); g = centre(p, entre)
    haus = entre(p, (0, 24), (.2, 12), (.6, 2), (1, -3)); recul = entre(p, (0, 0), (.3, 0), (1, 9))
    for c, s in (('l', 1), ('r', -1)):
        m.tourner('clavicle_' + c, (0, 1, 0), -haus * s)
        q = Quaternion((0, 1, 0), math.radians(-haus * s)) ; r = Quaternion((0, 0, 1), math.radians(recul * s)); ax, an = (r @ q).to_axis_angle(); m.tourner('clavicle_' + c, ax, math.degrees(an))
        m.pied(c, Vector((.165 * s, -.42, .092)), Quaternion((0, 0, 1), math.radians(6 * s)), Vector((.20 * s, -3, 1.2)))
        doigts = entre(p, (0, (.02 * s, -.10, 1)), (.5, (.04 * s, -.22, 1)), (1, (.10 * s, -.30, 1)))
        m.poignee(c, g + Vector((ECART * s, 0, 0)), doigts, (-s, 0, 0), entre(p, (0, (.62 * s, -1.3, .9)), (.5, (.62 * s, -.7, .3)), (1, (.46 * s, .25, .1))))
        m.fermer(c)
    K = e['K']; haut = g + Vector((0, 0, .125)); T = K._entre
    for k, s in enumerate((-1, 1)):
        a, b = g + Vector((s * ECART, -.088, 0)), g + Vector((s * ECART, .088, 0)); T(e['grip'][k], a, b); T(e['barre'][1 + 2 * k], a, haut + Vector((s * ECART, 0, 0))); T(e['barre'][2 + 2 * k], b, haut + Vector((s * ECART, 0, 0)))
    T(e['barre'][0], haut - Vector((ECART + .02, 0, 0)), haut + Vector((ECART + .02, 0, 0)))
    e['c1'].tendre(haut, POULIE); L0 = (POULIE - (centre(0, entre) + Vector((0, 0, .125)))).length; leve = (POULIE - haut).length - L0
    e['pile'].lev(leve); e['c3'].tendre(e['pile'].sommet, (0, PILE_Y, 2.17))
    return dict(cables=dict(barre=e['c1']), leve_mm=leve * 1000, course_barre_mm=(centre(0, entre) - g).z * 1000)


def ajuster(m, e, p):
    T = m.tete; h = T('head'); return dict(buste_deg=math.degrees((T('neck_01') - T('spine_01')).angle(Vector((0, 0, 1)))), coude_z_l=T('lowerarm_l').z * 1000, epaule_z_l=T('upperarm_l').z * 1000)
