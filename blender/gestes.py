"""Gestes communs aux exercices : bras et jambes par directions, trajectoires en arc, haltères, corde, câbles, bancs.
Repère : X = gauche du mannequin, -Y = devant, Z = haut. c = 'l' ou 'r', s = 1 ou -1."""
import bpy, math
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree

V = Vector
COTES = (('l', 1), ('r', -1))
HANCHE = V((0, .004, 1.022))
SOL_CHEVILLE = .092


def rot(axe, deg): return Quaternion(V(axe), math.radians(deg))
def mel(a, b, t): return V(a).lerp(V(b), t)
def groupe(nom, mat=None):
    o = bpy.data.objects.new(nom, None); bpy.context.collection.objects.link(o); o.matrix_world = mat or Matrix(); return o


def tourne(a, b, t):
    """Passe d'une direction à l'autre par le plus court chemin, à vitesse régulière."""
    a, b = V(a).normalized(), V(b).normalized(); return Quaternion().slerp(a.rotation_difference(b), t) @ a


def assis(hanche, recul=0):
    """Corps placé par ses hanches. recul : degrés vers l'arrière (90 = allongé sur le dos)."""
    return Matrix.Translation(V(hanche)) @ Matrix.Rotation(math.radians(-recul), 4, 'X') @ Matrix.Translation(-HANCHE)


_repos = {}
def surface(x, z, devant=True):
    """Position y de la peau au repos, à la hauteur z : sert à poser les coussins au contact."""
    if not _repos:
        m = bpy.data.objects['Corps'].data; _repos['b'] = BVHTree.FromPolygons([v.co for v in m.vertices], [tuple(p.vertices) for p in m.polygons])
    h = _repos['b'].ray_cast(V((x, -1 if devant else 1, z)), V((0, 1 if devant else -1, 0))); return h[0].y


def long_bras(m, c): t = lambda n: m.b[f'{n}_{c}'].head_local; return (t('lowerarm') - t('upperarm')).length, (t('hand') - t('lowerarm')).length
def long_jambe(m, c): t = lambda n: m.b[f'{n}_{c}'].head_local; return (t('calf') - t('thigh')).length, (t('foot') - t('calf')).length


def calcul_bras(m, c, haut, avant, paume, S=None, creux=.030):
    if S is None: m.maj(); S = m.tete('upperarm_' + c)
    B, L = long_bras(m, c); h, a = V(haut).normalized(), V(avant).normalized(); E = S + h * B; W = E + a * L; n = V(paume); n = (n - a * n.dot(a)).normalized()
    return S, E, W, W + a * .085 + n * creux, a, n


def bras(m, c, haut, avant, paume, pole=None, creux=.030, serre=1.):
    """haut : épaule vers coude. avant : coude vers poignet. Renvoie centre de la poignée, axe de la poignée, coude."""
    S, E, W, g, a, n = calcul_bras(m, c, haut, avant, paume, None, creux); d = E - (S + W) / 2
    d = V(pole).normalized() if pole is not None and d.length < .035 else d.normalized()
    m.poignee(c, g, a, n, E + d * .8, creux); m.fermer(c, serre); return g, a.cross(n).normalized(), E


def flechi(haut, vers, deg):
    """Direction de l'avant-bras quand le coude est plié de deg vers la direction donnée."""
    h = V(haut).normalized(); v = V(vers); v = (v - h * v.dot(h)).normalized(); r = math.radians(deg); return (h * math.cos(r) + v * math.sin(r)).normalized()


def paume_flexion(haut, vers, deg):
    """Paume tournée du côté où le coude plie (supination)."""
    return flechi(haut, vers, deg + 90)


def omoplates(m, monte=0, serre=0):
    """monte : épaules vers les oreilles. serre : épaules vers l'arrière. En degrés, des deux côtés."""
    for c, s in COTES:
        q = rot((0, 0, 1), serre * s) @ rot((0, 1, 0), -monte * s); ax, an = q.to_axis_angle(); m.tourner('clavicle_' + c, ax, math.degrees(an))


