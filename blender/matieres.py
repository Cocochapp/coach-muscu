"""Couleurs et matières, assorties à l'application."""
import bpy
FOND = '#1b1e23'; PEAU = '#c6cbd2'; SHORT = '#454d5a'; ROUGE = '#d92638'; ORANGE = '#f28a1c'


def lin(h, a=1):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (a,)


def simple(nom, couleur, rug=.5, metal=0.):
    m = bpy.data.materials.get(nom)
    if m: return m
    m = bpy.data.materials.new(nom); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(couleur); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    return m


def corps(nom, couleur, principaux, secondaires, rug=.55, discret=(), cote=None):
    """Peau ou tissu, avec les muscles peints par-dessus. L'intensité est la valeur du nœud « Effort »."""
    m = bpy.data.materials.new(nom); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; b = N['Principled BSDF']
    b.inputs['Roughness'].default_value = rug
    eff = N.new('ShaderNodeValue'); eff.name = 'Effort'
    def attr(n): a = N.new('ShaderNodeAttribute'); a.attribute_name = n; return a.outputs['Fac']
    def math(op, a, c, d=None):
        k = N.new('ShaderNodeMath'); k.operation = op
        for i, v in enumerate((a, c, d)):
            if v is None: continue
            if isinstance(v, (int, float)): k.inputs[i].default_value = v
            else: L.new(v, k.inputs[i])
        return k.outputs[0]
    def rampe(v, a, c, d, e):
        k = N.new('ShaderNodeMapRange'); k.interpolation_type = 'SMOOTHSTEP'; L.new(v, k.inputs[0])
        for i, x in enumerate((a, c, d, e)): k.inputs[i + 1].default_value = x
        return k.outputs[0]
    def melange(f, a, c):
        k = N.new('ShaderNodeMix'); k.data_type = 'RGBA'; L.new(f, k.inputs['Factor'])
        ia, ib = [i for i in k.inputs if i.type == 'RGBA']
        for i, v in ((ia, a), (ib, c)):
            if isinstance(v, tuple): i.default_value = v
            else: L.new(v, i)
        return [o for o in k.outputs if o.type == 'RGBA'][0]
    coul, relief, somme = lin(couleur), None, 0.
    for noms, teinte in ((secondaires, ORANGE), (principaux, ROUGE)):
        for n in noms:
            d = attr('m_' + n); masque = rampe(d, -.12, .12, 0, 1)
            if cote: masque = math('MULTIPLY', masque, attr('droite') if cote == 'r' else math('SUBTRACT', 1, attr('droite')))
            force = math('MULTIPLY_ADD', eff.outputs[0], .45 if n in discret else .47, .15 if n in discret else .5)
            ligne = rampe(attr('l_' + n), .05, .32, .62, 1)
            bord = rampe(d, 0, .5, .72, 1)
            fonce = N.new('ShaderNodeMix'); fonce.data_type = 'RGBA'; fonce.inputs['Factor'].default_value = 1; fonce.blend_type = 'MULTIPLY'
            ia, ib = [i for i in fonce.inputs if i.type == 'RGBA']; ia.default_value = lin(teinte); L.new(math('MULTIPLY', ligne, bord), ib)
            coul = melange(math('MULTIPLY', masque, force), coul, [o for o in fonce.outputs if o.type == 'RGBA'][0])
            somme = math('MAXIMUM', somme, math('MULTIPLY', masque, .4 if n in discret else 1.))
            h = math('MULTIPLY', math('MULTIPLY', rampe(d, -.2, 1.6, 0, 1), masque), rampe(attr('l_' + n), 0, .7, .55, 1))
            relief = h if relief is None else math('MAXIMUM', relief, h)
    if isinstance(coul, tuple): b.inputs['Base Color'].default_value = coul
    else:
        L.new(coul, b.inputs['Base Color']); L.new(coul, b.inputs['Emission Color']); L.new(math('MULTIPLY', eff.outputs[0], math('MULTIPLY', somme, .22)), b.inputs['Emission Strength'])
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .55; bp.inputs['Distance'].default_value = .006; L.new(relief, bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m
