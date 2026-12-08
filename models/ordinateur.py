"""Ordinateur du bureau (Le Modèle, mode jour) - modèle Blender par script.
Unités : mètres. Blender : X droite, -Y avant, Z haut  ->  three.js : X droite, +Z avant, Y haut.
Doit rester calé sur le code : écran 0,30 x 0,225 centré à (0 ; 0,27 haut ; 0,212 avant) en three.js,
clavier centré vers z = 0,34, souris vers x = 0,26.
Matériaux (remplacés dans le jeu par ceux de la régie) : verre (vert translucide), coque (crème), sombre.
Usage : blender -b --factory-startup -P ordi.py -- sortie.glb [sortie.blend]
"""
import sys, math
import bpy, bmesh
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = args[0] if args else "ordinateur.glb"
BLEND = args[1] if len(args) > 1 else None

bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene

def matiere(nom, rgba, alpha=1.0, rough=.5, emis=0.0):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = rgba
    b.inputs["Roughness"].default_value = rough
    b.inputs["Alpha"].default_value = alpha
    if emis:
        b.inputs["Emission Color"].default_value = rgba
        b.inputs["Emission Strength"].default_value = emis
    if alpha < 1:
        m.surface_render_method = 'BLENDED'
    return m

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]

VERRE = matiere("verre", srgb('#7ee35a'), .72, .18, .15)
COQUE = matiere("coque", srgb('#e9dfc8'), 1, .5)
SOMBRE = matiere("sombre", srgb('#1e2a18'), 1, .6)

def objet(nom, bm, mat, lisse=False):
    me = bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = lisse
    me.materials.append(mat)
    ob = bpy.data.objects.new(nom, me); scn.collection.objects.link(ob)
    return ob

def profil(w, h, r, seg=2):
    """Rectangle chanfreiné (coins en `seg` facettes) dans le plan XZ, centré."""
    r = min(r, w / 2 - 1e-4, h / 2 - 1e-4); pts = []
    for cx, cz, a0 in ((w/2 - r, h/2 - r, 0), (-w/2 + r, h/2 - r, 90), (-w/2 + r, -h/2 + r, 180), (w/2 - r, -h/2 + r, 270)):
        for k in range(seg + 1):
            a = math.radians(a0 + 90 * k / seg); pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return pts

def loft(nom, anneaux, mat, seg=2, cap_av=True, cap_ar=True):
    """anneaux : liste de (y, largeur, hauteur, z_centre, rayon) d'avant (-Y) en arrière."""
    bm = bmesh.new(); prec = None; premier = None
    for (y, w, h, zc, r) in anneaux:
        ring = [bm.verts.new((x, y, zc + z)) for x, z in profil(w, h, r, seg)]
        if prec:
            n = len(ring)
            for i in range(n):
                bm.faces.new((prec[i], prec[(i+1) % n], ring[(i+1) % n], ring[i]))
        else:
            premier = ring
        prec = ring
    if cap_av: bm.faces.new(list(reversed(premier)))
    if cap_ar: bm.faces.new(prec)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return objet(nom, bm, mat)

def boite(nom, centre, taille, mat, chanfrein=0.0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * taille[0], v.co.y * taille[1], v.co.z * taille[2])) + Vector(centre)
    if chanfrein:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=chanfrein, segments=1, affect='EDGES')
    return objet(nom, bm, mat)

def cylindre(nom, centre, r, h, mat, cotes=8, axe='Z'):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=cotes, radius1=r, radius2=r, depth=h)
    if axe == 'Y':
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=__import__('mathutils').Matrix.Rotation(math.pi/2, 3, 'X'))
    bmesh.ops.translate(bm, verts=bm.verts, vec=Vector(centre))
    return objet(nom, bm, mat)

# --- repères calés sur le code three.js ---
EC_Z, EC_Y, EC_W, EC_H = .27, -.212, .30, .225      # écran (Blender)
FACE_Y = -.224                                       # face avant de la façade
pieces = []

# 1. Façade crème percée pour l'écran (arêtes chanfreinées, une facette)
fac = boite("facade", (0, FACE_Y + .02, .2365), (.43, .04, .441), COQUE, .01)
trou = boite("_trou", (0, FACE_Y, EC_Z), (EC_W + .02, .08, EC_H + .02), COQUE)
bo = fac.modifiers.new("trou", 'BOOLEAN'); bo.object = trou; bo.operation = 'DIFFERENCE'; bo.solver = 'EXACT'
bpy.context.view_layer.objects.active = fac; bpy.ops.object.modifier_apply(modifier="trou")
bpy.data.objects.remove(trou)
pieces.append(fac)

# cadre sombre au fond de l'ouverture (l'écran du jeu se pose devant)
cad = boite("cadre_ecran", (0, EC_Y + .006, EC_Z), (EC_W + .02, .008, EC_H + .02), SOMBRE)
pieces.append(cad)

# menton : fente à disquette, grilles de haut-parleur en fentes, bouton
pieces.append(boite("fente", (0, FACE_Y - .001, .093), (.11, .006, .007), SOMBRE))
for c in (-1, 1):
    for k in range(4):
        pieces.append(boite(f"grille_{c}_{k}", (c * (.15 - k * .012), FACE_Y - .001, .093), (.005, .006, .028), SOMBRE))
