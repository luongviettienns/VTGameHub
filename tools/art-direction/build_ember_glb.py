"""Build seamless welded-quad SubSurf skinned 3D character rig (zero doll joints),
9 NLA skeletal card-playing animations (analytic 2-bone IK), and optimized Room A tabletop GLB + base64 JS.

Usage:
  blender -b --factory-startup --python-exit-code 1 -P tools/art-direction/build_ember_glb.py -- [critique|export|game|all]
"""
import base64
import math
import random
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

ROOT = Path(__file__).resolve().parents[2]
BUILD = ROOT / "build"
BUILD.mkdir(exist_ok=True)
EMBER = ROOT / "games" / "ember"
ART_OUT = ROOT / "docs" / "art"
ART_OUT.mkdir(parents=True, exist_ok=True)

args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
MODE = args[0] if args else "all"
pi, sin, cos = math.pi, math.sin, math.cos
rng = random.Random(9347)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.render.fps = 30
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "CUDA"
    prefs.get_devices_for_type("CUDA")
    if any(d.type == "CUDA" for d in prefs.devices):
        for d in prefs.devices:
            d.use = d.type == "CUDA"
        scene.cycles.device = "GPU"
except Exception:
    pass
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.cycles.diffuse_bounces = 2
scene.cycles.glossy_bounces = 2
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.world = bpy.data.worlds.new("Night")
scene.world.color = (0.013, 0.024, 0.06)


def rgb(hex_code):
    return tuple((int(hex_code[i : i + 2], 16) / 255.0) ** 2.2 for i in (0, 2, 4))


