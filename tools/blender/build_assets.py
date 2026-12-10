"""FASHIONVERSE — Blender asset builder (Blender 5.x / bpy).

Builds original, procedurally-authored GLB assets for the game. Every asset is generated from
this script — no third-party meshes — so provenance is this file (MIT, same as the project).

Run:  python tools/blender/build_assets.py           (with `pip install bpy`), or
      blender -b -P tools/blender/build_assets.py

Coordinate convention: helpers take THREE.js coordinates (Y up, +Z forward) and convert to
Blender (Z up). The glTF exporter converts back, so numbers below match the game's rig.
Material names are a contract with src/assets.js (see docs/ASSET_PIPELINE.md):
  skin  -> player's skin material        nail   -> player's nail colour
  fabric-> the item's colour + material  metal  -> hardware (gold/silver by item params)
  sole  -> dark rubber/leather sole      lining -> pale inner lining
"""
import math
import os
import sys

import bpy
import bmesh
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'models')
os.makedirs(OUT, exist_ok=True)


def P(x, y, z):
    """THREE (x, y, z) -> Blender (x, -z, y)."""
    return Vector((x, -z, y))


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color=(0.8, 0.8, 0.8, 1), rough=0.6, metal=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = color
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    return m


def obj_from_bm(name, bm, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    return ob


def apply_modifiers(ob):
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects:
        o.select_set(False)
    ob.select_set(True)
    for m in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


def export(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=False, export_apply=True,
                              export_materials='EXPORT', export_yup=True, export_texcoords=True,
                              export_normals=True, export_extras=False)
    tris = sum(len(o.data.loop_triangles) for o in bpy.data.objects if o.type == 'MESH'
               and (o.data.calc_loop_triangles() or True))
    print(f'wrote {os.path.relpath(path)}  {os.path.getsize(path)} bytes  ~{tris} tris')


# ---------------------------------------------------------------------------------------------
# 1. Hand (left; the game mirrors it for the right). Wrist at origin, fingers along -Y,
#    thumb toward +Z, palm faces -X. Built with a Skin modifier over a finger skeleton.
# ---------------------------------------------------------------------------------------------
def build_hand():
    reset()
    skin = material('skin', (0.78, 0.55, 0.42, 1), 0.5)
    nail = material('nail', (0.9, 0.7, 0.68, 1), 0.25)
    bm = bmesh.new()
    rad = []

    def v(x, y, z, r):
        vert = bm.verts.new(P(x, y, z))
        rad.append(r)
        return vert

    def chain(points):
        vs = [v(*p) for p in points]
        for a, b in zip(vs, vs[1:]):
            bm.edges.new((a, b))
        return vs

    w0 = v(0, 0.004, 0, 0.019)
    p1 = v(0, -0.028, 0.002, 0.026)
    p2 = v(0, -0.056, 0.002, 0.027)
    bm.edges.new((w0, p1)); bm.edges.new((p1, p2))
    tips = []
    # (z offset, length, base radius): index, middle, ring, pinky
    for z, ln, r in [(0.0175, 0.050, 0.0068), (0.0058, 0.055, 0.0071), (-0.0058, 0.051, 0.0067), (-0.0170, 0.041, 0.0060)]:
        k = v(0, -0.073, z * 1.05, r * 1.08)
        bm.edges.new((p2, k))
        pts = [(-0.004 - 0.002 * t * t, -0.073 - ln * t, z * (1 + 0.08 * t)) for t in (0.36, 0.7, 1.0)]
        prev = k
        for i, (x, y, zz) in enumerate(pts):
            vert = v(x, y, zz, r * (0.98 - 0.12 * i))
            bm.edges.new((prev, vert)); prev = vert
        tips.append((pts[-1], r * 0.74))
    thumb = [(-0.004, -0.012, 0.016, 0.0105), (-0.009, -0.033, 0.033, 0.0095), (-0.013, -0.052, 0.041, 0.0082), (-0.016, -0.068, 0.045, 0.0072)]
    prev = p1
    for x, y, z, r in thumb:
        vert = v(x, y, z, r)
        bm.edges.new((prev, vert)); prev = vert
    tips.append(((thumb[-1][0], thumb[-1][1], thumb[-1][2]), 0.0068))

    ob = obj_from_bm('hand', bm, skin)
    ob.modifiers.new('skin', 'SKIN')
    for i, r in enumerate(rad):
        ob.data.skin_vertices[0].data[i].radius = (r, r)
    ob.data.skin_vertices[0].data[0].use_root = True
    sub = ob.modifiers.new('sub', 'SUBSURF'); sub.levels = 2
    apply_modifiers(ob)
    # Flatten the palm (three X = blender X) and round the back of the hand.
    for vert in ob.data.vertices:
        y3 = vert.co.z
        if -0.078 < y3 < 0.004:
            t = min(1.0, (min(-y3, y3 + 0.078)) / 0.012)
            vert.co.x *= 1 - 0.4 * t
    for p in ob.data.polygons:
        p.use_smooth = True
    dec = ob.modifiers.new('dec', 'DECIMATE'); dec.ratio = 0.45
    apply_modifiers(ob)

    # Nails: thin rounded caps on the back (+X) of each fingertip.
    for i, ((x, y, z), r) in enumerate(tips):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=1)
        n = bpy.context.active_object
        n.name = f'nail{i}'
        n.scale = (0.0016, r * 0.95, r * 1.45)  # blender (x, y=three -z width, z=three y length)
        n.location = P(x + r * 0.78, y + r * 0.45, z)
        n.data.materials.append(nail)
        for p in n.data.polygons:
            p.use_smooth = True
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    export(os.path.join(OUT, 'hand.glb'))


