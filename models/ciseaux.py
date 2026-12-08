"""Ciseaux de bureau orange (mode jour) — source Blender du modèle models/ciseaux.gltf.json.

Lancer :  python3 models/ciseaux.py            (module bpy)
     ou :  blender -b -P models/ciseaux.py

Unités : mètres. Le pivot (la vis) est à l'origine ; les lames pointent vers +Y,
les poignées vers −Y ; Z est la hauteur (posé à plat, dessous à z = 0).
Deux nœuds qui tournent autour de Z (Y dans three.js) : « lame_a » (dessus) et « lame_b » (dessous).
Matériaux nommés « metal », « poignee », « vis » : le jeu les remplace par ses propres couleurs (régie).
"""
import bpy, bmesh, math, os, sys

SORTIE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ciseaux.gltf.json')
APERCU = '--apercu' in sys.argv

bpy.ops.wm.read_factory_settings(use_empty=True)

def materiau(nom, couleur, metal, rugo):
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*couleur, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rugo
    return m

def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)

M_METAL = materiau('metal', srgb('#c9c4b6'), .9, .28)
M_POIG = materiau('poignee', srgb('#c95a1e'), 0, .45)   # orange entre #b5400f (termes en x) et #e8b84a (lumière chaude)
M_VIS = materiau('vis', srgb('#8a8478'), .9, .35)