def dos_rond(m, bas=0, milieu=0, haut=0, cou=0, tete=0):
    for o, d in (('spine_01', bas), ('spine_02', milieu), ('spine_03', haut), ('neck_01', cou), ('head', tete)): m.tourner(o, (1, 0, 0), d)


def au_sol(m, c, s, x, y, ouverture=8, genou=None, z=SOL_CHEVILLE):
    m.pied(c, V((x * s, y, z)), rot((0, 0, 1), ouverture * s), V(genou) if genou else V(((x + .12) * s, y - 3, 1.)))


def jambe(m, c, cuisse, tibia, flexion=0, devant=(0, -1, 0)):
    """cuisse : hanche vers genou. tibia : genou vers cheville. flexion : pointe de pied tendue (+) ou relevée (-)."""
    m.maj(); H = m.tete('thigh_' + c); A, B = long_jambe(m, c); d, t = V(cuisse).normalized(), V(tibia).normalized(); K = H + d * A; C = K + t * B
    v = K - (H + C) / 2; f = V(devant); f = (f - t * f.dot(t)).normalized()
    if v.length < .05: v = f * 1.
    cote = (-t).cross(f)  # repos : bas = -Z, devant = -Y, donc côté = Z x -Y = X
    R = Matrix((cote, -f, -t)).transposed().to_quaternion(); m.pied(c, C, R @ rot((1, 0, 0), flexion), K + v.normalized() * 2); return K, C


class Arc:
    """Trajectoire d'une poignée fixée à un levier : cercle autour d'un pivot, donc distance toujours constante."""
    def __init__(s, a, b, vers, rayon):
        a, b = V(a), V(b); c = b - a; n = V(vers); n = (n - c * n.dot(c) / c.length_squared).normalized(); s.a = a; s.pivot = (a + b) / 2 + n * math.sqrt(max(1e-6, rayon ** 2 - c.length_squared / 4)); u, v = a - s.pivot, b - s.pivot; s.q = u.rotation_difference(v); s.axe = u.cross(v).normalized()
    def __call__(s, t): return s.pivot + Quaternion().slerp(s.q, t) @ (s.a - s.pivot)


def oriente(o, centre, axe): o.matrix_world = Matrix.Translation(V(centre)) @ V((0, 0, 1)).rotation_difference(V(axe)).to_matrix().to_4x4()


def haltere(K, r=.062, larg=.075, prise=.145):
    o = groupe('Haltere'); K.tube('Poignee', (0, 0, -prise / 2), (0, 0, prise / 2), .0155, K.ACIER(), o)
    for s in (-1, 1):
        K.disque('Tete_haltere', (0, 0, s * (prise + larg) / 2), (0, 0, 1), r, larg, K.FONTE(), o); K.disque('Bord_haltere', (0, 0, s * (prise / 2 + larg * .5)), (0, 0, 1), r + .004, larg * .45, K.CADRE(), o); K.disque('Moyeu', (0, 0, s * (prise / 2 + larg)), (0, 0, 1), r * .45, .006, K.ACIER(), o)
    return o


