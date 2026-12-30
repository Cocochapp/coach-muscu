"""Crunch à la poulie haute : à genoux, hanches fixes, la colonne s’enroule."""
import math
from mathutils import Vector, Matrix, Quaternion
from gestes import *
NOM = 'Crunch poulie haute'
MUSCLES = dict(principaux=['abdos'], secondaires=[])
VUES = {
    'trois-quarts': dict(azimut=60, hauteur=0, vise=(0, -0.2, 1.0), cadre=2.5),
    'profil': dict(azimut=90, hauteur=3, vise=(0, -0.2, 1.0), cadre=2.6),
}  # fin des vues
CONTACTS = ('Poignee', 'Brin', 'Embout', 'Tapis')
TETE = (0, -.052, 1.76), (.090, .125, .150)  # centre et rayons de la tête, corde comprise
POULIE = Vector((0, -.86, 1.92))
HANCHES = Vector((0, .14, .55))


def materiel(K): e = dict(K=K, p=Poulie(K, POULIE, -1, 2.06), corde=Corde(K, .36, 10)); K.coussin('Tapis', (0, .26, .018), (.62, .92, .036)); sol(K); return e


def buste(m, p, entre):
    m.corps(assis(HANCHES, -14)); f = entre(p, (0, 0), (1, 1)); dos_rond(m, 2 + 20 * f, 3 + 24 * f, 3 + 24 * f, 2 + 8 * f, 4 + 8 * f); omoplates(m, 12, -4)
    m.maj(); T = m.rig.matrix_world @ m.pb['head'].matrix @ m.b['head'].matrix_local.inverted(); r = []
    for c, s in COTES:
        g = T @ Vector((.125 * s, -.135, 1.735)); R = T.to_quaternion(); doigts = R @ Vector((-.12 * s, .10, 1)); paume = R @ Vector((-s, .15, 0)); S = m.tete('upperarm_' + c); m.poignee(c, g, doigts, paume, S + R @ Vector((.16 * s, -.75, -.5))); m.fermer(c); r.append((g, R @ Vector((0, .75, -.65))))
    return r, (T, *TETE)


def poser(m, e, p, entre):
    r, tete = buste(m, p, entre)
    for c, s in COTES: jambe(m, c, (.06 * s, -.10, -1), (.02 * s, .995, .02), 62, (0, 0, -1))
    a = e['corde'].tendre(r, POULIE, tete)
    if 'r0' not in e: e['r0'] = e['corde'].tendre(buste(m, 0, entre)[0], POULIE, tete); return poser(m, e, p, entre)
    return dict(cables=dict(main=e['p'].c), leve_mm=e['p'].tendre(a, e['r0']))


def ajuster(m, e, p):
    T = m.tete; return dict(hanche_y_mm=T('thigh_l').y * 1000, hanche_z_mm=T('thigh_l').z * 1000, genou_z_mm=T('calf_l').z * 1000, tete_z_mm=T('head').z * 1000, enroulement_deg=ang(T('neck_01') - T('spine_03'), T('spine_01') - T('pelvis')))