def mat(name, shade, rough=0.55, metal=0.0, glow=0.0, coat=0.0, sheen=0.0, sss=0.0):
    m = bpy.data.materials.new(name)
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    c = rgb(shade)
    bsdf.inputs["Base Color"].default_value = (*c, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if coat and "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = 0.16
    if sheen and "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = sheen
        bsdf.inputs["Sheen Roughness"].default_value = 0.45
    if sss and "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = sss
        bsdf.inputs["Subsurface Scale"].default_value = 0.012
    if glow:
        bsdf.inputs["Emission Color"].default_value = (*c, 1.0)
        bsdf.inputs["Emission Strength"].default_value = glow
    return m


# Shared materials
M_SWEATER = mat("CharSweaterMat", "FFFFFF", 0.78, sheen=0.55)
M_SKIN = mat("CharSkinMat", "F2D5BE", 0.46, sss=0.28)
M_HAIR = mat("CharHairMat", "34211A", 0.38, coat=0.18)
M_COLLAR = mat("CharCollarMat", "F0DEC0", 0.68, sheen=0.35)
M_TWILL = mat("CharTwillMat", "292733", 0.84, sheen=0.35)
M_SHOE = mat("CharShoeMat", "2C1D18", 0.38, coat=0.25)
M_EYE_W = mat("EyeWhite", "F8F2E4", 0.18, coat=0.8)
M_IRIS = mat("EyeIris", "3A251B", 0.12, coat=0.9)
M_PUPIL = mat("EyePupil", "120D0D", 0.08, coat=1.0)
M_SPEC = mat("EyeSpec", "FFFFFF", 0.05, glow=1.6)
M_LIP = mat("CharLip", "B66A5A", 0.48)
M_GLASSES = mat("GlassesMat", "1F1B1E", 0.25, metal=0.75)
M_GOLD = mat("BrassGold", "E5BA6E", 0.28, metal=0.82, coat=0.25)
M_CARD_BACK = mat("CardBackPreview", "7A241A", 0.36, coat=0.32)

M_WOOD = mat("RoomWalnut", "71412B", 0.30, coat=0.32)
M_DARK = mat("RoomWenge", "3F2620", 0.36, coat=0.22)
M_BLACK = mat("RoomIron", "211D20", 0.42, metal=0.52)
M_WALL = mat("RoomWall", "24413E", 0.82)
M_FELT = mat("TableFelt", "165546", 0.86, sheen=0.55)
M_LEATHER = mat("ChairLeather", "214740", 0.44, sheen=0.30)
M_IVORY = mat("RoomIvory", "F4DDB8", 0.32, coat=0.35)
M_LAMP = mat("LampGlass", "FFCA80", 0.34, glow=3.8)
M_HOT = mat("FlameHot", "FFC463", glow=14.0)
M_FLAME = mat("FlameOrange", "FF621B", glow=6.5)
M_STONES = [mat(f"Stone{i}", s, 0.82) for i, s in enumerate(["695D53", "897569", "70625B", "877E6F"])]
M_BOOKS = [mat(f"Book{i}", s, 0.65) for i, s in enumerate(["763331", "35666B", "633E2D", "444654", "B07442", "2B3F39", "A59171"])]
M_SKY = mat("WindowSky", "2F598E", glow=0.9)
M_TOWER = mat("WindowTower", "162740", glow=0.45)
M_DUSK = mat("WindowLights", "FEB85E", glow=2.4)
M_CAT = mat("GingerCat", "E8823A", 0.58, sheen=0.45)
M_CAT_CREAM = mat("CatCream", "F5D7AA", 0.64, sheen=0.4)
M_CAT_NOSE = mat("CatNose", "D96C6C", 0.4)


def link_obj(name, data, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, material=None):
    o = bpy.data.objects.new(name, data)
    scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    o.parent = parent
    if material and hasattr(data, "materials"):
        data.materials.append(material)
    return o


def apply_subsurf(o, levels=2):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    mod = o.modifiers.new("SubSurf", "SUBSURF")
    mod.levels = levels
    mod.render_levels = levels
    bpy.ops.object.modifier_apply(modifier=mod.name)
    for poly in o.data.polygons:
        poly.use_smooth = True
    return o


def geo(verts, faces, loc, material, parent=None, rot=(0, 0, 0), bevel=0.0, bevel_seg=2, smooth=False, name=None):
    mesh = bpy.data.meshes.new(name or material.name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    o = link_obj(name or material.name, mesh, loc, rot, parent, material)
    if smooth:
        for poly in mesh.polygons:
            poly.use_smooth = True
    if bevel > 0:
        b = o.modifiers.new("Bevel", "BEVEL")
        b.width, b.segments = bevel, bevel_seg
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=b.name)
    return o


def block(loc, dims, material, parent=None, r=0.0, seg=2, rot=(0, 0, 0), name=None):
    a, b, c = (d / 2.0 for d in dims)
    verts = [(x, y, z) for z in (-c, c) for x, y in ((-a, -b), (a, -b), (a, b), (-a, b))]
    faces = [(3, 2, 1, 0), (4, 5, 6, 7)] + [(i, (i + 1) % 4, (i + 1) % 4 + 4, i + 4) for i in range(4)]
    return geo(verts, faces, loc, material, parent, rot, r, seg, False, name)


def profile(loc, levels, material, parent=None, n=28, rot=(0, 0, 0), name=None):
    verts, faces = [], []
    for row in levels:
        z, rx = row[:2]
        ry, x, y = (list(row[2:]) + [0, 0, 0])[:3]
        for i in range(n):
            a = 2 * pi * i / n
            verts.append((x + rx * cos(a), y + (ry or rx) * sin(a), z))
    for j in range(len(levels) - 1):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            faces.append((a, b, b + n, a + n))
    faces += [tuple(reversed(range(n))), tuple(range(len(verts) - n, len(verts)))]
    return geo(verts, faces, loc, material, parent, rot, smooth=True, name=name)


def disc(loc, radius, h, material, parent=None, n=32, rot=(0, 0, 0), name=None):
    e = min(h / 5.0, radius / 14.0, 0.005)
    return profile(loc, [(-h / 2, radius - e), (-h / 2 + e, radius), (h / 2 - e, radius), (h / 2, radius - e)], material, parent, n, rot, name)


def tube_line(points, thick, material, parent=None, closed=False, name="Trim"):
    c = bpy.data.curves.new(name, "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution = "3D", thick, 1
    sp = c.splines.new("POLY")
    sp.points.add(len(points) - 1)
    for p, xyz in zip(sp.points, points):
        p.co = (*xyz, 1)
    sp.use_cyclic_u = closed
    o = link_obj(name, c, (0, 0, 0), (0, 0, 0), parent, material)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH")
    return bpy.context.active_object


# ==============================================================================
# 1. SEAMLESS WELDED-QUAD SUBSURF CHARACTER (ZERO DOLL JOINTS)
# ==============================================================================
def build_quad_sweater():
    """Build ONE continuous quad mesh: torso -> shoulders -> upper arms -> elbows -> forearms (SubSurf x2)."""
    bm = bmesh.new()
    angles = [0, pi / 4, pi / 2, 3 * pi / 4, pi, 5 * pi / 4, 3 * pi / 2, 7 * pi / 4]
    rings_spec = [
        (0.495, 0.172, 0.136),
        (0.585, 0.168, 0.132),
        (0.680, 0.162, 0.128),
        (0.775, 0.180, 0.138),
        (0.865, 0.196, 0.140),
        (0.955, 0.186, 0.118),
        (0.995, 0.115, 0.095),
        (1.015, 0.072, 0.068),
    ]
    rings = []
    for z, rx, ry in rings_spec:
        rings.append([bm.verts.new((rx * cos(a), ry * sin(a), z)) for a in angles])
    for j in range(len(rings) - 1):
        for i in range(8):
            ni = (i + 1) % 8
            bm.faces.new((rings[j][i], rings[j][ni], rings[j + 1][ni], rings[j + 1][i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])

    bm.faces.ensure_lookup_table()
    for s, side_idx in ((1, (7, 0)), (-1, (3, 4))):
        v_r4 = [rings[4][side_idx[0]], rings[4][side_idx[1]], rings[4][(side_idx[1] + 1) % 8]]
        v_r5 = [rings[5][side_idx[0]], rings[5][side_idx[1]], rings[5][(side_idx[1] + 1) % 8]]
        target_verts = set(v_r4 + v_r5)
        sh_faces = [f for f in bm.faces if set(f.verts).issubset(target_verts)]
        shared_edges = [e for e in sh_faces[0].edges if e in sh_faces[1].edges]
        bmesh.ops.dissolve_edges(bm, edges=shared_edges)
        bm.faces.ensure_lookup_table()
        socket = [f for f in bm.faces if set(f.verts) == target_verts][0]
        ring_v = sorted(list(socket.verts), key=lambda v: math.atan2(v.co.z - 0.91, s * v.co.y))
        bm.faces.remove(socket)
        stations = [
            (0.220, 0.068, 0.065),
            (0.285, 0.061, 0.060),
            (0.365, 0.056, 0.056),
            (0.415, 0.053, 0.053),
            (0.445, 0.052, 0.052),
            (0.475, 0.051, 0.051),
            (0.545, 0.048, 0.047),
            (0.615, 0.044, 0.042),
            (0.665, 0.042, 0.039),
            (0.668, 0.030, 0.027),
        ]
        prev_ring = ring_v
        for x_abs, ry, rz in stations:
            new_ring = []
            for k in range(6):
                ang = -pi + (k + 0.5) * (2 * pi / 6)
                vy = s * ry * cos(ang)
                vz = 0.915 + rz * sin(ang)
                new_ring.append(bm.verts.new((s * x_abs, vy, vz)))
            best_shift = min(
                range(6),
                key=lambda sh: sum((prev_ring[k].co - new_ring[(k + sh) % 6].co).length for k in range(6)),
            )
            new_ring = [new_ring[(k + best_shift) % 6] for k in range(6)]
            for k in range(6):
                nk = (k + 1) % 6
                bm.faces.new((prev_ring[k], prev_ring[nk], new_ring[nk], new_ring[k]))
            prev_ring = new_ring
        bm.faces.new(prev_ring)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("CharSweater")
    bm.to_mesh(mesh)
    bm.free()
    o = link_obj("CharSweater", mesh, material=M_SWEATER)
    apply_subsurf(o, levels=2)
    return o


def build_quad_hand(s, side):
    """Build ONE continuous welded quad hand (wrist -> palm -> 4 webbed fingers + thumb, SubSurf x2)."""
    bm = bmesh.new()
    xs = [s * 0.658, s * 0.696, s * 0.732, s * 0.764]
    ys_by_x = [
        [0.028, 0.014, 0.0, -0.014, -0.028],
        [0.037, 0.018, 0.0, -0.018, -0.035],
        [0.041, 0.020, 0.0, -0.020, -0.038],
        [0.038, 0.019, 0.0, -0.019, -0.035],
    ]
    zs_by_x = [
        (0.903, 0.927),
        (0.903, 0.929),
        (0.905, 0.928),
        (0.908, 0.926),
    ]
    grid = []
    for ix, x in enumerate(xs):
        zb, zt = zs_by_x[ix]
        row = []
        for iy, y in enumerate(ys_by_x[ix]):
            edge_pinch = 0.0025 if iy in (0, 4) else 0.0
            row.append((bm.verts.new((x, y, zb + edge_pinch)), bm.verts.new((x, y, zt - edge_pinch))))
        grid.append(row)

    for ix in range(3):
        for iy in range(4):
            bm.faces.new((grid[ix][iy][1], grid[ix + 1][iy][1], grid[ix + 1][iy + 1][1], grid[ix][iy + 1][1]))
            bm.faces.new((grid[ix][iy][0], grid[ix][iy + 1][0], grid[ix + 1][iy + 1][0], grid[ix + 1][iy][0]))
    thumb_face = None
    for ix in range(3):
        f_ant = bm.faces.new((grid[ix][0][0], grid[ix + 1][0][0], grid[ix + 1][0][1], grid[ix][0][1]))
        if ix == 1:
            thumb_face = f_ant
        bm.faces.new((grid[ix][4][1], grid[ix + 1][4][1], grid[ix + 1][4][0], grid[ix][4][0]))
    for iy in range(4):
        bm.faces.new((grid[0][iy][0], grid[0][iy][1], grid[0][iy + 1][1], grid[0][iy + 1][0]))

    finger_lens = [
        (0.034, 0.022, 0.016),
        (0.038, 0.024, 0.017),
        (0.035, 0.022, 0.016),
        (0.028, 0.018, 0.014),
    ]
    knuckle_faces = [
        bm.faces.new((grid[3][iy][0], grid[3][iy + 1][0], grid[3][iy + 1][1], grid[3][iy][1]))
        for iy in range(4)
    ]

    def extrude_digit(base_face, dir_vec, segs, inset_amt=0.0014):
        if inset_amt > 0:
            bmesh.ops.inset_individual(bm, faces=[base_face], thickness=inset_amt, depth=0.002)
        cur = base_face
        d = Vector(dir_vec).normalized()
        for step_len, scale_f in segs:
            res = bmesh.ops.extrude_discrete_faces(bm, faces=[cur])
            nf = res["faces"][0]
            center = nf.calc_center_median()
            for v in nf.verts:
                v.co = center + (v.co - center) * scale_f + d * step_len
            cur = nf

    for iy, (l1, l2, l3) in enumerate(finger_lens):
        extrude_digit(
            knuckle_faces[iy],
            (s, 0.0, -0.02),
            [
                (l1 * 0.5, 0.96),
                (l1 * 0.5, 0.94),
                (l2 * 0.5, 0.93),
                (l2 * 0.5, 0.92),
                (l3 * 0.55, 0.88),
                (l3 * 0.45, 0.62),
            ],
            inset_amt=0.0016,
        )

    extrude_digit(
        thumb_face,
        (s * 0.52, 0.72, -0.45),
        [
            (0.014, 0.95),
            (0.015, 0.92),
            (0.014, 0.88),
            (0.012, 0.72),
        ],
        inset_amt=0.0008,
    )

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(f"CharHand_{side}")
    bm.to_mesh(mesh)
    bm.free()
    o = link_obj(f"CharHand_{side}", mesh, material=M_SKIN)
    apply_subsurf(o, levels=1)
    return o


def soot_skin(head):
    """Bind a charcoal wash to the same vertices and bones as the clean face."""
    import numpy as np
    size = 512
    ash = head.copy()
    ash.data = head.data.copy()
    ash.name = "AshMask"
    scene.collection.objects.link(ash)
    uv = ash.data.uv_layers.new(name="SootUV")
    for loop in ash.data.loops:
        x, y, z = ash.data.vertices[loop.vertex_index].co
        uv.data[loop.index].uv = (0.5 + x/0.202, (z-0.95)/0.38)
    gen = np.random.default_rng(107)
    y,x = np.mgrid[0:size,0:size] / size
    z = y*.38+.95
    x = (x-.5)*.202
    def noise(cells):
        a = gen.random((cells+1,cells+1))
        i,j = np.mgrid[0:size,0:size]*cells/size
        f,g = i%1,j%1
        f,g = f*f*(3-2*f),g*g*(3-2*g)
        i,j = i.astype(int),j.astype(int)
        return ((1-f)*((1-g)*a[i,j]+g*a[i,j+1])+f*((1-g)*a[i+1,j]+g*a[i+1,j+1]))-.5
    grain = noise(11)*.4+noise(28)*.27+noise(77)*.25+noise(164)*.17+noise(512)*.21
    def spot(cx,cz,rx,rz,skew=0):
        return np.exp(-((x-cx)/rx)**2-((z-cz+(x-cx)*skew)/rz)**2)
    # Unburnt skin underneath the eyes and at the edges of the blast.
    face = spot(0,1.171,.105,.081)+.58*spot(-.047,1.163,.047,.022,-.42)+.55*spot(.048,1.155,.051,.018,.37)+.46*spot(-.012,1.232,.052,.03,-.5)
    for s in [-1,1]:
        face -= 1.5*spot(s*.033,1.186,.024,.013,s*.08)
    face -= .8*spot(0,1.119,.025,.009)
    mask=np.clip((face+grain-.43)*2.15,0,1)
    grains=gen.random((size,size))
    mask=np.maximum(mask,(grains>.974)*(face>.22)*.85)
    soot = np.clip(.175+noise(22)*.13+noise(87)*.13+noise(512)*.18,.06,.47)
    pixels=np.ones((size,size,4),dtype='float32')
    for c,factor in enumerate([.93,1.09,1.35]):
        pixels[:,:,c]=1-mask+mask*soot*factor
    image=bpy.data.images.new("Charcoal",width=size,height=size,alpha=False)
    image.pixels.foreach_set(pixels.ravel())
    image.pack()
    m=mat("AshSkin","FFFFFF",.93)
    nodes=m.node_tree.nodes
    tex=nodes.new("ShaderNodeTexImage")
    tex.image=image
    m.node_tree.links.new(tex.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])
    ash.data.materials.clear()
    ash.data.materials.append(m)


def build_burst():
    """Animated model in local seat coordinates. At 30 fps contact is frame 13."""
    root=link_obj("SootBurst",None)
    rnd=random.Random(17)
    embers=mat('HotEmber','FF7818',glow=2.3)
    hot=mat('FlareCore','FFDE5C',glow=3)
    rim=mat('FlareRim','FB490C',glow=1.3)
    smoke=[mat('Puff'+str(i),c,.95) for i,c in enumerate(['353142','494052','645661','87736D'])]
    # A softly scalloped low-poly puff, instanced across the bursts.
    def shape(name,m,bumpy):
        data=bpy.data.meshes.new(name)
        bm=bmesh.new()
        bmesh.ops.create_icosphere(bm,subdivisions=3 if bumpy else 1,radius=1)
        if bumpy:
            for v in bm.verts:
                x,y,z=v.co
                v.co*=.94+.085*sin(5*x+2*z)*cos(6*y)+.05*sin(7*z-3*x)
        bm.to_mesh(data)
        bm.free()
        for f in data.polygons:f.use_smooth=bumpy
        data.materials.append(m)
        return data
    puffs=[shape('PuffShape',m,True) for m in smoke]
    # Vary the silhouette of the jets: a broad hot base with a sharp, offset tip.
    flash=[shape('HotShape',m,True) for m in (hot,rim)]
    for mesh in flash:
        for v in mesh.vertices:
            x,y,z=v.co
            taper=max(.024, .78-1.02*z+.25*z*z)
            v.co=(x*taper+.15*z*z,y*taper,z)
        mesh.update()
    spark=shape('EmberShape',embers,False)
    def animate(obj,frames):
        obj.animation_data_create()
        action=bpy.data.actions.new('Blast_'+obj.name)
        obj.animation_data.action=action
        for f,pos,scale in frames:
            obj.location=pos
            obj.scale=scale
            obj.keyframe_insert('location',frame=f)
            obj.keyframe_insert('scale',frame=f)
        track=obj.animation_data.nla_tracks.new()
        track.name='PowderBurst'
        track.strips.new('PowderBurst',1,action)
        obj.animation_data.action=None
    tiny=(.00001,)*3
    # Bring the fuse up with the left palm before the shell disappears.
    charge=link_obj("FuseBomb",None,parent=root)
    shell=mat("Enamel","222036",.23,.32,coat=.6)
    levels=[(.067*sin(pi*i/20),.067*cos(pi*i/20)) for i in range(-9,10)]
    profile((0,0,0),levels,shell,charge,n=36,name="Shell")
    disc((0,0,.068),.021,.016,M_GOLD,charge,name="Cap")
    disc((0,0,.079),.015,.007,shell,charge,name="Plug")
    fuse=[(0,0,.08),(.002,.002,.093),(.011,.006,.103),(.026,.009,.107),(.038,.01,.105)]
    tube_line(fuse,.004,mat("Twine","D89358"),charge,name="Fuse")
    tube_line([(.038,.051,.022),(.031,.051,.032),(.019,.051,.039)],.0026,
              mat("Glint","C5DCF8",glow=.25),charge,name="Glint")
    for i in range(6):
        ray=link_obj("FuseRay"+str(i),spark,parent=charge)
        a=pi*i/3
        axis=Vector((cos(a),0,sin(a)))
        ray.rotation_euler=axis.to_track_quat('Z','Y').to_euler()
        animate(ray,[(f,Vector(fuse[-1])+axis*.006,(.003,.003,.012+.008*sin(i+2*f))) for f in range(1,15)])
    origin=Vector((-.053,.237,1.022))
    animate(charge,[(1,(-.112,.232,.997),(1,)*3),(11,origin,(1,)*3),
                    (13,origin,(1,)*3),(14,origin,tiny)])

    core=link_obj('FlashCore',shape('Core',hot,True),parent=root)
    animate(core,[(1,origin,tiny),(12,origin,tiny),(15,origin,(.143,)*3),
                  (18,origin,(.083,)*3),(21,origin,tiny)])
    for i in range(15):
        a=2*pi*i/15+.10*sin(i*1.31)
        axis=Vector((cos(a),rnd.uniform(-.35,.5),sin(a))).normalized()
        obj=link_obj('FlashRay%02d'%i,flash[i%2],parent=root)
        obj.rotation_euler=axis.to_track_quat('Z','Y').to_euler()
        reach=rnd.uniform(.14,.27)
        animate(obj,[(1,origin,tiny),(12,origin,tiny),(15,origin+axis*.126,(.072,.068,reach)),(19,origin+axis*.22,(.026,.03,reach*.52)),(22,origin+axis*.24,tiny)])
    for i in range(24):
        a=2*pi*i/24
        axis=Vector((cos(a),rnd.uniform(-.45,.55),sin(a)))
        vel=axis*rnd.uniform(.18,.36)
        size=rnd.uniform(.082,.155)
        obj=link_obj('Puff%02d'%i,puffs[i%4],parent=root)
        obj.rotation_euler=(a,2*a,a*.7)
        late=rnd.randint(0,7)
        frames=[(1,origin,tiny),(13+late,origin,tiny)]
        for f,travel,lift,s in [(19,.65,.03,.87),(25,1,.07,1),(32,1.17,.15,.77),(41,1.32,.265,.32),(50,1.36,.39,.0001)]:
            pos=origin+vel*travel+Vector((.028*sin(a+lift*12),0,lift))
            pos.z=max(.852,pos.z)
            frames.append((f+late,pos,(size*s,)*3))
        animate(obj,frames)
    for i in range(30):
        a=rnd.uniform(0,2*pi)
        vel=Vector((1.2*cos(a),rnd.uniform(-.3,.6),.58+1.19*sin(a)))
        obj=link_obj('Cinder%02d'%i,spark,parent=root)
        obj.rotation_euler=vel.to_track_quat('Z','Y').to_euler()
        frames=[(1,origin,tiny),(13,origin,tiny)]
        for f in [15,18,21,25,30,37]:
            t=(f-13)/30
            pos=origin+vel*t+Vector((0,0,-2.7*t*t))
            k=.009*(1-t/.8)
            frames.append((f,pos,(k,k,k*5.5) if pos.z>.76 and f<37 else tiny))
        animate(obj,frames)
    for i in range(5):
        obj=link_obj('Wisp%02d'%i,puffs[(i+1)%4],parent=root)
        base=Vector((.045,.006,1.286))
        f=34+4*i
        animate(obj,[(1,base,tiny),(f,base,tiny),(f+5,base+Vector((-.014,0,.045)),(.019,)*3),
                     (f+12,base+Vector((.016,0,.101)),(.029,)*3),(f+22,base+Vector((.049,0,.20)),tiny)])

def build_seamless_character():
    sweater_obj = build_quad_sweater()
    hand_l = build_quad_hand(-1, "L")
    hand_r = build_quad_hand(1, "R")

    head_obj = profile(
        (0, 0, 0),
        [
            (0.955, 0.068, 0.062),
            (1.015, 0.052, 0.050),
            (1.072, 0.056, 0.055),
            (1.088, 0.044, 0.062, 0, 0.030),
            (1.116, 0.064, 0.078, 0, 0.017),
            (1.158, 0.077, 0.089, 0, 0.008),
            (1.190, 0.082, 0.093, 0, 0.003),
            (1.224, 0.081, 0.097, 0, 0.0),
            (1.260, 0.076, 0.092, 0, -0.002),
            (1.288, 0.064, 0.070, 0, -0.002),
            (1.308, 0.040, 0.044, 0, -0.002),
            (1.316, 0.012, 0.015, 0, -0.002),
        ],
        M_SKIN,
        n=28,
        name="CharHead",
    )
    nose = profile((0, 0.090, 1.148), [(0, 0.010, 0.011), (0.007, 0.015, 0.021), (0.016, 0.012, 0.025), (0.032, 0.009, 0.018), (0.056, 0.006, 0.006)], M_SKIN, n=14, name="_Nose")
    ears = [profile((s * 0.078, 0.002, 1.142), [(0, 0.009), (0.018, 0.014, 0.016), (0.046, 0.015, 0.018), (0.060, 0.005)], M_SKIN, n=14, name=f"_Ear{s}") for s in (-1, 1)]
    bpy.ops.object.select_all(action="DESELECT")
    for o in [head_obj, nose] + ears:
        o.select_set(True)
    bpy.context.view_layer.objects.active = head_obj
    bpy.ops.object.join()

    leg_parts = []
    for s in (-1, 1):
        leg_parts.append(profile((s * 0.10, -0.08, 0.525), [(0, 0.068, 0.052), (0.09, 0.102, 0.072), (0.25, 0.096, 0.065), (0.40, 0.078, 0.072), (0.48, 0.068, 0.062)], M_TWILL, n=20, rot=(-pi / 2, 0, 0)))
        leg_parts.append(profile((s * 0.10, 0.30, 0.0), [(0.062, 0.052), (0.15, 0.058), (0.35, 0.066), (0.49, 0.076), (0.54, 0.068)], M_TWILL, n=20))
    bpy.ops.object.select_all(action="DESELECT")
    for lp in leg_parts:
        lp.select_set(True)
    bpy.context.view_layer.objects.active = leg_parts[0]
    bpy.ops.object.join()
    legs_obj = bpy.context.active_object
    legs_obj.name = "CharLegs"
    shoe_objs = [block((s * 0.10, 0.355, 0.052), (0.128, 0.23, 0.095), M_SHOE, r=0.032, seg=2, name=f"Shoe_{s}") for s in (-1, 1)]

    arm_data = bpy.data.armatures.new("CharRig")
    arm_obj = link_obj("CharRig", arm_data)
    bpy.ops.object.select_all(action="DESELECT")
    arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    def add_bone(name, head, tail, parent=None, connect=False):
        b = arm_data.edit_bones.new(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        b.roll = 0.0
        if parent:
            b.parent = parent
            b.use_connect = connect
        return b

    b_root = add_bone("Root", (0, 0, 0.48), (0, 0, 0.58))
    b_spine = add_bone("Spine", (0, 0, 0.58), (0, 0, 0.76), b_root, True)
    b_chest = add_bone("Chest", (0, 0, 0.76), (0, 0, 0.96), b_spine, True)
    b_neck = add_bone("Neck", (0, 0, 0.96), (0, 0, 1.07), b_chest, True)
    b_head = add_bone("Head", (0, 0, 1.07), (0, 0, 1.29), b_neck, True)

    finger_specs = [
        ("Index", 0.028, 0.034, 0.022, 0.016),
        ("Middle", 0.0095, 0.038, 0.024, 0.017),
        ("Ring", -0.0095, 0.035, 0.022, 0.016),
        ("Pinky", -0.027, 0.028, 0.018, 0.014),
    ]
    for s, side in ((-1, "L"), (1, "R")):
        b_clav = add_bone(f"Clavicle.{side}", (s * 0.04, 0, 0.92), (s * 0.175, 0, 0.915), b_chest, False)
        b_uarm = add_bone(f"UpperArm.{side}", (s * 0.175, 0, 0.915), (s * 0.445, 0, 0.915), b_clav, True)
        b_farm = add_bone(f"Forearm.{side}", (s * 0.445, 0, 0.915), (s * 0.675, 0, 0.915), b_uarm, True)
        b_hand = add_bone(f"Hand.{side}", (s * 0.675, 0, 0.915), (s * 0.764, 0, 0.917), b_farm, True)
        for fname, fy, l1, l2, l3 in finger_specs:
            x0 = s * 0.764
            f1 = add_bone(f"{fname}1.{side}", (x0, fy, 0.917), (x0 + s * l1, fy, 0.916), b_hand, False)
            f2 = add_bone(f"{fname}2.{side}", (x0 + s * l1, fy, 0.916), (x0 + s * (l1 + l2), fy, 0.915), f1, True)
            add_bone(f"{fname}3.{side}", (x0 + s * (l1 + l2), fy, 0.915), (x0 + s * (l1 + l2 + l3), fy, 0.914), f2, True)
        t1 = add_bone(f"Thumb1.{side}", (s * 0.714, 0.036, 0.910), (s * 0.728, 0.054, 0.898), b_hand, False)
        t2 = add_bone(f"Thumb2.{side}", (s * 0.728, 0.054, 0.898), (s * 0.742, 0.072, 0.887), t1, True)
        add_bone(f"Thumb3.{side}", (s * 0.742, 0.072, 0.887), (s * 0.754, 0.086, 0.878), t2, True)

    bpy.ops.object.mode_set(mode="OBJECT")

    def bind_auto(mesh_obj, fallback_bone="Chest"):
        bpy.ops.object.select_all(action="DESELECT")
        mesh_obj.select_set(True)
        arm_obj.select_set(True)
        bpy.context.view_layer.objects.active = arm_obj
        bpy.ops.object.parent_set(type="ARMATURE_AUTO")
        unw = [v.index for v in mesh_obj.data.vertices if len(v.groups) == 0]
        if unw:
            vg = mesh_obj.vertex_groups.get(fallback_bone) or mesh_obj.vertex_groups.new(name=fallback_bone)
            vg.add(unw, 1.0, "REPLACE")
        print(f"[SKIN] {mesh_obj.name}: verts={len(mesh_obj.data.vertices)}, fallback={len(unw)}")

    bind_auto(sweater_obj, "Chest")
    bind_auto(hand_l, "Hand.L")
    bind_auto(hand_r, "Hand.R")
    bind_auto(head_obj, "Head")
    if MODE in ("all","export","game"): soot_skin(head_obj)

    def bind_rigid(mesh_obj, bone_name):
        mesh_obj.parent = arm_obj
        mod = mesh_obj.modifiers.new("Arm", "ARMATURE")
        mod.object = arm_obj
        vg = mesh_obj.vertex_groups.new(name=bone_name)
        vg.add(list(range(len(mesh_obj.data.vertices))), 1.0, "REPLACE")

    for lo in [legs_obj] + shoe_objs:
        bind_rigid(lo, "Root")

    collar = profile((0, 0.002, 0.972), [(0, 0.088, 0.082), (0.025, 0.076, 0.070), (0.048, 0.066, 0.062)], M_COLLAR, n=24, name="CharCollar")
    bind_rigid(collar, "Neck")

    for s in (-1, 1):
        bind_rigid(profile((s * 0.032, 0.088, 1.186), [(-0.005, 0.009, 0.003), (0, 0.015, 0.006), (0.006, 0.008, 0.003)], M_EYE_W, n=16, rot=(0, 0, -s * 0.34), name=f"EyeW_{s}"), "Head")
        bind_rigid(disc((s * 0.033, 0.094, 1.186), 0.0062, 0.0025, M_IRIS, n=18, rot=(pi / 2, 0, -s * 0.34), name=f"EyeI_{s}"), "Head")
        bind_rigid(disc((s * 0.0335, 0.0955, 1.186), 0.0032, 0.0020, M_PUPIL, n=14, rot=(pi / 2, 0, -s * 0.34), name=f"EyeP_{s}"), "Head")
        bind_rigid(disc((s * 0.0355, 0.0965, 1.1885), 0.0014, 0.0012, M_SPEC, n=10, rot=(pi / 2, 0, -s * 0.34), name=f"EyeS_{s}"), "Head")
        bind_rigid(tube_line([(s * 0.017, 0.095, 1.207), (s * 0.033, 0.093, 1.212), (s * 0.052, 0.079, 1.207)], 0.0034, M_HAIR, name=f"Brow_{s}"), "Head")
    bind_rigid(tube_line([(-0.022, 0.089, 1.124), (-0.010, 0.095, 1.120), (0, 0.097, 1.119), (0.010, 0.095, 1.120), (0.022, 0.089, 1.124)], 0.0025, M_LIP, name="Mouth"), "Head")

    bind_rigid(profile((0, -0.010, 1.072), [(0.088, 0.082, 0.070), (0.148, 0.091, 0.096), (0.184, 0.091, 0.114),
                                            (0.214, 0.080, 0.098), (0.240, 0.060, 0.072), (0.256, 0.028, 0.042)], M_HAIR, n=26, name="HairCap"), "Head")

    for k in range(5):
        bind_rigid(tube_line([(-0.056, 0.072 - k * 0.017, 1.240), (-0.036, 0.088 - k * 0.016, 1.274),
                              (0.030, 0.076 - k * 0.016, 1.301), (0.072, 0.030 - k * 0.013, 1.256)], 0.018, M_HAIR, name=f"Style1_Hair{k}"), "Head")
    for s in (-1, 1):
        bind_rigid(tube_line([(s * 0.035 + 0.026 * cos(t * pi / 12), 0.107 - s * 0.008 * cos(t * pi / 12),
                               1.186 + 0.023 * sin(t * pi / 12)) for t in range(24)], 0.0022, M_GLASSES, closed=True, name=f"Style1_GlRing{s}"), "Head")
        bind_rigid(tube_line([(s * 0.060, 0.098, 1.189), (s * 0.084, 0.012, 1.191)], 0.0020, M_GLASSES, name=f"Style1_GlArm{s}"), "Head")
    bind_rigid(tube_line([(-0.009, 0.106, 1.188), (0.009, 0.106, 1.188)], 0.0020, M_GLASSES, name="Style1_GlBridge"), "Head")

    bind_rigid(profile((0, -0.050, 1.068), [(-0.075, 0.090, 0.058), (0.01, 0.102, 0.060), (0.12, 0.090, 0.068), (0.19, 0.080, 0.056)], M_HAIR, n=22, name="Style2_HairBack"), "Head")
    bind_rigid(profile((0.006, -0.050, 1.270), [(0, 0.044), (0.044, 0.064), (0.082, 0.052), (0.102, 0.022)], M_HAIR, n=20, name="Style2_Bun"), "Head")
    for s in (-1, 1):
        bind_rigid(tube_line([(s * 0.034, 0.074, 1.288), (s * 0.076, 0.066, 1.226), (s * 0.084, 0.052, 1.148),
                              (s * 0.092, 0.064, 1.084), (s * 0.078, 0.080, 1.012)], 0.012, M_HAIR, name=f"Style2_Lock{s}"), "Head")
        bind_rigid(disc((s * 0.084, 0.006, 1.138), 0.0095, 0.006, M_GOLD, n=18, rot=(0, pi / 2, 0), name=f"Style2_Ear{s}"), "Head")
        bind_rigid(tube_line([(s * 0.068, 0.032, 0.992), (s * 0.080, 0.086, 0.958), (s * 0.012, 0.136, 0.892)], 0.008, M_COLLAR, name=f"Style2_Trim{s}"), "Chest")
    bind_rigid(disc((0, 0.142, 0.885), 0.013, 0.007, M_GOLD, n=18, rot=(pi / 2, 0, 0), name="Style2_Pin"), "Chest")

    bind_rigid(profile((0, 0.024, 1.070), [(0.002, 0.030, 0.058), (0.024, 0.060, 0.078), (0.048, 0.072, 0.076), (0.068, 0.075, 0.065), (0.102, 0.080, 0.048)], M_HAIR, n=22, name="Style3_Beard"), "Head")
    for s in (-1, 1):
        bind_rigid(tube_line([(0, 0.100, 1.136), (s * 0.024, 0.095, 1.132), (s * 0.037, 0.085, 1.118)], 0.0062, M_HAIR, name=f"Style3_Stache{s}"), "Head")
    for j in range(12):
        t = pi * j / 6
        bind_rigid(profile((0.072 * cos(t), 0.086 * sin(t) - 0.006, 1.222), [(0, 0.020), (0.038, 0.033), (0.070, 0.024), (0.080, 0.008)], M_HAIR, n=10, name=f"Style3_Curl{j}"), "Head")

    # Mai: sculpted bob, side part, twin brass barrettes and jade drops.
    def head_detail(o):
        bind_rigid(o,"Head")
    jade=mat("Celadon","62DABC",.25,.1,coat=.42)
    head_detail(profile((0,-.053,1.058),[(0,.066,.033),(.012,.095,.052),(.042,.101,.059),
        (.132,.099,.068),(.193,.089,.064),(.24,.055,.047)],M_HAIR,n=32,name="Style4_Bob"))
    for side in (-1,1):
        head_detail(profile((side*.09,.001,1.063),[
            (0,.011,.021,-side*.015,-.015),(.024,.019,.048,-side*.005,-.01),
            (.063,.021,.053,0,-.011),(.138,.02,.06,0,-.002),
            (.186,.021,.061,-side*.01,.004),(.227,.026,.045,-side*.041,.002)],
            M_HAIR,n=24,name=f"Style4_Side{side}"))
        head_detail(disc((side*.082,.052,1.143),.006,.006,M_GOLD,rot=(pi/2,0,0),name=f"Style4_Stud{side}"))
        head_detail(profile((side*.082,.054,1.109),[(0,.002),(.006,.009),(.013,.008),(.03,.002)],
                            jade,n=16,name=f"Style4_Jade{side}"))
    # Wide, tapered swept fringe, shaped along a cubic Bezier arc.
    def bang(index,points,width):
        verts,faces=[],[]
        p,q,r,s=map(Vector,points)
        for i in range(19):
            t=i/18
            center=p*(1-t)**3+3*q*t*(1-t)**2+3*r*t*t*(1-t)+s*t**3
            axis=(3*(q-p)*(1-t)**2+6*(r-q)*t*(1-t)+3*(s-r)*t*t).normalized()
            a=axis.cross(Vector((0,1,0))).normalized()
            b=axis.cross(a)
            for j in range(12):
                w=width*(.12+.88*sin(pi*t)**.58)
                verts.append(center+w*(a*cos(pi*j/6)+.62*b*sin(pi*j/6)))
                if i:
                    k=(i-1)*12+j
                    n=(i-1)*12+(j+1)%12
                    faces.append((k,n,n+12,k+12))
        head_detail(geo(verts,faces,(0,0,0),M_HAIR,smooth=True,name="Style4_Wave"+str(index)))
    bang(1,[(-.051,.057,1.291),(-.025,.125,1.25),(.072,.111,1.272),(.087,.032,1.148)],.022)
    bang(2,[(-.046,.04,1.286),(-.068,.102,1.268),(-.086,.058,1.236),(-.081,.055,1.178)],.017)
    for i in range(2):
        head_detail(tube_line([(-.094,.063,1.23+.012*i),(-.076,.082,1.24+.012*i),
                               (-.059,.088,1.246+.012*i)],.0027,M_GOLD,name=f"Style4_Pin{i}"))
    bind_rigid(tube_line([(-.071,.051,1.002),(-.069,.079,.984),(-.057,.107,.962),(-.032,.123,.942),(0,.129,.933),
                          (.032,.123,.942),(.057,.107,.962),(.069,.079,.984),(.071,.051,1.002)],
                         .003,M_GOLD,name="Style4_Chain"),"Chest")
    bind_rigid(disc((0,.13,.932),.013,.007,jade,rot=(pi/2,0,0),name="Style4_Pendant"),"Chest")
    bpy.ops.object.select_all(action="DESELECT")
    arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")
    b_fs = arm_data.edit_bones.new("FanSocket_L")
    b_fs.head = Vector((-0.768, 0.016, 0.876))
    b_fs.tail = Vector((-0.768, 0.066, 0.876))
    b_fs.parent = arm_data.edit_bones["Hand.L"]
    b_cs = arm_data.edit_bones.new("CardSocket_R")
    b_cs.head = Vector((0.790, 0.014, 0.892))
    b_cs.tail = Vector((0.830, 0.014, 0.892))
    b_cs.parent = arm_data.edit_bones["Hand.R"]
    bpy.ops.object.mode_set(mode="OBJECT")

    return arm_obj


# ==============================================================================
# 2. ANALYTIC 2-BONE IK + 8 FLUID SKELETAL ANIMATIONS BAKED TO NLA_TRACKS
# ==============================================================================
def ease5(x):
    t = max(0.0, min(1.0, x))
    return t * t * t * (10.0 + t * (-15.0 + 6.0 * t))


def bone_basis_from_yz(y_axis, z_hint):
    y_b = Vector(y_axis).normalized()
    z_b = Vector(z_hint)
    z_b = (z_b - z_b.dot(y_b) * y_b).normalized()
    x_b = y_b.cross(z_b).normalized()
    return Matrix((x_b, y_b, z_b)).transposed()


def bake_character_animations(arm_obj):
    bpy.ops.object.select_all(action="DESELECT")
    arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    arm_obj.animation_data_create()
    bpy.ops.object.mode_set(mode="POSE")

    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "QUATERNION"

    rest_mat = {b.name: b.matrix_local.to_3x3() for b in arm_obj.data.bones}
    rest_rel = {
        b.name: (b.parent.matrix_local.to_3x3().inverted() @ b.matrix_local.to_3x3()) if b.parent else b.matrix_local.to_3x3()
        for b in arm_obj.data.bones
    }
    upper_len = (arm_obj.data.bones["UpperArm.L"].tail_local - arm_obj.data.bones["UpperArm.L"].head_local).length
    lower_len = (arm_obj.data.bones["Forearm.L"].tail_local - arm_obj.data.bones["Forearm.L"].head_local).length

    def set_world_rot(bname, target_world_3x3):
        pb = arm_obj.pose.bones[bname]
        if pb.parent:
            p_world = pb.parent.matrix.to_3x3()
            local_m = p_world.inverted() @ target_world_3x3
            q = (rest_rel[bname].inverted() @ local_m).to_quaternion()
        else:
            q = (rest_mat[bname].inverted() @ target_world_3x3).to_quaternion()
        pb.rotation_quaternion = q

    def solve_arm_analytic(side, s, wrist_target, hand_world_3x3):
        bpy.context.view_layer.update()
        pb_u = arm_obj.pose.bones[f"UpperArm.{side}"]
        shoulder = pb_u.head.copy()
        diff = wrist_target - shoulder
        dist = diff.length
        max_d = upper_len + lower_len - 0.004
        min_d = abs(upper_len - lower_len) + 0.01
        dist = max(min_d, min(max_d, dist))
        d_dir = diff.normalized()
        wrist_clamped = shoulder + d_dir * dist

        pole = Vector((s * 0.85, -0.35, -0.82))
        pole = (pole - pole.dot(d_dir) * d_dir).normalized()
        along = (upper_len * upper_len - lower_len * lower_len + dist * dist) / (2.0 * dist)
        perp = math.sqrt(max(1e-6, upper_len * upper_len - along * along))
        elbow = shoulder + d_dir * along + pole * perp

        a = (elbow - shoulder).normalized()
        b = (wrist_clamped - elbow).normalized()
        up_hint = Vector((0, 0, 1))
        set_world_rot(f"UpperArm.{side}", bone_basis_from_yz(a, up_hint))
        bpy.context.view_layer.update()
        set_world_rot(f"Forearm.{side}", bone_basis_from_yz(b, up_hint))
        bpy.context.view_layer.update()
        set_world_rot(f"Hand.{side}", hand_world_3x3)

    def set_fingers(side, curls, thumb_angles):
        for fname, (c1, c2, c3) in zip(("Index", "Middle", "Ring", "Pinky"), curls):
            for idx, ang in enumerate((c1, c2, c3), 1):
                arm_obj.pose.bones[f"{fname}{idx}.{side}"].rotation_quaternion = Euler((ang, 0.0, 0.0), "XYZ").to_quaternion()
        t1, t2, t3 = thumb_angles
        # Curl thumb strongly inward across palm (-Z_world) and toward index side to pinch card front cleanly!
        s_sign = -1.0 if side == "L" else 1.0
        arm_obj.pose.bones[f"Thumb1.{side}"].rotation_quaternion = Euler((t1 * 0.8, 0.0, -s_sign * 0.72), "XYZ").to_quaternion()
        arm_obj.pose.bones[f"Thumb2.{side}"].rotation_quaternion = Euler((t2 * 0.7, 0.0, -s_sign * 0.35), "XYZ").to_quaternion()
        arm_obj.pose.bones[f"Thumb3.{side}"].rotation_quaternion = Euler((t3 * 0.5, 0.0, -s_sign * 0.20), "XYZ").to_quaternion()

    hold_curls = [(0.26, 0.34, 0.24), (0.30, 0.38, 0.26), (0.36, 0.44, 0.30), (0.42, 0.50, 0.34)]
    rest_curls = [(0.18, 0.22, 0.14), (0.22, 0.26, 0.16), (0.28, 0.30, 0.18), (0.34, 0.34, 0.20)]
    pinch_curls = [(0.36, 0.46, 0.28), (0.40, 0.48, 0.30), (0.56, 0.62, 0.38), (0.64, 0.68, 0.42)]

    def pose_at(clip_name, f, total):
        for pb in arm_obj.pose.bones:
            pb.rotation_quaternion = Quaternion((1, 0, 0, 0))

        u = (f - 1) / max(1, total - 1)
        th = 2.0 * pi * (f - 1) / total
        l_pos = Vector((-0.140, 0.245, 0.858))
        r_pos = Vector((0.230, 0.335, 0.806))
        l_tilt = 0.0
        r_fwd = Vector((-0.24, 0.94, -0.18))
        r_z = Vector((0.06, 0.18, 0.98))
        r_curls = rest_curls
        r_thumb = (0.14, 0.12, 0.08)
        l_curls = hold_curls
        l_thumb = (0.42, 0.38, 0.26)
        spine_x = 0.0
        chest_x = 0.0
        chest_z = 0.0
        head_x = -0.06
        head_z = 0.0

        if clip_name == "IdleHold":
            br = sin(th)
            spine_x = 0.015 * br
            chest_x = 0.018 * sin(th - 0.3)
            head_x = -0.06 - 0.035 * cos(th)
            head_z = 0.08 * sin(th + 0.5)
            l_pos.z += 0.005 * br
            l_tilt = 0.045 * sin(th + 0.4)
            r_curls = [(a * (1 + 0.08 * br), b * (1 + 0.08 * br), c * (1 + 0.08 * br)) for a, b, c in rest_curls]

        elif clip_name == "VictoryTease":
            # Three beats at 30fps: puff up, double raspberry, then a jaunty V.
            # Solve in seat space so the thumbs stay beside the cheekbones.
            t = (f - 1) / 30
            def beat(a, b):
                return ease5((t - a) / (b - a))
            inhale = beat(0, .37) - beat(.37, .71)
            tease = beat(.36, .74) - beat(1.88, 2.34)
            swagger = beat(2.04, 2.51)
            shift = sin((t - .75) * 2 * pi / .64) * tease
            giggle = sin((t - .61) * 2 * pi / .32) * tease
            spine_x = .10 * inhale - .14 * tease + .063 * swagger
            chest_x = .095 * inhale - .083 * tease + .026 * giggle + .064 * swagger
            chest_z = .105 * shift - .074 * swagger
            head_x = -.06 + .22 * inhale + .181 * tease + .032 * giggle + .083 * swagger
            head_z = -.16 * inhale + .19 * shift + .19 * swagger
            for side in (-1, 1):
                lag = 0.051 if side < 0 else 0
                lift = beat(.20 + lag, .71 + lag)
                down = beat(1.94 + lag, 2.48 + lag)
                wave = sin((t - lag) * 16 + side * .55) * tease
                wrist = Vector((side * (.151 + .012 * wave) - .025 * shift,
                                .178 + .023 * giggle, 1.118 + .014 * wave))
                end = Vector((.185, .142, 1.073)) if side > 0 else Vector((-.205, .287, .79))
                start = r_pos if side > 0 else l_pos
                pos = start.lerp(wrist, lift).lerp(end, down)
                pos.x += side * (.09 * sin(pi * lift) + .045 * sin(pi * down))
                pos.y += .075 * sin(pi * lift)
                pos.z += .039 * sin(pi * down)
                if side > 0:
                    r_pos = pos
                else:
                    l_pos = pos
                curls = []
                for k in range(4):
                    # Fan the fingers independently; finish with just two extended.
                    wiggle = .18 + .16 * sin(19 * t + side - k * .98)
                    closing = (1.19 if k > 1 else .055) if side > 0 else .32
                    curls.append(tuple((a * (1-lift) + wiggle * lift) * (1-down)
                                       + closing * down for a in rest_curls[k]))
                if side > 0:
                    r_curls = curls
                    r_thumb = (.2 + .58 * down, .18, .13)
                else:
                    l_curls = curls
                    l_thumb = (.21, .18, .12)

        elif clip_name == "BlastReact":
            # The wrists lag the shoulders on impact, coast upward and settle
            # independently. The last frame stays on the defeated seat.
            def rise(start, end):
                return ease5((f-start)/(end-start))
            brace=rise(1,11)-rise(12,17)
            shock=rise(12,19)-rise(20,34)
            snap=rise(14,21)-rise(22,35)
            sag=rise(27,41)
            bounce=rise(38,47)-rise(47,56)
            arms=rise(13,22)-rise(25,43)
            left=rise(14,23)-rise(26,46)
            spine_x=-.04*brace+.167*shock-.058*sag+.027*bounce
            chest_x=-.05*brace+.136*shock-.065*sag+.022*bounce
            chest_z=.081*shock-.035*sag
            head_x=-.11-.16*brace+.25*snap-.19*sag+.125*bounce+.061*rise(52,64)
            head_z=-.095*brace+.14*snap-.145*sag+.083*rise(52,66)
            l_pos+=Vector((.059,.005,.025))*brace+Vector((-.099,-.108,.245))*left+Vector((-.054,.037,-.044))*sag
            r_pos+=Vector((-.091,-.039,.083))*brace+Vector((.026,-.193,.252))*arms+Vector((-.025,-.012,-.001))*sag
            r_fwd=Vector((-.24,.94,-.18)).lerp(Vector((.28,.28,.91)),arms)
            r_z=Vector((.06,.18,.98)).lerp(Vector((-.23,-.96,.32)),arms)
            l_tilt=.82*left
            l_curls=[tuple(a*(1-.9*left-.65*sag*(1-left)) for a in row) for row in hold_curls]
            r_curls=[tuple(a*(1-.82*arms) for a in row) for row in rest_curls]

        elif clip_name == "FanCards":
            meet = ease5(u / 0.34) - ease5((u - 0.66) / 0.34)
            sweep_fan = ease5((u - 0.30) / 0.36) * (1.0 - ease5((u - 0.68) / 0.32))
            head_x = -0.06 - 0.14 * meet
            head_z = 0.12 * meet
            chest_x = -0.04 * meet
            l_pos = l_pos.lerp(Vector((-0.095, 0.270, 0.875)), meet)
            l_tilt = 0.06 * meet
            r_mid = Vector((0.01 + 0.075 * sweep_fan, 0.285, 0.892 + 0.022 * sin(pi * sweep_fan)))
            r_pos = r_pos.lerp(r_mid, meet)
            r_pos.z += 0.04 * sin(pi * meet)
            r_fwd = Vector((-0.65, 0.55, 0.32)).lerp(Vector((-0.24, 0.94, -0.18)), 1.0 - meet)
            r_curls = pinch_curls if meet > 0.25 else rest_curls

        elif clip_name == "PlayCard":
            grab_pt = Vector((-0.04, 0.285, 0.880))
            throw_pt = Vector((0.05, 0.55, 0.806))
            if u < 0.30:
                t = ease5(u / 0.30)
                head_x = -0.06 - 0.12 * t
                head_z = 0.14 * t
                r_pos = r_pos.lerp(grab_pt, t)
                r_pos.z += 0.045 * sin(pi * t)
                r_fwd = Vector((-0.24, 0.94, -0.18)).lerp(Vector((-0.58, 0.68, 0.22)), t)
                r_curls = pinch_curls if t > 0.5 else rest_curls
            elif u < 0.58:
                t = ease5((u - 0.30) / 0.28)
                spine_x = -0.06 * sin(pi * t * 0.8)
                chest_x = -0.07 * sin(pi * t * 0.8)
                head_x = -0.18 + 0.04 * t
                head_z = 0.14 * (1.0 - t)
                r_pos = grab_pt.lerp(throw_pt, t)
                r_pos.z += 0.065 * sin(pi * t)
                r_fwd = Vector((-0.58, 0.68, 0.22)).lerp(Vector((-0.10, 0.96, -0.20)), t)
                r_curls = pinch_curls if t < 0.72 else rest_curls
            else:
                t = ease5((u - 0.58) / 0.42)
                head_x = -0.14 + 0.08 * t
                r_pos = throw_pt.lerp(r_pos, t)
                r_pos.z += 0.032 * sin(pi * t)
                r_curls = rest_curls

        elif clip_name == "DrawCard":
            deck_pt = Vector((0.03, 0.575, 0.804))
            fan_pt = Vector((-0.04, 0.280, 0.880))
            if u < 0.42:
                t = ease5(u / 0.42)
                spine_x = -0.07 * t
                chest_x = -0.08 * t
                head_x = -0.06 - 0.15 * t
                r_pos = r_pos.lerp(deck_pt, t)
                r_pos.z += 0.055 * sin(pi * t)
                r_fwd = Vector((-0.24, 0.94, -0.18)).lerp(Vector((-0.12, 0.95, -0.25)), t)
                r_curls = rest_curls if t < 0.7 else pinch_curls
            elif u < 0.76:
                t = ease5((u - 0.42) / 0.34)
                spine_x = -0.07 * (1.0 - t)
                chest_x = -0.08 * (1.0 - t)
                head_x = -0.21 + 0.06 * t
                head_z = 0.12 * t
                r_pos = deck_pt.lerp(fan_pt, t)
                r_pos.z += 0.075 * sin(pi * t)
                r_fwd = Vector((-0.12, 0.95, -0.25)).lerp(Vector((-0.58, 0.65, 0.24)), t)
                r_curls = pinch_curls
            else:
                t = ease5((u - 0.76) / 0.24)
                head_x = -0.15 + 0.09 * t
                head_z = 0.12 * (1.0 - t)
                r_pos = fan_pt.lerp(r_pos, t)
                r_pos.z += 0.032 * sin(pi * t)
                r_curls = rest_curls

        elif clip_name == "StealCard":
            pluck_pt = Vector((0.02, 0.61, 0.872))
            fan_pt = Vector((-0.04, 0.280, 0.880))
            if u < 0.45:
                t = ease5(u / 0.45)
                spine_x = -0.09 * t
                chest_x = -0.10 * t
                chest_z = -0.08 * t
                head_x = -0.06 - 0.05 * t
                r_pos = r_pos.lerp(pluck_pt, t)
                r_pos.z += 0.045 * sin(pi * t)
                r_fwd = Vector((-0.15, 0.96, 0.14))
                r_curls = rest_curls if t < 0.75 else pinch_curls
            elif u < 0.78:
                t = ease5((u - 0.45) / 0.33)
                spine_x = -0.09 * (1.0 - t)
                chest_x = -0.10 * (1.0 - t)
                chest_z = -0.08 * (1.0 - t)
                head_z = 0.14 * t
                r_pos = pluck_pt.lerp(fan_pt, t)
                r_pos.z += 0.06 * sin(pi * t)
                r_curls = pinch_curls
            else:
                t = ease5((u - 0.78) / 0.22)
                head_z = 0.14 * (1.0 - t)
                r_pos = fan_pt.lerp(r_pos, t)
                r_curls = rest_curls

        elif clip_name == "StealReact":
            pull = ease5(u / 0.28) - ease5((u - 0.64) / 0.36)
            spine_x = 0.06 * pull
            chest_x = 0.05 * pull
            head_z = -0.18 * pull
            l_pos = l_pos.lerp(Vector((-0.115, 0.195, 0.872)), pull)
            l_tilt = 0.12 * pull

        elif clip_name == "PeekCards":
            lift = ease5(u / 0.30) - ease5((u - 0.70) / 0.30)
            nod = 0.06 * sin(2.0 * pi * max(0.0, min(1.0, (u - 0.32) / 0.36)))
            spine_x = -0.07 * lift
            chest_x = -0.08 * lift
            head_x = -0.06 - 0.15 * lift + nod
            r_pos = r_pos.lerp(Vector((0.04, 0.50, 0.880)), lift)
            r_fwd = Vector((-0.24, 0.94, -0.18)).lerp(Vector((-0.24, 0.78, 0.36)), lift)
            r_curls = pinch_curls if lift > 0.3 else rest_curls

        arm_obj.pose.bones["Spine"].rotation_quaternion = Euler((spine_x, 0.0, 0.0), "XYZ").to_quaternion()
        arm_obj.pose.bones["Chest"].rotation_quaternion = Euler((chest_x, 0.0, chest_z), "XYZ").to_quaternion()
        arm_obj.pose.bones["Neck"].rotation_quaternion = Euler((head_x * 0.35, 0.0, head_z * 0.35), "XYZ").to_quaternion()
        arm_obj.pose.bones["Head"].rotation_quaternion = Euler((head_x * 0.65, 0.0, head_z * 0.65), "XYZ").to_quaternion()

        hand_l_rot = bone_basis_from_yz(Vector((0.68, 0.20, 0.70 + l_tilt)), Vector((-0.24, 0.92, -0.30)))
        hand_r_rot = bone_basis_from_yz(r_fwd, r_z)

        if clip_name == "VictoryTease":
            def palm(side, initial):
                lag = .051 if side < 0 else 0
                tip = .20 + .21 * sin(17*t + side) * tease
                target = bone_basis_from_yz((side * tip, .09, 1), (side * .14, -1, .09))
                rest = bone_basis_from_yz((.28, .94, -.11), (0, 0, 1))
                q = initial.to_quaternion().slerp(target.to_quaternion(), beat(.18+lag,.67+lag))
                if side < 0:
                    q = q.slerp(rest.to_quaternion(), beat(1.98,2.54))
                return q.to_matrix()
            hand_l_rot = palm(-1, hand_l_rot)
            hand_r_rot = palm(1, hand_r_rot)

        solve_arm_analytic("L", -1, l_pos, hand_l_rot)
        solve_arm_analytic("R", 1, r_pos, hand_r_rot)
        set_fingers("L", l_curls, l_thumb)
        set_fingers("R", r_curls, r_thumb)
        if clip_name == "VictoryTease":
            tilt = .21 * sin((t-.65)*2*pi/.64) * tease - .115 * swagger
            arm_obj.pose.bones["Head"].rotation_quaternion @= Euler((0,tilt,0)).to_quaternion()
            for side, sign in (("L", -1), ("R", 1)):
                for k, name in enumerate(("Index","Middle","Ring","Pinky")):
                    spread = (.18 - .125*k)*tease
                    if side == "R":
                        spread += (.25, -.185, 0, 0)[k]*swagger
                    bone = arm_obj.pose.bones[f"{name}1.{side}"]
                    bone.rotation_quaternion @= Euler((0,0,sign*spread)).to_quaternion()
        bpy.context.view_layer.update()

    clips = [
        ("IdleHold", 90),
        ("FanCards", 36),
        ("PlayCard", 42),
        ("DrawCard", 44),
        ("StealCard", 46),
        ("StealReact", 36),
        ("PeekCards", 50),
        ("BlastReact", 73),
        ("VictoryTease", 91),
    ]
    for clip_name, n_frames in clips:
        act = bpy.data.actions.new(clip_name)
        arm_obj.animation_data.action = act
        for f in range(1, n_frames + 1):
            scene.frame_set(f)
            pose_at(clip_name, f, n_frames)
            for pb in arm_obj.pose.bones:
                pb.keyframe_insert(data_path="rotation_quaternion", frame=f)
        track = arm_obj.animation_data.nla_tracks.new()
        track.name = clip_name
        strip = track.strips.new(clip_name, 1, act)
        strip.name = clip_name
        track.mute = False
        arm_obj.animation_data.action = None
        print(f"[ANIM] Baked NLA track '{clip_name}' ({n_frames} frames)")

    bpy.ops.object.mode_set(mode="OBJECT")


# ==============================================================================
# 3. OPTIMIZED 3D COZY EVENING ROOM, TABLE, CHAIRS & CUTE SLEEPING GINGER CAT
# ==============================================================================
def build_compass():
    # Tangent to the seating order. From the near edge the first arrow goes right.
    ring=link_obj("TurnInlay",None)
    brass=mat("HoneyBrass","FFC469",.34,.38,glow=.48)
    for i in range(8):
        verts,faces=[],[]
        # Each blade has a curved tail, two swept shoulders and a raised bevel.
        poly=[(-.28,-.005),(-.24,-.009),(.075,-.009),(.035,-.029),(.225,0),
              (.035,.029),(.075,.009),(-.24,.009)]
        for z in (0,.004):
            for a,r in poly:
                t=pi*i/4+a
                verts.append(((.321+r)*sin(t),-(.321+r)*cos(t),z))
        faces=[tuple(reversed(range(8))),tuple(range(8,16))]
        faces.extend((j,(j+1)%8,(j+1)%8+8,j+8) for j in range(8))
        geo(verts,faces,(0,0,.753),brass,ring,bevel=.0012,name=f"TurnBlade{i}")

def cast_portraits(arm):
    # Render the same bound model that is shipped in the game.
    for track in arm.animation_data.nla_tracks:
        track.mute=track.name!="IdleHold"
    scene.frame_set(1)
    scene.render.resolution_x=scene.render.resolution_y=420
    scene.render.resolution_percentage=100
    scene.cycles.samples=14
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    cam=link_obj("CastCamera",bpy.data.cameras.new("CastCamera"),(-.14,1.4,1.213))
    cam.rotation_euler=(Vector((0,0,1.161))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO'
    cam.data.ortho_scale=.465
    scene.camera=cam
    for loc,tint,energy,size in [((-.6,.82,1.75),'FFE5C9',19,.92),((.55,.73,1.33),'C9EBFF',8,.72),((.55,-.58,1.82),'FFB570',26,.44)]:
        light=bpy.data.lights.new("Softbox","AREA")
        light.color,light.energy,light.size=rgb(tint),energy,size
        obj=link_obj("CastLight",light,loc)
        obj.rotation_euler=(Vector((0,0,1.15))-obj.location).to_track_quat('-Z','Y').to_euler()
    for i,colors in enumerate([("1F6A68","D49C75","35241D"),("9E3B2B","E5B48D","47261F"),
                               ("3B4B6B","BD825F","241D20"),("644683","EDB28D","752F23")],1):
        for obj in bpy.data.objects:
            if obj.name.startswith("Style"): obj.hide_render=not obj.name.startswith(f"Style{i}_")
        for m,c in zip((M_SWEATER,M_SKIN,M_HAIR),colors):
            m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*rgb(c),1)
        scene.render.filepath=str(EMBER/f"cast-{i}.png")
        bpy.ops.render.render(write_still=True)

def build_room_and_table():
    static_objs = []

    def reg(o):
        static_objs.append(o)
        return o

    reg(block((0, 0, 3.055), (5.0, 5.0, 0.11), M_IVORY))
    reg(block((0, 0, -0.032), (5.0, 5.0, 0.064), M_WOOD))

    def build_case(x, width, p):
        reg(block((x, -0.055, 1.37), (width, 0.11, 2.74), M_DARK, p))
        for s in (-1, 1):
            reg(block((x + s * (width / 2 - 0.035), -0.19, 1.37), (0.07, 0.38, 2.74), M_WOOD, p))
            reg(block((x + s * (width / 2 - 0.035), -0.384, 1.37), (0.007, 0.009, 2.72), M_GOLD, p))
        for i in range(7):
            z = 0.59 + i * 0.343
            reg(block((x, -0.189, z), (width, 0.368, 0.043), M_WOOD, p))
            if i in (1, 4):
                reg(block((x, -0.33, z + 0.029), (width - 0.16, 0.02, 0.012), M_LAMP, p))
            pos = x - width / 2 + 0.085
            while i < 6 and pos < x + width / 2 - 0.15:
                w = min(rng.uniform(0.036, 0.095), x + width / 2 - 0.085 - pos)
                h = rng.uniform(0.17, 0.285)
                y = rng.uniform(-0.33, -0.29)
                reg(block((pos + w / 2, y + 0.09, z + 0.025 + h / 2), (w - 0.003, 0.18, h), rng.choice(M_BOOKS), p))
                pos += w

    def build_window(x, width, p):
        reg(block((x, -0.032, 1.61), (width, 0.034, 2.21), M_SKY, p))
        for i in range(15):
            w = width / 15
            xx = x - width / 2 + w * (i + 0.5)
            h = rng.uniform(0.46, 1.15)
            reg(block((xx, -0.056, 0.51 + h / 2), (w - 0.004, 0.012, h), M_TOWER, p))
            for j in range(10):
                if 0.54 + 0.10 * j < 0.5 + h and rng.random() < 0.48:
                    reg(block((xx + rng.choice((-0.22, 0.22)) * w, -0.066, 0.54 + 0.10 * j), (0.2 * w, 0.006, 0.026), M_DUSK, p))
        for z in (0.5, 1.76, 2.7):
            reg(block((x, -0.1, z), (width + 0.15, 0.12, 0.043), M_DARK, p))
        for i in range(5):
            reg(block((x + width * (i / 4 - 0.5), -0.1, 1.6), (0.042, 0.12, 2.2), M_DARK, p))
        reg(block((x, -0.16, 0.485), (width + 0.25, 0.32, 0.055), M_WOOD, p, r=0.008, seg=1))
        for s in (-1, 1):
            for j in range(4):
                reg(profile((x + s * (width / 2 + 0.08 - j * 0.055), -0.18, 0.12),
                            [(0, 0.048, 0.072), (0.9, 0.032, 0.044, s * 0.07), (2.6, 0.048, 0.062)], M_LEATHER, p, 12))

    def build_hearth(x, p):
        g = link_obj("HearthGroup", None, (x, 0, 0), parent=p)
        reg(block((0, -0.055, 0.62), (1.34, 0.18, 1.21), M_BLACK, g))
        reg(block((0, -0.32, 0.115), (1.49, 0.66, 0.23), M_STONES[1], g, r=0.014, seg=1))
        for i in range(5):
            for s in (-1, 1):
                reg(block((s * 0.568, -0.266, 0.23 + 0.157 * (i + 0.5)), (0.255, 0.49, 0.153), rng.choice(M_STONES), g, r=0.008, seg=1))
        for i in range(7):
            reg(block(((i - 3) * 0.2, -0.27, 1.079), (0.198, 0.49, 0.132), rng.choice(M_STONES), g, r=0.008, seg=1))
        for z, w, h, m in [(1.143, 1.45, 0.035, M_DARK), (1.17, 1.48, 0.012, M_GOLD), (1.205, 1.55, 0.068, M_WOOD)]:
            reg(block((0, -0.264, z), (w, 0.58, h), m, g, r=0.006, seg=1))
        for i in range(4):
            reg(disc((0, -0.29 - 0.039 * i, 0.28 + 0.044 * i), 0.046, 0.73, M_DARK, g, 10, (0.05, 1.53, (-1) ** i * 0.29)))
        for i in range(12):
            h = rng.uniform(0.16, 0.44)
            w = rng.uniform(0.032, 0.065)
            fx = -0.30 + i * 0.054 + rng.uniform(-0.015, 0.015)
            fy = rng.uniform(-0.40, -0.28)
            profile((fx, fy, 0.34), [(0, w * 0.4), (h * 0.25, w), (h * 0.6, w * 0.52), (h, 0.002)],
                    M_FLAME if i % 3 else M_HOT, g, 8, name=f"Flame_{i}")
        for i in range(11):
            reg(tube_line([((i - 5) * 0.075, -0.496, 0.23), ((i - 5) * 0.075, -0.496, 0.436)], 0.008, M_BLACK, g))
        reg(tube_line([(-0.40, -0.496, 0.393), (0.40, -0.496, 0.393)], 0.011, M_BLACK, g))
        for k in range(2):
            for j in range(3):
                ch = 0.10 + j * 0.057
                xx = (1 if k else -1) * (0.37 + j * 0.092)
                reg(disc((xx, -0.39, 1.24 + ch / 2), 0.023, ch, M_IVORY, g, 14))
                reg(profile((xx, -0.39, 1.244 + ch), [(0, 0.007), (0.014, 0.01), (0.042, 0.001)], M_HOT, g, 8))
        reg(disc((0, -0.081, 1.84), 0.383, 0.082, M_DARK, g, 36, (pi / 2, 0, 0)))
        reg(disc((0, -0.125, 1.84), 0.36, 0.014, M_GOLD, g, 36, (pi / 2, 0, 0)))
        reg(disc((0, -0.14, 1.84), 0.351, 0.019, M_WALL, g, 36, (pi / 2, 0, 0)))
        for j in range(24):
            a = j * pi / 12
            reg(tube_line([(r * cos(a), -0.155, 1.84 + r * sin(a)) for r in (0.058, 0.295 if j % 3 == 0 else 0.18)], 0.006, M_GOLD, g))
        reg(disc((0, -0.158, 1.84), 0.061, 0.026, M_GOLD, g, 20, (pi / 2, 0, 0)))

    for j in range(4):
        a = pi / 2 * j
        wp = link_obj(f"Wall_{j}", None, (-2.5 * sin(a), 2.5 * cos(a), 0), (0, 0, a))
        reg(block((0, 0.052, 1.5), (5, 0.1, 3), M_WALL, wp))
        for z, h, d, m in [(0.4, 0.8, 0.08, M_DARK), (0.82, 0.082, 0.11, M_WOOD), (0.87, 0.012, 0.105, M_GOLD),
                           (2.77, 0.18, 0.1, M_WOOD), (2.68, 0.014, 0.115, M_GOLD)]:
            reg(block((0, -d / 2, z), (5, d, h), m, wp))
        if j == 0:
            build_hearth(-1.36, wp)
            build_case(0, 0.99, wp)
            build_window(1.47, 1.45, wp)
        elif j in (1, 3):
            build_case(1.13, 1.59, wp)
            build_case(-1.24, 1.3, wp)
            reg(block((0, -0.08, 1.65), (0.106, 0.16, 0.4), M_GOLD, wp))
            reg(disc((0, -0.225, 1.75), 0.081, 0.295, M_LAMP, wp, 18))

    reg(disc((0, 0, 2.445), 0.009, 1.11, M_BLACK, n=12))
    reg(profile((0, 0, 1.89), [(0, 0.33), (0.022, 0.34), (0.04, 0.32), (0.13, 0.165), (0.21, 0.048)], M_GOLD, n=32))
    reg(profile((0, 0, 1.89), [(-0.079, 0.062), (-0.065, 0.19), (-0.015, 0.32), (0, 0.321)], M_LAMP, n=32))

    cat_grp = link_obj("SleepingCat", None, (1.25, 2.34, 0.514), (0, 0, -0.35))
    cat_grp.scale = (1.28, 1.28, 1.28)
    profile((0, 0, 0), [(0, 0.11, 0.085), (0.028, 0.122, 0.092), (0.062, 0.105, 0.078), (0.085, 0.055, 0.042), (0.092, 0.012, 0.01)], M_CAT, cat_grp, 20)
    profile((0.055, -0.055, 0.005), [(0, 0.045, 0.035), (0.025, 0.048, 0.038), (0.05, 0.025, 0.02)], M_CAT_CREAM, cat_grp, 14)
    chd = link_obj("CatHead", None, (0.088, -0.038, 0.038), (0, 0, -0.4), cat_grp)
    profile((0, 0, -0.02), [(0, 0.036, 0.038), (0.022, 0.046, 0.048), (0.048, 0.044, 0.046), (0.068, 0.028, 0.03), (0.076, 0.008, 0.008)], M_CAT, chd, 16)
    profile((0, -0.042, -0.005), [(0, 0.018, 0.012), (0.012, 0.02, 0.013), (0.022, 0.008, 0.006)], M_CAT_CREAM, chd, 12)
    disc((0, -0.055, 0.006), 0.005, 0.003, M_CAT_NOSE, chd, 10, (pi / 2, 0, 0))
    for s in (-1, 1):
        profile((s * 0.026, -0.008, 0.036), [(0, 0.014, 0.011), (0.02, 0.008, 0.006), (0.034, 0.002, 0.002)], M_CAT, chd, 10, (0, s * 0.25, 0))
        tube_line([(s * 0.012, -0.042, 0.012), (s * 0.022, -0.044, 0.009), (s * 0.031, -0.038, 0.012)], 0.0016, M_BLACK, chd)
    tube_line([(-0.08, -0.03, 0.015), (-0.11, -0.07, 0.018), (-0.05, -0.115, 0.018), (0.03, -0.11, 0.016), (0.09, -0.085, 0.015)], 0.017, M_CAT, cat_grp)

    reg(profile((0, 0, 0), [(0.01, 0.384), (0.054, 0.38), (0.121, 0.207), (0.22, 0.134),
                            (0.5, 0.134), (0.634, 0.386), (0.673, 0.63), (0.723, 0.731)], M_DARK, n=48))
    for z, r, h, m in [(0.678, 0.703, 0.018, M_GOLD), (0.71, 0.75, 0.078, M_WOOD),
                       (0.705, 0.751, 0.005, M_GOLD), (0.748, 0.722, 0.004, M_GOLD), (0.749, 0.716, 0.004, M_DARK)]:
        reg(disc((0, 0, z), r, h, m, n=64))
    disc((0, 0, 0.750), 0.697, 0.005, M_FELT, n=64, name="TableFelt")
    for r in (0.652, 0.658, 0.246, 0.239):
        reg(tube_line([(r * cos(i * pi / 48), r * sin(i * pi / 48), 0.7528) for i in range(96)], 0.001, M_GOLD, closed=True))

    bx = link_obj("DeckBox", None, (-0.43, -0.39, 0.755), (0, 0, -0.37))
    reg(block((0, 0, 0.025), (0.22, 0.16, 0.05), M_DARK, bx, r=0.006, seg=1))
    reg(block((0, 0, 0.051), (0.219, 0.158, 0.006), M_GOLD, bx))
    reg(block((0, 0, 0.062), (0.222, 0.162, 0.02), M_LEATHER, bx, r=0.004, seg=1))
    for x, y in ((-0.402, 0.365), (0.403, -0.401), (0.395, 0.361)):
        reg(disc((x, y, 0.757), 0.062, 0.009, M_DARK, n=24))
        reg(profile((x, y, 0.761), [(0, 0.031), (0.007, 0.032), (0.079, 0.045), (0.082, 0.044), (0.082, 0.041), (0.06, 0.039)], M_IVORY, n=22))
        reg(disc((x, y, 0.826), 0.039, 0.003, M_DARK, n=20))
        reg(tube_line([(x + 0.041 + 0.021 * cos(i * pi / 12), y, 0.801 + 0.022 * sin(i * pi / 12)) for i in range(-6, 7)], 0.005, M_IVORY))

    for i in range(4):
        cp = link_obj(f"ChairAnchor_{i}", None, (0, 0, 0), (0, 0, i * pi / 2))
        reg(block((0, -0.983, 0.426), (0.47, 0.453, 0.07), M_WOOD, cp, r=0.015, seg=2))
        reg(block((0, -0.983, 0.469), (0.452, 0.432, 0.046), M_LEATHER, cp, r=0.015, seg=2))
        reg(block((0, -1.195, 0.848), (0.465, 0.074, 0.416), M_WOOD, cp, r=0.025, seg=2))
        reg(block((0, -1.161, 0.85), (0.43, 0.04, 0.35), M_LEATHER, cp, r=0.014, seg=2))
        for s in (-1, 1):
            reg(block((0.2 * s, -1.182, 0.465), (0.04, 0.04, 0.93), M_WOOD, cp, r=0.005, seg=1))
            reg(block((0.2 * s, -0.79, 0.217), (0.04, 0.04, 0.434), M_WOOD, cp, r=0.005, seg=1))

    bpy.context.view_layer.update()
    by_mat = {}
    for o in static_objs:
        if o.type != "MESH" or not o.data.materials:
            continue
        mw = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = mw
        by_mat.setdefault(o.data.materials[0].name, []).append(o)

    for mname, objs in by_mat.items():
        if len(objs) == 1:
            objs[0].name = f"Room_{mname}"
            continue
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join()
        bpy.context.active_object.name = f"Room_{mname}"

    for o in list(bpy.data.objects):
        if o.type == "EMPTY" and (o.name.startswith("Wall_") or o.name.startswith("ChairAnchor_") or o.name in ("HearthGroup", "DeckBox")):
            if not o.children:
                bpy.data.objects.remove(o, do_unlink=True)


def add_cycles_lights():
    lights = []
    def add_l(loc, tint, watts, size, aim=None):
        l = bpy.data.lights.new("L", "AREA" if aim else "POINT")
        l.color, l.energy = rgb(tint), watts
        if aim:
            l.shape, l.size = "DISK", size
        else:
            l.shadow_soft_size = size
        o = link_obj("PreviewLight", l, loc)
        if aim:
            o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        lights.append(o)
    add_l((0, 0, 1.798), "FFEDD1", 44, 0.64, (0, 0, 0.74))
    add_l((0, -1.5, 1.82), "FFEDD7", 14, 1.46, (0, 0.72, 1.12))
    add_l((0, 0.2, 2.33), "FFE2C3", 28, 1.2, (0, 0, 3))
    add_l((1.78, 0.99, 1.83), "81B6FF", 40, 0.63, (0.95, 0, 1.12))
    add_l((-1.52, 0.94, 1.78), "FF9751", 26, 0.57, (-0.95, 0, 1.12))
    add_l((-1.36, 1.96, 0.57), "FF8029", 88, 0.3)
    add_l((1.47, 2.20, 1.74), "699DFF", 75, 1.45, (0, 0.2, 1.04))
    return lights


def render_critique_and_stills(arm_obj):
    lights = add_cycles_lights()
    cam_data = bpy.data.cameras.new("PreviewCam")
    cam = link_obj("PreviewCam", cam_data, (0, -1.27, 1.285), (math.radians(72), 0, 0))
    scene.camera = cam
    cam_data.lens = 15.7

    arm_obj.location = (0, 0.976, 0)
    arm_obj.rotation_euler = (0, 0, pi)
    arm_obj.animation_data.action = bpy.data.actions["IdleHold"]
    scene.frame_set(1)
    M_SWEATER.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*rgb("9E3B2B"), 1.0)
    M_SKIN.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*rgb("E5B48D"), 1.0)
    for o in bpy.data.objects:
        if o.name.startswith(("Style1_","Style3_","Style4_")):
            o.hide_render = True

    bpy.context.view_layer.update()
    pb_fs = arm_obj.pose.bones["FanSocket_L"]
    fs_world = arm_obj.matrix_world @ pb_fs.matrix
    fan_holder = link_obj("_PrevFan", None)
    fan_holder.matrix_world = fs_world
    tmp_cards = [fan_holder]
    for k in range(5):
        dk = k - 2
        c = block((dk * 0.015, 0.036 - abs(dk) * 0.002, -k * 0.0014), (0.066, 0.094, 0.001), M_CARD_BACK, fan_holder, rot=(0, 0, -dk * 0.22), name=f"_PrevCard{k}")
        tmp_cards.append(c)

    bpy.context.view_layer.update()
    target_hand = fs_world.translation
    cam.location = target_hand + Vector((-0.14, -0.45, 0.08))
    cam.rotation_euler = (target_hand - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam_data.lens = 48
    scene.render.resolution_x = 960
    scene.render.resolution_y = 640
    scene.cycles.samples = 18
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 93
    scene.render.filepath = str(BUILD / "critique-seamless-hand.jpg")
    bpy.ops.render.render(write_still=True)

    arm_obj.animation_data.action = bpy.data.actions["PlayCard"]
    scene.frame_set(22)
    bpy.context.view_layer.update()
    fan_holder.matrix_world = arm_obj.matrix_world @ arm_obj.pose.bones["FanSocket_L"].matrix
    target_chest = Vector((0, 0.78, 0.96))
    cam.location = Vector((-0.24, 0.02, 1.18))
    cam.rotation_euler = (target_chest - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam_data.lens = 36
    scene.render.filepath = str(BUILD / "critique-seamless-body.jpg")
    bpy.ops.render.render(write_still=True)

    for c in tmp_cards:
        bpy.data.objects.remove(c, do_unlink=True)
    for o in bpy.data.objects:
        if o.name.startswith(("Style1_","Style3_","Style4_")):
            o.hide_render = False
    M_SWEATER.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (1.0, 1.0, 1.0, 1.0)
    M_SKIN.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*rgb("F2D5BE"), 1.0)
    arm_obj.animation_data.action = None
    arm_obj.location = (0, 0, 0)
    arm_obj.rotation_euler = (0, 0, 0)
    for pb in arm_obj.pose.bones:
        pb.rotation_quaternion = (1, 0, 0, 0)
    for lo in lights:
        bpy.data.objects.remove(lo, do_unlink=True)
    bpy.data.objects.remove(cam, do_unlink=True)


def export_glb_and_js():
    keep_tracks = {"IdleHold", "BlastReact", "VictoryTease", "PowderBurst"}
    for obj in bpy.data.objects:
        if obj.animation_data:
            for tr in list(obj.animation_data.nla_tracks):
                if tr.name not in keep_tracks:
                    obj.animation_data.nla_tracks.remove(tr)
    glb_path = BUILD / "ember_scene.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        export_yup=True,
        export_apply=False,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_skins=True,
        export_materials="EXPORT",
        export_lights=False,
        export_cameras=False,
        export_draco_mesh_compression_enable=False,
    )
    raw = glb_path.read_bytes()
    b64 = base64.b64encode(raw).decode("ascii")
    js_path = EMBER / "assets3d.js"
    js_path.write_text(f'window.EMBER_GLB_B64 = "{b64}";\n', encoding="utf-8")
    print(f"[EXPORT] GLB={len(raw)} bytes, assets3d.js={js_path.stat().st_size} bytes")


arm = build_seamless_character()
bake_character_animations(arm)
if MODE=="cast":
    cast_portraits(arm)
    sys.exit(0)
build_room_and_table()
if MODE in ("critique", "all"):
    render_critique_and_stills(arm)
if MODE in ("export", "all", "game"):
    build_burst()
    build_compass()
    scene.frame_start=1
    scene.frame_end=73
    scene.frame_set(1)
    export_glb_and_js()
    if MODE == "game":
        sys.exit(0)  # Do not overwrite artist preview .blend files.
    for track in arm.animation_data.nla_tracks:
        track.mute = track.name != "BlastReact"
    # Prepare a playable preview in the authoring file, after the reusable GLB export.
    for obj in (arm,bpy.data.objects["SootBurst"]):
        obj.location=(0,.976,0)
        obj.rotation_euler=(0,0,pi)
    for obj in bpy.data.objects:
        if obj.name.startswith(("Style1_","Style3_","Style4_")):
            obj.hide_render=obj.hide_viewport=True
    for name in ("CharHead","AshMask"):
        obj=bpy.data.objects[name]
        for f in (1,17):
            obj.hide_render=obj.hide_viewport=(name=="AshMask")==(f==1)
            obj.keyframe_insert("hide_render",frame=f)
            obj.keyframe_insert("hide_viewport",frame=f)
    tree=bpy.data.materials["AshSkin"].node_tree
    tint=tree.nodes.new("ShaderNodeMixRGB")
    tint.blend_type="MULTIPLY"
    tint.inputs[0].default_value=1
    tint.inputs[2].default_value=M_SKIN.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value
    tree.links.new(next(n for n in tree.nodes if n.type=="TEX_IMAGE").outputs[0],tint.inputs[1])
    tree.links.new(tint.outputs[0],tree.nodes["Principled BSDF"].inputs["Base Color"])
    add_cycles_lights()
    cam=link_obj("ReactionCamera",bpy.data.cameras.new("ReactionCamera"),(.105,-.024,1.155))
    cam.rotation_euler=(Vector((0,.976,1.075))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=33
    scene.camera=cam
    scene.render.resolution_x,scene.render.resolution_y=1280,720
    scene.frame_set(1)
    for area in bpy.context.screen.areas:
        if area.type=="VIEW_3D":
            area.spaces.active.region_3d.view_perspective="CAMERA"
            area.spaces.active.overlay.show_overlays=False
            area.spaces.active.shading.color_type="TEXTURE"
    bpy.ops.wm.save_as_mainfile(filepath=str(BUILD / "ember-reaction.blend"),compress=True)
    for obj in bpy.data.objects:
        if obj.name.startswith("Style"):
            obj.hide_render=obj.hide_viewport=not obj.name.startswith("Style4_")
    for m,c in zip((M_SWEATER,M_SKIN,M_HAIR),("644683","EDB28D","752F23")):
        m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value=(*rgb(c),1)
    tint.inputs[2].default_value=(*rgb("EDB28D"),1)
    scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(BUILD / "mai.blend"),compress=True)
print("BUILD_EMBER_GLB_DONE")
