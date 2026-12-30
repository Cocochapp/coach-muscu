"""Relief musculaire : chaque muscle est gonflé, chaque séparation est creusée, directement dans la forme du corps.
Mêmes repères que muscles.py. « h » = épaisseur ajoutée au centre (mm), « l » = largeur du bord arrondi (cm), « c » = profondeur du sillon (mm)."""
import numpy as np
import muscles

DEV, DOS, DEHORS = (0, -1, 0), (0, 1, 0), (1, 0, 0)
CUISSE = dict(type='membre', os=('thigh_l', 'calf_l'), rayon=.085, groupes=('thigh_l', 'calf_l', 'pelvis'), lignes=[])
JAMBE = dict(type='membre', os=('calf_l', 'foot_l'), rayon=.055, groupes=('thigh_l', 'calf_l', 'foot_l'), lignes=[])
BRAS = dict(type='membre', os=('upperarm_l', 'lowerarm_l'), rayon=.052, ref=DEV, vers=(1, 0, 1), groupes=('upperarm_l', 'lowerarm_l', 'clavicle_l', 'spine_03'), lignes=[])
AVANT = dict(type='membre', os=('lowerarm_l', 'hand_l'), rayon=.042, groupes=('upperarm_l', 'lowerarm_l', 'hand_l'), lignes=[])
FACE = dict(type='plan', cote='face', ymin=-.03, lignes=[], sans=('upperarm_l', 'lowerarm_l'))
ARRIERE = dict(type='plan', cote='dos', ymin=.0, lignes=[], sans=('upperarm_l', 'lowerarm_l'))
TRONC = dict(type='tronc', lignes=[], sans=('upperarm_l', 'lowerarm_l'))