class Corde:
    """Corde de triceps : deux brins qui partent d'un anneau, tenus par le poing, avec un embout."""
    def __init__(s, K, longueur=.27, souple=0):
        """souple : nombre de tronçons de chaque brin, pour une corde qui contourne la tête."""
        s.K, s.L, s.n = K, longueur, souple; s.troncons = [[K.tube('Brin', (0, 0, 0), (0, 0, 1), .0115, K.MOUSSE()) for _ in range(souple)] for _ in range(2)]; s.brins = [K.tube('Brin', (0, 0, 0), (0, 0, 1), .0115, K.MOUSSE()) for _ in range(0 if souple else 2)]; s.prises = [K.tube('Poignee', (0, 0, 0), (0, 0, 1), .0125, K.MOUSSE()) for _ in range(2)]; s.bouts = [K.tube('Embout', (0, 0, 0), (0, 0, 1), .021, K.ACIER()) for _ in range(2)]; s.anneau = K.tube('Anneau', (0, 0, 0), (0, 0, 1), .012, K.ACIER())
    def contourner(s, k, a, b, tete):
        """tete : (repère, centre, rayons). Chaque point trop près de la tête s'écarte sur le côté."""
        T, c, r = tete; I = T.inverted(); cote = 1 if (I @ a).x > 0 else -1; pts = []
        for i in range(s.n + 1):
            q = I @ a.lerp(b, i / s.n); u = 1 - ((q.y - c[1]) / r[1]) ** 2 - ((q.z - c[2]) / r[2]) ** 2
            if u > 0 and 0 < i < s.n: q.x = cote * max(abs(q.x), r[0] * math.sqrt(u))
            pts.append(T @ q)
        for i in range(s.n): d = (pts[i + 1] - pts[i]).normalized() * .003; s.K._entre(s.troncons[k][i], pts[i] - d, pts[i + 1] + d)
    def tendre(s, mains, vers, tete=None):
        """mains : [(centre, axe), ...], l'axe pointant vers l'embout. vers : poulie. Renvoie le point d'attache du câble."""
        hauts = [V(g) - V(a) * .045 for g, a in mains]; mil = (hauts[0] + hauts[1]) / 2; demi = (hauts[0] - hauts[1]).length / 2; d = (V(vers) - mil).normalized(); j = mil + d * math.sqrt(max(.0016, s.L ** 2 - demi ** 2)); T = s.K._entre
        for i, (g, a) in enumerate(mains): g, a = V(g), V(a).normalized(); s.contourner(i, hauts[i], j, tete) if s.n else T(s.brins[i], j, hauts[i]); T(s.prises[i], hauts[i], g + a * .05); T(s.bouts[i], g + a * .05, g + a * .078)
        T(s.anneau, j - d * .012, j + d * .03); return j + d * .03


class Poulie:
    """Colonne à câble : montant, pile de poids et poulie réglable. dos = direction (0 ou 1) de la colonne derrière la poulie."""
    def __init__(s, K, pos, sens=-1, haut=2.12, socle=True):
        s.K, s.pos = K, V(pos); x, y, z = s.pos; s.y = y + sens * .17; s.x = x
        if socle: K.boite('Base', (x, s.y + sens * .02, .03), (.56, .34, .06))
        for i in (-1, 1): K.boite('Colonne', (x + i * .20, s.y, haut / 2), (.055, .075, haut))
        K.boite('Chapeau', (x, s.y, haut), (.50, .12, .07)); K.poulie('Poulie', s.pos, (1, 0, 0), .045); K.boite('Chape', (x, y + sens * .075, z), (.05, .14, .06)); K.boite('Chariot', (x, s.y - sens * .01, z), (.40, .05, .09))
        s.pile = K.Pile(x, s.y + sens * .02, .09, haut - .05, 4, 14, .28, .11); s.c, s.c2 = K.Cable('Cable'), K.Cable('Cable_pile'); s.haut = haut; s.L0 = None
    def tendre(s, a, repos=None):
        """repos : point d'attache au départ, pour savoir de combien la charge monte."""
        a = V(a); s.c.tendre(s.pos, a); s.L0 = (V(repos) - s.pos).length if repos is not None else s.L0 if s.L0 is not None else (a - s.pos).length
        h = max(0, (a - s.pos).length - s.L0); s.pile.lev(h); s.c2.tendre(s.pile.sommet, (s.pile.x, s.pile.y, s.haut - .04)); return h * 1000


def sol(K, y=0): K.boite('Sol', (0, y, -.02), (6, 6, .04), K.SOL())