# ---------------------------------------------------------------------------------------------
# 2. Quilted mini bag with chain handle, held in the right hand (hand bone space).
# ---------------------------------------------------------------------------------------------
def build_bag():
    reset()
    fabric = material('fabric', (0.1, 0.1, 0.1, 1), 0.45)
    metal = material('metal', (0.85, 0.68, 0.35, 1), 0.25, 1.0)
    W, H, D = 0.19, 0.125, 0.052   # width (three z), height (y), depth (x)
    top, cx = -0.175, 0.0

    def quilt_box(name, w, h, d, y0, puff, flap=False):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=Vector((d, w, h)), verts=bm.verts)  # blender x=depth, y=width, z=height
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=9, use_grid_fill=True)
        cell = 0.032
        for vert in bm.verts:
            bx, by, bz = vert.co
            u, vv = (by + bz) / cell, (by - bz) / cell
            q = abs(math.sin(math.pi * u)) * abs(math.sin(math.pi * vv))
            edge = min(1.0, (w / 2 - abs(by)) / 0.012, (h / 2 - abs(bz)) / 0.012)
            if abs(bx) > d / 2 - 1e-4:
                vert.co.x += math.copysign(puff * q * max(0.0, edge), bx)
            # soften the box: pull corners in a little
            vert.co.x *= 1 - 0.12 * (abs(by) / (w / 2)) ** 4
        bmesh.ops.translate(bm, vec=P(cx, y0 - h / 2, 0) - Vector((0, 0, 0)), verts=bm.verts)
        return obj_from_bm(name, bm, fabric)

    quilt_box('bag_body', W, H, D, top, 0.0035)
    # Flap over the +X face, top 62%: a thin quilted panel
    flap_h = H * 0.62
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=18, y_segments=10, size=0.5)
    for vert in bm.verts:
        gy, gz = vert.co.x * W, vert.co.y * flap_h  # grid x -> width, grid y -> height
        u, vv = (gy + gz) / 0.032, (gy - gz) / 0.032
        q = abs(math.sin(math.pi * u)) * abs(math.sin(math.pi * vv))
        vert.co = Vector((D / 2 + 0.003 + 0.0035 * q, gy, top - flap_h / 2 + gz))
    for f in bm.faces:
        if f.normal.x < 0:
            f.normal_flip()
    flap = obj_from_bm('bag_flap', bm, fabric)
    sol = flap.modifiers.new('sol', 'SOLIDIFY'); sol.thickness = 0.0025
    apply_modifiers(flap)
    # Turn-lock clasp (original geometric design: rounded rectangle plate + bar)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.011, depth=0.004, location=P(D / 2 + 0.008, top - flap_h + 0.004, 0), rotation=(0, math.pi / 2, 0))
    c = bpy.context.active_object; c.scale = (1, 1.35, 1); c.data.materials.append(metal)
    bpy.ops.mesh.primitive_cube_add(size=1, location=P(D / 2 + 0.011, top - flap_h + 0.004, 0))
    b = bpy.context.active_object; b.scale = (0.004, 0.016, 0.004); b.data.materials.append(metal)
    # Chain handle: alternating links from the grip to both top corners
    grip = P(0.0, -0.075, 0.0)
    for side in (1, -1):
        end = P(cx, top + 0.004, side * (W / 2 - 0.02))
        n = 13
        for i in range(n):
            t = (i + 0.5) / n
            pos = grip.lerp(end, t)
            bpy.ops.mesh.primitive_torus_add(major_radius=0.0062, minor_radius=0.0016, major_segments=10, minor_segments=5, location=pos)
            link = bpy.context.active_object
            d = (end - grip).normalized()
            link.rotation_mode = 'QUATERNION'
            q = Vector((0, 0, 1)).rotation_difference(d)
            link.rotation_quaternion = q
            link.rotation_mode = 'XYZ'
            link.rotation_euler.rotate_axis('Z', (math.pi / 2) * (i % 2))
            link.data.materials.append(metal)
    # Join metal parts to keep draw calls low
    bpy.ops.object.select_all(action='DESELECT')
    metals = [o for o in bpy.data.objects if o.type == 'MESH' and o.data.materials and o.data.materials[0].name == 'metal']
    for o in metals:
        o.select_set(True)
    bpy.context.view_layer.objects.active = metals[0]
    bpy.ops.object.join()
    bpy.ops.object.select_all(action='DESELECT')
    fab = [o for o in bpy.data.objects if o.type == 'MESH' and o.data.materials and o.data.materials[0].name == 'fabric']
    for o in fab:
        o.select_set(True)
    bpy.context.view_layer.objects.active = fab[0]
    bpy.ops.object.join()
    export(os.path.join(OUT, 'bag_quilted.glb'))