RELIEFS = {
    # poitrine et ventre
    'pec': (FACE, [(.010, 1.485), (.05, 1.505), (.11, 1.505), (.16, 1.485), (.185, 1.445), (.172, 1.39), (.135, 1.35), (.08, 1.333), (.03, 1.34), (.010, 1.365)], 6, 2.2, 4.5),
    'abdo1': (FACE, [(.007, 1.302), (.035, 1.308), (.062, 1.290), (.066, 1.262), (.058, 1.246), (.03, 1.243), (.007, 1.246)], 7, 1.3, 4),
    'abdo2': (FACE, [(.007, 1.236), (.03, 1.234), (.058, 1.236), (.066, 1.212), (.060, 1.186), (.03, 1.181), (.007, 1.183)], 7, 1.3, 4),
    'abdo3': (FACE, [(.007, 1.173), (.03, 1.171), (.058, 1.176), (.064, 1.15), (.058, 1.122), (.03, 1.115), (.007, 1.116)], 7, 1.3, 4),
    'abdo4': (FACE, [(.006, 1.106), (.03, 1.106), (.056, 1.112), (.06, 1.07), (.046, 1.01), (.025, .965), (.006, .95)], 5, 1.6, 3.5),
    'oblique': (TRONC, [(1.215, 152), (1.23, 132), (1.22, 108), (1.17, 92), (1.11, 90), (1.075, 104), (1.06, 128), (1.085, 146), (1.15, 153)], 5, 2.2, 3),
    'dentele1': (TRONC, [(1.352, 138), (1.362, 122), (1.348, 110), (1.330, 114), (1.326, 130), (1.336, 142)], 3.5, 1., 2.5),
    'dentele2': (TRONC, [(1.316, 140), (1.326, 122), (1.312, 106), (1.294, 111), (1.290, 130), (1.300, 144)], 3.5, 1., 2.5),
    'dentele3': (TRONC, [(1.280, 142), (1.290, 122), (1.276, 104), (1.256, 109), (1.252, 130), (1.264, 146)], 3.5, 1., 2.5),
    # dos
    'dorsal': (TRONC, muscles.MUSCLES['dorsaux']['contour'], 6, 3., 3),
    'trapeze_bas': (ARRIERE, [(.006, 1.395), (.05, 1.45), (.085, 1.475), (.07, 1.43), (.035, 1.34), (.006, 1.27)], 4, 1.6, 2.5),
    'trapeze_moyen': (ARRIERE, [(.006, 1.535), (.06, 1.53), (.13, 1.535), (.14, 1.515), (.09, 1.487), (.05, 1.462), (.006, 1.41)], 5, 1.8, 2.5),
    'sous_epineux': (ARRIERE, [(.075, 1.465), (.11, 1.492), (.155, 1.49), (.165, 1.455), (.13, 1.425), (.095, 1.405), (.07, 1.42)], 5, 1.7, 3),
    'lombaire': (ARRIERE, [(.009, 1.30), (.03, 1.295), (.048, 1.23), (.05, 1.15), (.04, 1.085), (.015, 1.06), (.009, 1.1)], 6, 1.7, 3),
    'fessier': (dict(type='plan', cote='dos', ymin=.0, lignes=[]), muscles.MUSCLES['fessiers']['contour'], 5, 3., 3),
    'sterno': (dict(type='plan', cote='face', ymin=.02, lignes=[]), [(.012, 1.565), (.026, 1.575), (.05, 1.64), (.062, 1.70), (.05, 1.71), (.03, 1.63)], 4, .9, 2),
    # épaule et bras
    'delt_avant': (BRAS, [(-.24, 34), (-.27, 8), (-.1, -8), (.1, -2), (.28, 16), (.44, 42), (.52, 62), (.36, 55), (.12, 44), (-.08, 42)], 6, 1.9, 2.8),
    'delt_cote': (BRAS, [(-.22, 100), (-.23, 72), (-.1, 48), (.12, 48), (.34, 58), (.5, 78), (.58, 92), (.48, 104), (.3, 118), (.08, 126), (-.1, 124)], 7, 1.9, 2.8),
    'delt_arriere': (dict(BRAS, ref=DOS), [(-.2, 68), (-.1, 50), (.08, 48), (.3, 56), (.48, 72), (.4, 44), (.24, 20), (.06, -4), (-.1, -2), (-.22, 30)], 6, 1.8, 2.8),
    'biceps_l': (BRAS, [(.3, 6), (.36, 30), (.5, 44), (.66, 46), (.8, 32), (.93, 10), (.8, 4), (.55, 3)], 7, 1.6, 2.6),
    'biceps_c': (BRAS, [(.26, -2), (.36, -26), (.52, -42), (.68, -44), (.82, -30), (.93, -6), (.8, -1), (.55, 0)], 7, 1.6, 2.6),
    'brachial': (BRAS, [(.52, 56), (.62, 76), (.78, 80), (.92, 62), (.88, 44), (.7, 52)], 4, 1.2, 2.4),
    'triceps_l': (dict(BRAS, ref=DOS), [(.26, 48), (.36, 66), (.52, 72), (.68, 60), (.78, 38), (.72, 20), (.52, 14), (.34, 22)], 7, 1.7, 2.8),
    'triceps_m': (dict(BRAS, ref=DOS), [(.14, 4), (.3, 12), (.52, 7), (.7, 10), (.78, -8), (.7, -36), (.5, -54), (.28, -46), (.14, -22)], 7, 1.8, 2.8),
    'extenseurs': (dict(AVANT, ref=(0, 0, 1), vers=DEHORS), [(.0, 10), (.06, 42), (.22, 52), (.42, 40), (.62, 18), (.5, 0), (.25, -8), (.06, -10)], 5, 1.4, 2.2),
    'long_supinateur': (dict(AVANT, ref=(0, 0, 1), vers=DEHORS), [(-.12, -30), (.02, -16), (.25, -14), (.5, -10), (.6, -24), (.4, -48), (.2, -62), (.0, -56)], 5, 1.4, 2.2),
    'flechisseurs': (dict(AVANT, ref=(0, 0, -1), vers=DEHORS), [(.02, -30), (.06, 30), (.24, 52), (.45, 40), (.66, 12), (.55, -14), (.3, -40), (.12, -48)], 5, 1.5, 2.2),
    # cuisses et jambes
    'droit_ant': (dict(CUISSE, ref=DEV, vers=DEHORS), [(.08, 12), (.2, 26), (.42, 28), (.62, 22), (.8, 8), (.76, -4), (.58, -16), (.38, -14), (.18, -2)], 6, 2.2, 3.2),
    'vaste_ext': (dict(CUISSE, ref=DEV, vers=DEHORS), [(.16, 50), (.3, 80), (.55, 90), (.76, 78), (.89, 48), (.93, 28), (.84, 18), (.66, 30), (.45, 36), (.26, 34)], 7, 2.2, 3.2),
    'vaste_int': (dict(CUISSE, ref=DEV, vers=DEHORS), [(.5, -22), (.64, -20), (.8, -6), (.92, -12), (.975, -34), (.94, -60), (.82, -70), (.66, -54), (.54, -36)], 8, 1.8, 3.4),
    'adducteurs': (dict(CUISSE, ref=DEV, vers=DEHORS), [(.06, -26), (.24, -24), (.44, -32), (.6, -52), (.5, -92), (.3, -112), (.12, -108), (.04, -70)], 4, 2.6, 2.4),
    'biceps_fem': (dict(CUISSE, ref=DOS, vers=DEHORS), [(.2, 4), (.22, 56), (.45, 76), (.7, 76), (.93, 70), (.9, 46), (.7, 18), (.45, 4)], 6, 1.9, 3),
    'semi_tend': (dict(CUISSE, ref=DOS, vers=DEHORS), [(.2, -2), (.22, -48), (.45, -70), (.7, -68), (.93, -62), (.9, -42), (.7, -15), (.45, -3)], 6, 1.9, 3),
    'jumeau_ext': (dict(JAMBE, ref=DOS, vers=DEHORS), [(.0, 6), (.06, 44), (.2, 64), (.34, 56), (.42, 26), (.38, 6), (.2, 3)], 7, 1.7, 3),
    'jumeau_int': (dict(JAMBE, ref=DOS, vers=DEHORS), [(.0, -4), (.06, -48), (.2, -76), (.36, -70), (.47, -34), (.43, -6), (.2, -2)], 8, 1.7, 3),
    'soleaire': (dict(JAMBE, ref=DOS, vers=DEHORS), [(.4, 74), (.5, 40), (.52, 0), (.52, -40), (.45, -84), (.6, -60), (.74, -14), (.74, 14), (.6, 56)], 3, 1.4, 1.8),
    'tibial': (dict(JAMBE, ref=DEV, vers=DEHORS), [(.08, 14), (.14, 40), (.34, 46), (.55, 30), (.72, 8), (.5, 4), (.25, 6)], 4, 1.2, 2.2),
}

