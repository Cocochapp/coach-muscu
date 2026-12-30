"""Élévation latérale à la poulie basse, bras droit. La poulie est à gauche du mannequin, un peu devant lui."""
import math
from mathutils import Vector, Matrix, Quaternion
NOM = 'Élévation latérale poulie'
MUSCLES = dict(principaux=['cote'], secondaires=['trapeze_sup'], discret=['trapeze_sup'], cote='r')
VUES = {
    'face': dict(azimut=0, hauteur=4, vise=(.10, 0, .99), cadre=2.45),
    'trois-quarts': dict(azimut=-38, hauteur=7, vise=(.05, -.05, .99), cadre=2.45),
}  # fin des vues
CONTACTS = ('Poignee',)
POULIE = Vector((.93, -.36, .16))
COUDE = 16             # flexion du coude, constante
# départ : main devant la cuisse droite ; arrivée : bras à hauteur d'épaule, un peu vers l'avant
MONTEE = (20, 89)       # angle du bras avec la verticale
AVANT = (74, 17)       # avancée du bras devant le plan du corps


def materiel(K):
    x = POULIE.x + .16; y = POULIE.y
    K.boite('Base', (x + .02, y + .05, .03), (.34, .62, .06)); K.boite('Colonne', (x + .10, y, 1.05), (.07, .10, 2.05)); K.boite('Colonne', (x - .06, y + .16, 1.05), (.05, .05, 2.05)); K.boite('Chapeau', (x + .02, y + .07, 2.07), (.26, .30, .06))
    K.poulie('Poulie', POULIE + Vector((.05, 0, 0)), (0, 1, 0)); K.boite('Chape', POULIE + Vector((.13, 0, 0)), (.12, .035, .05), K.CADRE())
    e = dict(pile=K.Pile(x + .02, y + .16, .10, 2.04, 3, 14, .13, .16), K=K, c1=K.Cable('Cable'), c2=K.Cable('Cable_pile'))
    e['grip'] = K.tube('Poignee', (0, 0, 0), (0, 0, 1), .0165, K.MOUSSE()); e['sangle'] = [K.tube('Sangle', (0, 0, 0), (0, 0, 1), .006, K.ACIER()) for _ in range(2)]
    K.boite('Sol', (.18, -.10, -.02), (2.25, 1.35, .04), K.SOL())
    return e


def direction(a, f):
    """Bras droit : a = angle avec la verticale, f = avancée devant le plan du corps."""
    a, f = math.radians(a), math.radians(f); return Vector((-math.sin(a) * math.cos(f), -math.sin(a) * math.sin(f), -math.cos(a)))


def poser(m, e, p, entre):
    m.corps(Matrix.Translation((0, 0, .012)))
    for c, s in (('l', 1), ('r', -1)): m.pied(c, Vector((.15 * s, -.01, .092)), Quaternion((0, 0, 1), math.radians(8 * s)), Vector((.62 * s, -3, .5)))
    m.tourner('clavicle_r', (0, 1, 0), entre(p, (0, 0), (.35, .5), (1, 4)))  # rotation naturelle de l'omoplate, sans hausser l'épaule
    # bras gauche : relâché le long du corps
    E = Vector((.285, -.0, 1.225)); m.poignee('l', Vector((.318, -.105, .925)), (.02, -.24, -1), (-1, .15, 0), Vector((.6, 1.2, 1.1))); m.fermer('l', .32)
    # bras droit : l'angle du coude est imposé, la main suit
    m.maj(); S = m.tete('upperarm_r'); a, f = MONTEE[0] + (MONTEE[1] - MONTEE[0]) * p, entre(p, (0, AVANT[0]), (.22, 44), (.5, 25), (1, AVANT[1]))
    d = direction(a, f); haut = (direction(a + 1, f) - direction(a - 1, f)).normalized()
    pli = entre(p, (0, (.30, -1, .1)), (1, (0, -1, -.22))); pli = (pli - d * pli.dot(d)).normalized()  # le coude plie vers l'avant
    plie = (d * math.cos(math.radians(COUDE)) + pli * math.sin(math.radians(COUDE))).normalized()
    B, V = (m.b['lowerarm_r'].head_local - m.b['upperarm_r'].head_local).length, (m.b['hand_r'].head_local - m.b['lowerarm_r'].head_local).length
    coude = S + d * B; poignet = coude + plie * V; paume = entre(p, (0, (.86, .5, 0)), (.45, (.62, .25, -.75)), (1, (.05, .02, -1))); paume = (paume - plie * paume.dot(plie)).normalized(); g = poignet + plie * .085 + paume * .030
    m.poignee('r', g, plie, paume, coude + (coude - (S + poignet) / 2).normalized() * .8); m.fermer('r')
    axe = plie.cross(paume).normalized(); vers = (POULIE - g); vers = (vers - axe * vers.dot(axe)).normalized(); att = g + vers * .105; K = e['K']
    K._entre(e['grip'], g - axe * .074, g + axe * .074)
    for k, s in enumerate((-1, 1)): K._entre(e['sangle'][k], g + axe * .072 * s, att)
    e['c1'].tendre(POULIE, att); L = (att - POULIE).length; e.setdefault('L0', None)
    if p == 0: e['L0'] = L
    if e['L0'] is None: e['L0'] = L; poser(m, e, 0, entre); return poser(m, e, p, entre)
    leve = L - e['L0']; e['pile'].lev(leve); e['c2'].tendre(e['pile'].sommet, (e['pile'].x, e['pile'].y, 2.04))
    return dict(cables=dict(main=e['c1']), leve_mm=leve * 1000, montee_deg=a, avancee_deg=f)


def ajuster(m, e, p):
    T = m.tete; return dict(main_sous_epaule_mm=(T('upperarm_r').z - T('hand_r').z) * 1000, coude_sous_epaule_mm=(T('upperarm_r').z - T('lowerarm_r').z) * 1000, epaule_monte_mm=(T('upperarm_r').z - 1.522) * 1000)