# ---------------------------------------------------------------------------------------------
# 3. Pointed stiletto pump (left; mirrored for right) in FOOT bone space.
#    The game pitches the foot toe-down by solve_pitch(LIFT) and lifts the hips by LIFT.
# ---------------------------------------------------------------------------------------------
LIFT, TOE_Z, FOOT_Y = 0.065, 0.185, -0.044


def solve_pitch(lift):
    """Angle a so the toe tip touches the ground: -FOOT_Y... must match src/clothing.js heelPitch()."""
    lo, hi = 0.0, 1.2
    for _ in range(60):
        a = (lo + hi) / 2
        y = FOOT_Y * math.cos(a) - TOE_Z * math.sin(a)
        if y > -(0.04 + lift):
            lo = a
        else:
            hi = a
    return (lo + hi) / 2


def build_pump():
    reset()
    fabric = material('fabric', (0.1, 0.1, 0.1, 1), 0.4)
    sole = material('sole', (0.05, 0.04, 0.04, 1), 0.6)
    lining = material('lining', (0.85, 0.76, 0.7, 1), 0.8)

    def half_w(z):  # sole half-width along the foot
        pts = [(-0.035, 0.019), (-0.02, 0.025), (0.03, 0.026), (0.1, 0.033), (0.135, 0.031), (0.165, 0.018), (TOE_Z, 0.002)]
        for (z0, w0), (z1, w1) in zip(pts, pts[1:]):
            if z <= z1:
                t = (z - z0) / (z1 - z0)
                return w0 + (w1 - w0) * (t * t * (3 - 2 * t))
        return 0.002

    def height(z):  # upper height above the sole along the foot
        if z < 0.0:
            return 0.044 - 0.010 * (z + 0.035) / 0.035
        if z < 0.085:
            return 0.034 - 0.012 * z / 0.085
        t = (z - 0.085) / (TOE_Z - 0.085)
        return 0.036 * (1 - t) ** 1.3 + 0.002

    def open_angle(z):  # half-angle of the cross-section arc: pi/2 = open sides, pi = closed toe box
        t = max(0.0, min(1.0, (z - 0.06) / 0.06))
        t = t * t * (3 - 2 * t)
        return math.pi * (0.56 + 0.44 * t)

    NZ, NT = 30, 18
    bm = bmesh.new()
    rows = []
    for i in range(NZ + 1):
        z = -0.035 + (TOE_Z - 0.0005 + 0.035) * (i / NZ) ** 0.95
        w, h, A = half_w(z), height(z), open_angle(z)
        row = []
        for j in range(NT + 1):
            th = -A + 2 * A * j / NT
            x = w * math.sin(th) * (1.06 if abs(th) > math.pi / 2 else 1.0)
            y = FOOT_Y + h * (1 - math.cos(th)) / (1 - math.cos(A))
            # round the heel cup
            zz = z - (0.006 * (1 - math.cos(th)) / 2 if z < -0.02 else 0)
            row.append(bm.verts.new(P(x * (1 - (0.0 if i else 0.3)), y, zz)))
        rows.append(row)
    for i in range(NZ):
        for j in range(NT):
            bm.faces.new((rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    upper = obj_from_bm('pump_upper', bm, fabric)
    upper.data.materials.append(lining)
    sol = upper.modifiers.new('sol', 'SOLIDIFY'); sol.thickness = 0.0022; sol.material_offset = 1; sol.offset = 1
    apply_modifiers(upper)

    # Outsole: outline plate under the foot
    bm = bmesh.new()
    ring = []
    for k in range(64):
        s = k / 64
        if s < 0.5:
            z = -0.035 + (TOE_Z + 0.035) * (s * 2); x = half_w(z) + 0.0015
        else:
            z = TOE_Z - (TOE_Z + 0.035) * ((s - 0.5) * 2); x = -(half_w(z) + 0.0015)
        ring.append(bm.verts.new(P(x, FOOT_Y - 0.0005, z)))
    f = bm.faces.new(ring)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=Vector((0, 0, -0.0045)), verts=[e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj_from_bm('pump_sole', bm, sole, smooth=False)

    # Stiletto: tapered column, vertical in WORLD space once the foot is pitched.
    a = solve_pitch(LIFT)
    S = Vector((0.0, FOOT_Y - 0.004, -0.018))
    yw = S.y * math.cos(a) - S.z * math.sin(a)
    L = yw + (0.04 + LIFT)
    d = Vector((0.0, -math.cos(a), math.sin(a)))
    bm = bmesh.new()
    seg = 16
    rings = []
    for k, (t, r) in enumerate([(0.0, 0.0105), (0.25, 0.0062), (0.85, 0.0034), (1.0, 0.0034)]):
        c = S + d * (L * t)
        rr = []
        for s in range(seg):
            ang = 2 * math.pi * s / seg
            rr.append(bm.verts.new(P(c.x + r * math.cos(ang), c.y, c.z + r * 1.25 * math.sin(ang))))
        rings.append(rr)
    for r0, r1 in zip(rings, rings[1:]):
        for s in range(seg):
            bm.faces.new((r0[s], r0[(s + 1) % seg], r1[(s + 1) % seg], r1[s]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj_from_bm('pump_heel', bm, fabric)
    # heel tip cap
    c = S + d * L
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.0042, depth=0.004, location=P(c.x, c.y + 0.002, c.z))
    tip = bpy.context.active_object; tip.data.materials.append(sole)
    print(f'pump: lift={LIFT} pitch={a:.4f} rad heel={L:.4f} m')
    export(os.path.join(OUT, 'pump_stiletto.glb'))


if __name__ == '__main__':
    which = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['hand', 'bag', 'pump']
    for w in which:
        {'hand': build_hand, 'bag': build_bag, 'pump': build_pump}[w]()
