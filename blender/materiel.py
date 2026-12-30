"""Matériel simple : boîtes, tubes, disques, coussins, câbles, piles de poids."""
import bpy, bmesh, math
from mathutils import Vector, Matrix, Quaternion
import matieres as M
ACIER = lambda: M.simple('acier', '#8b939e', .35, .6)
CADRE = lambda: M.simple('cadre', '#5a6370', .5, .3)
MOUSSE = lambda: M.simple('mousse', '#3a414c', .7)
SOL = lambda: M.simple('sol', '#262a31', .9)
FONTE = lambda: M.simple('fonte', '#6b7480', .55, .3)
CABLE = lambda: M.simple('cable', '#e8ecf0', .4)


def _obj(nom, bm, mat, parent, lisse=False):
    m = bpy.data.meshes.new(nom); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new(nom, m); bpy.context.collection.objects.link(o)
    m.materials.append(mat)
    for p in m.polygons: p.use_smooth = lisse
    if parent: o.parent = parent
    return o


def boite(nom, centre, taille, mat=None, parent=None, rot=(0, 0, 0), rond=.012):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=taille, verts=bm.verts[:])
    o = _obj(nom, bm, mat or CADRE(), parent, True); o.location = centre; o.rotation_euler = rot
    b = o.modifiers.new('Rond', 'BEVEL'); b.width = min(rond, min(taille) * .45); b.segments = 4; b.harden_normals = True
    return o


def coussin(nom, centre, taille, parent=None, rot=(0, 0, 0)): return boite(nom, centre, taille, MOUSSE(), parent, rot, min(taille) * .42)


def _entre(o, a, b):
    a, b = Vector(a), Vector(b); d = b - a
    o.matrix_basis = Matrix.LocRotScale((a + b) / 2, Vector((0, 0, 1)).rotation_difference(d), Vector((1, 1, d.length)))


def tube(nom, a, b, r=.02, mat=None, parent=None):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=r, radius2=r, depth=1)
    o = _obj(nom, bm, mat or ACIER(), parent, True); _entre(o, a, b)
    e = o.modifiers.new('Aretes', 'EDGE_SPLIT'); e.split_angle = .8
    return o


def disque(nom, centre, axe, r, ep, mat=None, parent=None):
    c, x = Vector(centre), Vector(axe).normalized() * ep / 2; return tube(nom, c - x, c + x, r, mat or FONTE(), parent)


def rouleau(nom, a, b, r, parent=None): return tube(nom, a, b, r, MOUSSE(), parent)


class Pile:
    """Pile de poids : les plaques choisies montent avec le câble."""
    def __init__(s, x, y, base, haut, levees=5, total=12, larg=.3, prof=.12):
        s.base, s.haut, s.x, s.y = base, haut, x, y; e = .038; s.e = e
        for i in (-1, 1): tube('Guide', (x + i * larg * .36, y, base - .03), (x + i * larg * .36, y, haut), .009)
        s.fixes = [boite('Plaque', (x, y, base + e * (k + .5)), (larg, prof, e - .006), FONTE(), rond=.004) for k in range(total - levees)]
        s.z0 = base + e * (total - levees)
        s.mob = [boite('Plaque_levee', (x, y, 0), (larg, prof, e - .006), M.simple('levee', '#aeb6c0', .45, .3), rond=.004) for _ in range(levees)]
        s.lev(0)

    def lev(s, h):
        for k, o in enumerate(s.mob): o.location = (s.x, s.y, s.z0 + s.e * (k + .5) + h)
        s.sommet = Vector((s.x, s.y, s.z0 + s.e * len(s.mob) + h))


class Cable:
    def __init__(s, nom, r=.0045, mat=None): s.o = tube(nom, (0, 0, 0), (0, 0, 1), r, mat or CABLE()); s.a = s.b = None
    def tendre(s, a, b): s.a, s.b = Vector(a), Vector(b); _entre(s.o, a, b)


def poulie(nom, centre, axe, r=.05, parent=None):
    disque(nom, centre, axe, r, .022, ACIER(), parent); return disque(nom + '_moyeu', centre, axe, r * .4, .034, MOUSSE(), parent)