pieces.append(cylindre("bouton", (.175, FACE_Y - .004, .093), .009, .01, VERRE, 6, 'Y'))

# 2. Coque verte translucide : elle entoure la façade puis plonge vers l'arrière en forme d'œuf
ANNEAUX = [
    (-.218, .47, .458, .241, .06),
    (-.19, .482, .464, .244, .066),
    (-.08, .472, .44, .232, .075),
    ( .03, .43, .38, .202, .08),
    ( .13, .34, .29, .157, .08),
    ( .20, .22, .17, .097, .06),
    ( .228, .12, .085, .0545, .035),
]
pieces.append(loft("coque_verte", ANNEAUX, VERRE, seg=2, cap_av=False))

# partie basse crème : même forme un peu plus grande, coupée à l'horizontale
jupe = loft("jupe", [(y, w + .008, h + .008, zc, r + .004) for (y, w, h, zc, r) in ANNEAUX], COQUE, seg=2)
coupe = boite("_coupe", (0, 0, .07), (1, 1, .14), COQUE)
bo = jupe.modifiers.new("coupe", 'BOOLEAN'); bo.object = coupe; bo.operation = 'INTERSECT'; bo.solver = 'EXACT'
bpy.context.view_layer.objects.active = jupe; bpy.ops.object.modifier_apply(modifier="coupe")
bpy.data.objects.remove(coupe)
bm = bmesh.new(); bm.from_mesh(jupe.data)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y < -.205 and f.normal.y < -.9], context='FACES')
bm.to_mesh(jupe.data); bm.free()
pieces.append(jupe)

# 3. Tube cathodique crème, visible à travers la coque
pieces.append(loft("tube", [
    (-.17, .36, .30, .26, .03),
    (-.02, .32, .26, .24, .05),
    ( .14, .15, .13, .17, .05),
], COQUE, seg=1))

# fentes d'aération sur le dessus arrière
def dessus(y):
    for (y0, _, h0, z0, _r), (y1, _, h1, z1, _r2) in zip(ANNEAUX, ANNEAUX[1:]):
        if y0 <= y <= y1:
            t = (y - y0) / (y1 - y0); return (z0 + h0 / 2) * (1 - t) + (z1 + h1 / 2) * t
for k in range(5):
    y = -.02 + k * .03
    pieces.append(boite(f"aeration_{k}", (0, y, dessus(y) - .001), (.18 - k * .015, .009, .006), SOMBRE))

# 4. Pieds
for x, y in ((-.17, -.17), (.17, -.17), (-.12, .15), (.12, .15)):
    pieces.append(cylindre("pied", (x, y, .006), .012, .012, COQUE, 6))

# 5. Clavier : plaque verte en biseau (plus épaisse derrière) et touches crème
pieces.append(loft("clavier", [
    (-.405, .37, .012, .008, .004),
    (-.275, .37, .026, .015, .006),
], VERRE, seg=1))
bm = bmesh.new()
def touche(cx, cy, w):
    t = bmesh.ops.create_cube(bm, size=1)["verts"]
    for v in t: v.co = Vector((v.co.x * w + cx, v.co.y * .021 + cy, v.co.z * .009 + .014 + (cy + .405) / .13 * .014 + .0025))
for row in range(4):
    for i in range(12):
        touche(-.16 + i * .029, -.296 - row * .027, .022)
touche(0, -.296 - 4 * .027 + .004, .15)            # barre d'espace
objet("touches", bm, COQUE)
pieces.append(bpy.data.objects["touches"])

# 6. Souris : galet facetté vert, câble jusqu'au clavier
souris = loft("souris", [
    (-.39, .034, .014, .011, .012),
    (-.365, .056, .026, .016, .02),
    (-.315, .052, .022, .014, .018),
    (-.295, .03, .01, .009, .008),
], VERRE, seg=2)
pieces.append(souris)
pieces.append(boite("clic", (.26, -.355, .03), (.002, .03, .004), SOMBRE))
for o in (souris, bpy.data.objects["clic"]):
    o.location.x += .26 if o is souris else 0

cu = bpy.data.curves.new("cable", 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .0025; cu.bevel_resolution = 1
sp = cu.splines.new('BEZIER'); sp.bezier_points.add(2)
for p, co in zip(sp.bezier_points, [(.26, -.29, .01), (.24, -.22, .004), (.17, -.27, .02)]):
    p.co = co; p.handle_left_type = p.handle_right_type = 'AUTO'
cu.resolution_u = 4
cab = bpy.data.objects.new("cable", cu); scn.collection.objects.link(cab); cu.materials.append(SOMBRE)

# Tout regrouper sous un nœud racine nommé
racine = bpy.data.objects.new("ORDINATEUR", None); scn.collection.objects.link(racine)
for o in list(scn.collection.objects):
    if o is not racine: o.parent = racine

tris = 0
dg = bpy.context.evaluated_depsgraph_get()
for o in scn.objects:
    if o.type in ('MESH', 'CURVE'):
        me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); tris += len(me.loop_triangles)
print(f"[ordi] objets {len([o for o in scn.objects if o.type in ('MESH','CURVE')])}, triangles {tris}")

if BLEND: bpy.ops.wm.save_as_mainfile(filepath=BLEND)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_yup=True,
                          export_normals=True, export_texcoords=False, export_cameras=False, export_lights=False)
print("[ordi] export", OUT)