def banc(K, hanche, recul, dossier=(.86, 1.72), larg=.30, assise=.36, pied=True, epais=.075, tete=True):
    """Banc réglable : le dossier est posé exactement contre le dos. Renvoie la matrice du corps."""
    M = assis(hanche, recul); y = max(surface(.06, 1.42, False), surface(.05, 1.35, False)); g = groupe('Banc', M); a, b = dossier
    K.coussin('Dossier', (0, y + epais / 2 - .006, (a + b) / 2), (larg, epais, b - a), g); K.boite('Renfort', (0, y + epais + .018, (a + b) / 2 + .02), (.10, .045, (b - a) * .86), K.CADRE(), g)
    h = V(hanche)
    if recul < 80: K.coussin('Assise', (0, h.y - .10, h.z - .128), (larg + .04, assise, .075))
    if pied:
        haut = M @ V((0, y + epais + .03, (a + b) / 2 + .12)); K.boite('Poutre', (0, h.y + .12, .10), (.07, 1.05, .06))
        for yy in (h.y - .30, h.y + .62): K.boite('Patin', (0, yy, .03), (.48, .07, .06))
        K.tube('Montant_dossier', (0, haut.y - .02 if recul < 80 else h.y + .55, .10), haut, .028, K.CADRE()); K.tube('Montant_assise', (0, h.y - .08, .10), (0, h.y - .08, h.z - .15), .028, K.CADRE())
    return M


class Siege:
    """Siège de machine : assise, dossier contre le dos, châssis arrière et pile de poids."""
    def __init__(s, K, hanche, recul, dossier=(1.02, 1.62), assise=.40, y_pile=.62, pile=True, larg=.36):
        s.K = K; s.M = assis(hanche, recul); h = V(hanche); y = surface(.06, 1.42, False); g = s.g = groupe('Siege_dossier', s.M); a, b = dossier
        K.coussin('Dossier', (0, y + .036, (a + b) / 2), (larg - .02, .085, b - a), g); K.boite('Renfort', (0, y + .10, (a + b) / 2), (.12, .05, b - a - .06), K.CADRE(), g)
        K.coussin('Assise', (0, h.y - .10, h.z - .130), (larg, assise, .08)); K.boite('Pied_assise', (0, h.y - .06, (h.z - .17) / 2), (.10, .16, h.z - .17)); K.boite('Base', (0, h.y + .12, .03), (.12, 1.15, .06)); K.boite('Patin', (0, h.y - .30, .03), (.52, .08, .06)); K.boite('Patin', (0, h.y + .66, .03), (.62, .10, .06))
        d = s.M @ V((0, y + .11, b - .14)); K.boite('Montant', (0, h.y + y_pile - .10, .62 if pile else d.z / 2), (.09, .08, 1.24 if pile else d.z)); K.tube('Lien_dossier', d, (0, h.y + y_pile - .10, min(d.z, 1.2)), .026, K.CADRE())
        s.pile = None
        if pile:
            s.pile = K.Pile(0, h.y + y_pile + .06, .09, 1.55, 5, 14, .30, .12); [K.boite('Cage', (i * .20, h.y + y_pile + .06, .80), (.045, .10, 1.56)) for i in (-1, 1)]; K.boite('Cage_haut', (0, h.y + y_pile + .06, 1.58), (.46, .12, .06)); s.c = K.Cable('Cable_pile'); s.y = h.y + y_pile + .06
    def lever(s, h):
        if s.pile: s.pile.lev(max(0, h)); s.c.tendre(s.pile.sommet, (0, s.y, 1.55))


def mains_fixes(m, ecart=None):
    T = m.tete; return dict(ecart_mains_mm=(T('hand_l') - T('hand_r')).length * 1000)


def ang(a, b): return math.degrees(V(a).angle(V(b)))
def angles_bras(m, M=None):
    """Angles lisibles : bras par rapport au buste, avant-bras par rapport à la verticale, coude par rapport à l'épaule."""
    T = m.tete; r = {}; bas = (T('pelvis') - T('neck_01')).normalized()
    for c, _ in COTES:
        h, a = T('lowerarm_' + c) - T('upperarm_' + c), T('hand_' + c) - T('lowerarm_' + c); r['bras_buste_deg_' + c] = ang(h, bas); r['avantbras_verticale_deg_' + c] = ang(a, (0, 0, 1)); r['coude_sous_epaule_mm_' + c] = -h.z * 1000
    r['buste_verticale_deg'] = ang(-bas, (0, 0, 1)); return r