def extrude(nom, contours, z0, ep, mat):
    """contours : liste de polygones 2D (le 1er = extérieur, les suivants = trous), extrudés de z0 à z0 + ep."""
    bm = bmesh.new()
    bords = []
    for poly in contours:
        vs = [bm.verts.new((x, y, z0)) for x, y in poly]
        bords += [bm.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs))]
    bmesh.ops.triangle_fill(bm, edges=bords, use_beauty=True, use_dissolve=False)
    faces = list(bm.faces)
    for f in faces:
        f.normal_update()
        if f.normal.z > 0:
            f.normal_flip()
    ex = bmesh.ops.extrude_face_region(bm, geom=faces)
    bmesh.ops.translate(bm, verts=[v for v in ex['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, ep))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(nom)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    ob = bpy.data.objects.new(nom, me)
    bpy.context.collection.objects.link(ob)
    return ob

def ellipse(cx, cy, rx, ry, n=40, a0=0):
    return [(cx + rx * math.cos(a0 + 2 * math.pi * i / n), cy + ry * math.sin(a0 + 2 * math.pi * i / n)) for i in range(n)]

def enveloppe(pts):
    """enveloppe convexe (chaîne monotone d'Andrew), dans le sens trigonométrique"""
    pts = sorted(set(pts))
    def x(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    bas, haut = [], []
    for p in pts:
        while len(bas) > 1 and x(bas[-2], bas[-1], p) <= 0:
            bas.pop()
        bas.append(p)
    for p in reversed(pts):
        while len(haut) > 1 and x(haut[-2], haut[-1], p) <= 0:
            haut.pop()
        haut.append(p)
    return bas[:-1] + haut[:-1]

def arrondi(ob, largeur, segs=3):
    mo = ob.modifiers.new('arrondi', 'BEVEL')
    mo.width = largeur
    mo.segments = segs
    mo.limit_method = 'ANGLE'
    mo.harden_normals = False

def lisse(ob):
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.shade_auto_smooth(angle=math.radians(40))
    ob.select_set(False)

def moitie(s, z0, nom):
    """s = −1 : lame A (corps de lame côté −X, poignée côté +X, dessus) ; s = +1 : lame B, en miroir, dessous."""
    E, L = .0016, .105                 # épaisseur et longueur de la lame
    # lame : tranchant droit le long de x ≈ 0, dos qui s'affine vers la pointe ; la soie s'enfonce dans le plastique
    dos = [(s * .0095, -.012), (s * .0098, .015), (s * .0088, .045), (s * .006, .075), (s * .0024, .097)]
    lame = [(-s * .0003, -.012), (-s * .0003, L - .004), (s * .0002, L)] + dos[::-1]
    if s > 0:
        lame = lame[::-1]
    lam = extrude(nom + '_metal', [lame], z0, E, M_METAL)
    arrondi(lam, .00025, 1)
    disque = extrude(nom + '_rond', [ellipse(s * .002, 0, .0085, .0085, 28)], z0, E, M_METAL)
    # poignée moulée : enveloppe convexe d'un petit rond près du pivot et de l'anneau, percée du trou des doigts
    # (forme en goutte des ciseaux de bureau : plastique épais côté pivot, fin autour du trou)
    P = .0072                           # épaisseur du plastique, centrée sur la lame
    zp = z0 + E / 2 - P / 2
    if s < 0:   # pouce : anneau presque rond
        cx, cy, rx, ry, ix, iy, inc = .0175, -.04, .0165, .0195, .0098, .0125, -.3
    else:       # doigts : anneau allongé
        cx, cy, rx, ry, ix, iy, inc = -.0195, -.05, .0185, .031, .0112, .0235, .28
    def tourne(pts, a):
        c, n = math.cos(a), math.sin(a)
        return [(cx + (x - cx) * c - (y - cy) * n, cy + (x - cx) * n + (y - cy) * c) for x, y in pts]
    ext = enveloppe(tourne(ellipse(cx, cy, rx, ry, 64), inc) + ellipse(-s * .0015, -.004, .0062, .0062, 24))
    trou = tourne(ellipse(cx + (.0015 if s < 0 else -.0015), cy - .002, ix, iy, 44), inc)
    poig = extrude(nom + '_poignee', [ext, trou], zp, P, M_POIG)
    arrondi(poig, .0024, 4)
    # on réunit la moitié en un seul objet, origine au pivot
    bpy.ops.object.select_all(action='DESELECT')
    for o in (lam, disque, poig):
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier='arrondi') if o.modifiers else None
    bpy.context.view_layer.objects.active = lam
    bpy.ops.object.join()
    lam.name = nom
    lam.data.name = nom
    lisse(lam)
    return lam

H0 = .0036                       # remonte le tout pour que le dessous du plastique soit à z = 0
a = moitie(-1, H0 + .0002, 'lame_a')
b = moitie(1, H0 - .0018, 'lame_b')
bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=.0034, depth=.0058, location=(0, 0, H0 + .0002))
vis = bpy.context.active_object
vis.name = 'vis'
vis.data.materials.append(M_VIS)
racine = bpy.data.objects.new('ciseaux', None)
bpy.context.collection.objects.link(racine)
for o in (a, b, vis):
    o.parent = racine

if APERCU:
    a.rotation_euler.z = math.radians(16)
    b.rotation_euler.z = math.radians(-16)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.view_settings.view_transform = 'Standard'
    sc.cycles.samples = 48
    sc.cycles.device = 'CPU'
    sc.render.resolution_x, sc.render.resolution_y = 900, 900
    sc.world = bpy.data.worlds.new('fond')
    sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs['Color'].default_value = (.035, .028, .024, 1)
    sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .5
    bpy.ops.mesh.primitive_plane_add(size=1)
    bpy.context.active_object.data.materials.append(materiau('bureau', srgb('#5a3e2b'), 0, .7))
    bpy.ops.object.light_add(type='AREA', location=(.12, -.1, .35))
    lu = bpy.context.active_object
    lu.data.energy = 6
    lu.data.color = srgb('#e8b84a')
    lu.data.size = .25
    bpy.ops.object.light_add(type='AREA', location=(-.25, .2, .3))
    bpy.context.active_object.data.energy = 2
    bpy.ops.object.camera_add(location=(.11, -.2, .26))
    camo = bpy.context.active_object
    sc.camera = camo
    camo.data.lens = 55
    cible = bpy.data.objects.new('cible', None)
    bpy.context.collection.objects.link(cible)
    cible.location = (0, .015, 0)
    t = camo.constraints.new('TRACK_TO')
    t.target = cible
    sc.render.filepath = os.path.join(os.path.dirname(SORTIE), '..', '..', 'apercu-ciseaux.png')
    bpy.ops.render.render(write_still=True)
else:
    # Blender 5 n'exporte plus le glTF « embarqué » : on exporte un GLB, puis on le réécrit en JSON
    # avec le binaire en base64 (même format que ordinateur.gltf.json, lu par le jeu)
    import json, struct, base64, tempfile
    glb = os.path.join(tempfile.gettempdir(), 'ciseaux.glb')
    bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', export_apply=True,
                              export_yup=True, export_materials='EXPORT')
    d = open(glb, 'rb').read()
    lj = struct.unpack_from('<I', d, 12)[0]
    j = json.loads(d[20:20 + lj])
    lb = struct.unpack_from('<I', d, 20 + lj)[0]
    binaire = d[28 + lj:28 + lj + lb]
    j['buffers'][0]['uri'] = 'data:application/octet-stream;base64,' + base64.b64encode(binaire).decode()
    open(SORTIE, 'w').write(json.dumps(j, separators=(',', ':')))
    print('exporté :', SORTIE)