# Couleurs : chaque muscle de l'application = les reliefs qui le composent.
COULEURS = {
    'pecs': ['pec'], 'epaules': ['delt_avant'], 'cote': ['delt_cote'], 'arriere': ['delt_arriere'], 'triceps': ['triceps_l', 'triceps_m'], 'biceps': ['biceps_l', 'biceps_c'],
    'avantbras': ['extenseurs', 'long_supinateur', 'flechisseurs'], 'abdos': ['abdo1', 'abdo2', 'abdo3', 'abdo4'], 'lombaires': ['lombaire'], 'dorsaux': ['dorsal'],
    'trapezes': [(ARRIERE, [(.006, 1.535), (.06, 1.53), (.12, 1.532), (.132, 1.515), (.098, 1.488), (.086, 1.45), (.068, 1.40), (.038, 1.34), (.006, 1.27)])], 'fessiers': ['fessier'], 'quadriceps': ['droit_ant', 'vaste_ext', 'vaste_int'], 'ischios': ['biceps_fem', 'semi_tend'],
    'mollets': ['jumeau_ext', 'jumeau_int', 'soleaire'],
}


def sculpter(rig, o, force=1.):
    """Déplace les sommets le long des normales. À appeler avant de peindre les muscles."""
    me = o.data; n = len(me.vertices); co = np.empty(n * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); no = np.array([v.normal for v in me.vertices])
    os_ = {b.name: (tuple(b.head_local), tuple(b.tail_local)) for b in rig.data.bones}; poids = {g.name: np.zeros(n) for g in o.vertex_groups}; noms = {g.index: g.name for g in o.vertex_groups}
    for v in me.vertices:
        for x in v.groups: poids[noms[x.group]][v.index] = x.weight
    haut, creux = np.zeros(n), np.zeros(n)
    for nom, (genre, contour, h, l, c) in RELIEFS.items():
        d, _, _ = muscles.calculer(nom, co, poids, os_, dict(genre, contour=contour))
        t = np.clip(d / l, 0, 1); haut = np.maximum(haut, h * np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1)))
        creux = np.maximum(creux, c * np.exp(-(np.clip(d, -3, 0) / .55) ** 2) * (d < 0) + c * np.exp(-(d / .35) ** 2) * (d >= 0))
    dep = (haut - creux) * force / 1000
    # léger lissage du déplacement pour éviter les marches
    ar = np.empty(len(me.edges) * 2, int); me.edges.foreach_get('vertices', ar); ar = ar.reshape(-1, 2); deg = np.bincount(ar.ravel(), minlength=n)
    for _ in range(4): s = np.bincount(ar[:, 0], dep[ar[:, 1]], n) + np.bincount(ar[:, 1], dep[ar[:, 0]], n); dep = .5 * dep + .5 * s / np.maximum(deg, 1)
    me.vertices.foreach_set('co', (co + no * dep[:, None]).ravel()); me.update()
