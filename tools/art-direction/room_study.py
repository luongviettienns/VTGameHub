"""VTGameHub • camera, value and scale studies only. Run with Blender in background.

blender -b --factory-startup -P tools/art-direction/room_study.py -- A
Options after -- : A | B | board | custom | fold | ember, then optional width and samples.
For fold add an output directory followed by optional frame numbers from 1 to 72.
System cards use the in-repo Phố đêm atlas. Blender units are metres, +Z is up.
"""
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector, Matrix

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
study = args[0] if args else "A"
assert study in ("A", "B", "board", "custom", "fold", "ember")
motion = study == "fold"
blue = study == "B"
custom = study == "custom"
out = Path(__file__).resolve().parents[2] / "docs" / "art"
out.mkdir(exist_ok=True)
rng = random.Random(9347)
pi, sin, cos = math.pi, math.sin, math.cos
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = int(args[2]) if len(args) > 2 else 32
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 5
scene.cycles.diffuse_bounces = 2
scene.cycles.glossy_bounces = 2
scene.cycles.sample_clamp_indirect = 5
scene.render.resolution_x = int(args[1]) if len(args) > 1 else 1920
scene.render.resolution_y = round(scene.render.resolution_x * 9 / 16)
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 95
scene.render.filepath = str(out / f"study-{study.lower()}.jpg")
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.world = bpy.data.worlds.new("Night")
scene.world.color = (.013, .024, .06)


def rgb(code):
    return tuple((int(code[i:i+2], 16) / 255) ** 2.2 for i in (0, 2, 4))


def surface(name, shade, rough=.55, metal=0, glow=0, grain=0):
    m = bpy.data.materials.new(name)
    if bpy.app.version < (5, 0, 0):
        m.use_nodes = True
    nodes, link = m.node_tree.nodes, m.node_tree.links.new
    shader = nodes.get("Principled BSDF")
    color = rgb(shade)
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = rough
    shader.inputs["Metallic"].default_value = metal
    if glow:
        shader.inputs["Emission Color"].default_value = (*color, 1)
        shader.inputs["Emission Strength"].default_value = glow
    if grain:
        coords = nodes.new("ShaderNodeTexCoord")
        stretch = nodes.new("ShaderNodeVectorMath")
        stretch.operation = "MULTIPLY"
        stretch.inputs[1].default_value = (1, 8, 9) if grain < 0 else (1, 1, 1)
        link(coords.outputs["Object"], stretch.inputs[0])
        noise = nodes.new("ShaderNodeTexNoise")
        link(stretch.outputs[0], noise.inputs[0])
        noise.inputs["Scale"].default_value = abs(grain)
        noise.inputs["Detail"].default_value = 4
        ramp = nodes.new("ShaderNodeValToRGB")
        for stop, pos, ratio in zip(ramp.color_ramp.elements, [.26, .74], [.52, 1.35]):
            stop.position = pos
            stop.color = (*(v * ratio for v in color), 1)
        link(noise.outputs[0], ramp.inputs[0])
        link(ramp.outputs[0], shader.inputs["Base Color"])
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = .23
        bump.inputs["Distance"].default_value = .001 if abs(grain) > 50 else .003
        link(noise.outputs[0], bump.inputs["Height"])
        link(bump.outputs[0], shader.inputs["Normal"])
    return m


def obj(name, data, loc, parent=None, mat=None, rot=(0, 0, 0)):
    o = bpy.data.objects.new(name, data)
    scene.collection.objects.link(o)
    o.parent, o.location, o.rotation_euler = parent, loc, rot
    if mat:
        data.materials.append(mat)
    return o


def group(name, loc, angle=0, parent=None):
    return obj(name, None, loc, parent, rot=(0, 0, angle))


def geo(verts, faces, loc, mat, parent, rot=(0, 0, 0), bevel=0, smooth=False):
    mesh = bpy.data.meshes.new(mat.name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    o = obj(mat.name, mesh, loc, parent, mat, rot)
    if smooth:
        for poly in mesh.polygons:
            poly.use_smooth = True
    if bevel:
        b = o.modifiers.new("Roundover", "BEVEL")
        b.width, b.segments, b.harden_normals = bevel, 3, True
        o.modifiers.new("Planes", "WEIGHTED_NORMAL")
    return o


def block(loc, dims, mat, parent=None, r=0, rot=(0, 0, 0)):
    a, b, c = (d / 2 for d in dims)
    verts = [(x, y, z) for z in [-c, c] for x, y in [(-a, -b), (a, -b), (a, b), (-a, b)]]
    faces = [(3, 2, 1, 0), (4, 5, 6, 7)] + [(i, (i+1)%4, (i+1)%4+4, i+4) for i in range(4)]
    return geo(verts, faces, loc, mat, parent, rot, r)


def profile(loc, levels, mat, parent=None, n=48, rot=(0, 0, 0)):
    # Rings are (height, width radius, [depth radius, x shift, y shift]).
    verts, faces = [], []
    for row in levels:
        z, rx = row[:2]
        ry, x, y = (list(row[2:]) + [0, 0, 0])[:3]
        for i in range(n):
            a = 2*pi*i/n
            verts.append((x+rx*cos(a), y+(ry or rx)*sin(a), z))
    for j in range(len(levels)-1):
        for i in range(n):
            a, b = j*n+i, j*n+(i+1)%n
            faces.append((a, b, b+n, a+n))
    faces += [tuple(reversed(range(n))), tuple(range(len(verts)-n, len(verts)))]
    return geo(verts, faces, loc, mat, parent, rot, smooth=True)


def disc(loc, radius, h, mat, parent=None, n=48, rot=(0, 0, 0)):
    e = min(h/5, radius/14, .005)
    return profile(loc, [(-h/2, radius-e), (-h/2+e, radius), (h/2-e, radius),
                         (h/2, radius-e)], mat, parent, n, rot)


def line(points, thick, mat, parent=None, closed=False):
    c = bpy.data.curves.new("Trim", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution = "3D", thick, 2
    sp = c.splines.new("POLY")
    sp.points.add(len(points)-1)
    for p, xyz in zip(sp.points, points):
        p.co = (*xyz, 1)
    sp.use_cyclic_u = closed
    return obj("Trim", c, (0, 0, 0), parent, mat)


def light(loc, tint, watts, size, aim=None, parent=None):
    l = bpy.data.lights.new("Practical", "AREA" if aim else "POINT")
    l.color, l.energy = rgb(tint), watts
    if aim:
        l.shape, l.size = "DISK", size
    else:
        l.shadow_soft_size = size
    o = obj("Practical", l, loc, parent)
    if aim:
        o.rotation_euler = (Vector(aim)-Vector(loc)).to_track_quat("-Z", "Y").to_euler()


brass = surface("Brushed brass", "DAA85D", .28, .78)
gold = surface("Foil", "E7BD78", .36, .5)
wood = surface("Walnut", "803F2A" if blue else "71412B", .32, grain=-6)
dark = surface("Wenge", "3F2620", .37, grain=-4)
oak = surface("Oak", "A96640", .35, grain=-6)
black = surface("Iron", "211D20", .42, .48)
wall = surface("Paint", "203945" if blue else "24413E", .8, grain=20)
felt = surface("Wool", "273D58" if blue else "165546", .86, grain=380)
fabric = surface("Leather", "723629" if blue else "214740", .45, grain=180)
ivory = surface("Porcelain", "F4DDB8", .34)
paper = surface("Stock", "F4DBA9", .63)
lamp = surface("Milk glass", "FFCA80", .36, glow=4)
hot = surface("Hot", "FFC463", glow=17)
flame = surface("Fire", "FF621B", glow=7)
stones = [surface("Stone", s, .8, grain=13) for s in ["695D53", "897569", "70625B", "877E6F"]]
books = [surface("Binding", s) for s in ["763331", "35666B", "633E2D", "444654", "B07442", "2B3F39", "A59171"]]


def case(x, width, p):
    block((x, -.055, 1.37), (width, .11, 2.74), dark, p, .009)
    for s in [-1, 1]:
        block((x+s*(width/2-.035), -.19, 1.37), (.07, .38, 2.74), wood, p, .009)
        block((x+s*(width/2-.035), -.384, 1.37), (.007, .009, 2.72), brass, p)
    for i in range(7):
        z = .59+i*.343
        block((x, -.189, z), (width, .368, .043), wood, p, .006)
        if i in [1, 4]:
            block((x, -.33, z+.029), (width-.16, .02, .012), lamp, p)
            light((x, -.39, z+.08), "FFA95C", 1.5, .26, (x, -.1, z+.15), p)
        pos = x-width/2+.085
        while i < 6 and pos < x+width/2-.15:
            w = min(rng.uniform(.032, .088), x+width/2-.085-pos)
            h = rng.uniform(.17, .287)
            y = rng.uniform(-.332, -.29)
            block((pos+w/2, y+.09, z+.025+h/2), (w-.003, .18, h), rng.choice(books), p, .003)
            for offset in [.043, h-.011]:
                block((pos+w/2, y-.001, z+offset), (w*.85, .002, .005), gold, p)
            pos += w


def window(x, width, p):
    sky = surface("Blue hour", "3879BE" if blue else "30588D", glow=.86)
    tower = surface("Skyline", "162740", glow=.45)
    dusk = surface("Windows", "FEB85E", glow=2)
    block((x, -.032, 1.61), (width, .034, 2.21), sky, p)
    for i in range(17):
        w = width/17
        xx = x-width/2+w*(i+.5)
        h = rng.uniform(.46, 1.16)
        block((xx, -.056, .51+h/2), (w-.003, .012, h), tower, p)
        for j in range(12):
            if .54+.088*j < .5+h and rng.random() < .52:
                block((xx+rng.choice([-.23,.23])*w, -.066, .54+.088*j), (.2*w,.006,.024), dusk, p)
    for z in [.5, 1.76, 2.7]:
        block((x, -.1, z), (width+.15, .12, .043), dark, p, .004)
    for i in range(5):
        block((x+width*(i/4-.5), -.1, 1.6), (.042, .12, 2.2), dark, p, .006)
    block((x, -.16, .485), (width+.25, .32, .055), wood, p, .009)
    for s in [-1, 1]:
        for j in range(6):
            profile((x+s*(width/2+.085-j*.044), -.18, .12),
                    [(0,.047,.073),(.9,.031,.042,s*.075),(2.6,.048,.064)], fabric, p, 16)
    light((x, -.3, 1.74), "699DFF", 118 if blue else 75, width, (0, -2.3, 1.04), p)


def hearth(x, p):
    g = group("Hearth", (x, 0, 0), parent=p)
    block((0,-.055,.62), (1.34,.18,1.21), black, g)
    block((0,-.32,.115), (1.49,.66,.23), stones[1], g, .018)
    for i in range(5):
        for s in [-1, 1]:
            block((s*.568,-.266,.23+.157*(i+.5)), (.255,.49,.153), rng.choice(stones), g,.01)
    for i in range(7):
        block(((i-3)*.2,-.27,1.079), (.198,.49,.132), rng.choice(stones),g,.009)
    for z,w,h,m in [(1.143,1.45,.035,dark),(1.17,1.48,.012,brass),(1.205,1.55,.068,wood)]:
        block((0,-.264,z), (w,.58,h), m, g, .007)
    for i in range(4):
        disc((0,-.29-.039*i,.28+.044*i),.046,.73, dark, g, 11, (.05,1.53,(-1)**i*.29))
    for i in range(29):
        h = rng.uniform(.125,.45)
        w = rng.uniform(.023,.064)
        profile((rng.uniform(-.348,.348),rng.uniform(-.417,-.265),.34),
                [(0,w*.4),(h*.25,w),(h*.58,w*.54,w*.52,.016),(h*.8,w*.34,w*.27,-.01),
                 (h,.001,.001,rng.uniform(-.057,.057))],flame if i%3 else hot,g,9)
    for i in range(13):
        line([((i-6)*.066,-.496,.23),((i-6)*.066,-.496,.436)],.008,black,g)
    line([(-.408,-.496,.393),(.408,-.496,.393)],.012,black,g)
    light((0,-.54,.57),"FF8029",88,.3,parent=g)
    for k in range(2):
        for j in range(3):
            h=.1+j*.057
            xx=(1 if k else -1)*(.37+j*.092)
            disc((xx,-.39,1.24+h/2), .023,h,ivory,g)
            profile((xx,-.39,1.244+h),[(0,.007),(.014,.01),(.042,.001)],hot,g,10)
        light(((1 if k else -1)*.5,-.39,1.48),"FFAB5B",4,.097,parent=g)
    # Brass starburst above the mantel.
    disc((0,-.081,1.84),.383,.082,dark,g,72,(pi/2,0,0))
    disc((0,-.125,1.84),.36,.014,brass,g,72,(pi/2,0,0))
    disc((0,-.14,1.84),.351,.019,wall,g,72,(pi/2,0,0))
    for j in range(32):
        a = j*pi/16
        line([(r*cos(a),-.155,1.84+r*sin(a)) for r in [.058, (.295 if j%4==0 else .2 if j%2==0 else .128)]],.006,brass,g)
    disc((0,-.158,1.84),.061,.026,gold,g,32,(pi/2,0,0))


def room():
    block((0,0,3.055), (5,5,.11), ivory)
    for j in range(25):
        block((0,(j-12)*.2,-.032), (5,.198,.064), wood, r=.003)
    for j in range(4):
        a = pi/2*j
        p = group("Wall", (-2.5*sin(a),2.5*cos(a),0),a)
        block((0,.052,1.5),(5,.1,3),wall,p)
        for z,h,d,m in [(.4,.8,.08,dark),(.82,.082,.11,wood),(.87,.012,.105,brass),
                        (2.77,.18,.1,wood),(2.68,.014,.115,brass),(2.9,.115,.155,dark)]:
            block((0,-d/2,z),(5,d,h),m,p,.004)
        for k in range(-5,6):
            block((k*.446,-.023,1.74),(.035,.045,1.8),wood,p,.004)
        if j==0:
            if blue:
                window(0,2.67,p)
                case(-1.94,.8,p)
                case(1.94,.8,p)
            else:
                hearth(-1.36,p)
                case(0,.99,p)
                window(1.47,1.45,p)
        else:
            if j==1 and blue:
                hearth(1.15,p)
            else:
                case(1.13,1.59,p)
            if j==2:
                block((-.82,-.119,1.1),(1.02,.16,2.2),wood,p,.012)
                disc((-.436,-.229,1.08),.032,.053,brass,p,rot=(pi/2,0,0))
            else:
                case(-1.24,1.3,p)
            block((0,-.08,1.65),(.106,.16,.4),brass,p,.009)
            disc((0,-.225,1.75),.081,.295,lamp,p)
            light((0,-.319,1.72),"FFB364",28,.22,parent=p)
    for x,y,s in ([(-.95,.94,.56),(.95,.94,.56),(0,0,1)] if blue else [(0,0,1)]):
        z=1.89 if s==1 else 1.76
        disc((x,y,(3+z)/2),.009,3-z,black)
        profile((x,y,z),[(0,.33*s),(.022,.34*s),(.04,.32*s),(.13,.165*s),
                         (.166,.075*s),(.21,.048*s)],fabric if blue else brass)
        disc((x,y,z-.007),.337*s,.016,gold)
        profile((x,y,z),[(-.079,.062*s),(-.065,.19*s),(-.015,.32*s),(0,.321*s)],lamp)
    light((0,0,1.798),"FFEDD1",41 if blue else 47,.64,(0,0,.74))
    light((0,-1.5,1.82),"FFEDD7",12,1.46,(0,.72,1.12))
    light((0,.2,2.33),"FFE2C3",28,1.2,(0,0,3))
    light((1.78,.99,1.83),"81B6FF",40,.63,(.95,0,1.12))
    light((-1.52,.94,1.78),"FF9751",26,.57,(-.95,0,1.12))


def table():
    profile((0,0,0),[(.01,.384),(.054,.38),(.121,.207),(.22,.134),
                    (.5,.134),(.634,.386),(.673,.63),(.723,.731)],dark,n=144)
    for z,r,h,m in [(.678,.703,.018,brass),(.71,.75,.078,wood),(.705,.751,.005,brass),
                    (.748,.722,.004,brass),(.749,.716,.004,dark),(.75,.697,.005,felt)]:
        disc((0,0,z),r,h,m,n=192)
    for r in [.652,.658,.246,.239]:
        line([(r*cos(i*pi/90),r*sin(i*pi/90),.7524) for i in range(180)],.00085, gold, closed=True)
    g = group("Deck", (0,-.005,.755) if custom else (-.413,-.424,.755),-.18 if custom else -.37)
    block((0,0,.025), (.22,.16,.05), dark,g,.006)
    block((0,0,.051), (.219,.158,.006), brass,g,.002)
    block((0,0,.062), (.222,.162,.02),fabric,g,.004)
    for d in [.005,.009]:
        line([(a*(.11-d),b*(.08-d),.072) for a,b in [(1,1),(-1,1),(-1,-1),(1,-1)]],.0007,gold,g,True)
    crest(g,0,0,.073,.04,True)
    for x,y in [(-.402,.365),(.403,-.401),(.395,.361)]:
        disc((x,y,.757),.062,.009,dark)
        profile((x,y,.761),[(0,.031),(.007,.032),(.079,.045),(.082,.044),
                              (.082,.041),(.06,.039)],ivory)
        disc((x,y,.826),.039,.003,dark)
        line([(x+.041+.021*cos(i*pi/20),y,.801+.022*sin(i*pi/20)) for i in range(-10,11)],.005,ivory)
    for i,(x,y) in enumerate([(-.175,.019),(-.18,-.041)]):
        d=group("Die",(x,y,.772),.35-i*.56)
        block((0,0,0),(.037,.037,.037),ivory,d,.004)
        for xx,yy in [(-1,-1),(1,1),(0,0)]+([(-1,1),(1,-1)] if i else []):
            disc((xx*.009,yy*.009,.0186),.002,.0004,dark,d,12)


def crest(p,x,y,z,r,flat=False):
    for i in range(2):
        a = i*pi/4
        pts=[]
        for j in range(8):
            t = a+j*pi/4
            u,v = [(r if j%2==0 else r*.29)*f(t) for f in [cos,sin]]
            pts.append((x+u,y+v,z) if flat else (x+u,y,z+v))
        line(pts,r*.046,gold,p,True)


if not custom:
    printed = surface("Phố đêm", "FFFFFF", .66)
    image_node = printed.node_tree.nodes.new("ShaderNodeTexImage")
    image_node.image = bpy.data.images.load(str(out.parent / "decks" / "night.png"))
    printed.node_tree.links.new(image_node.outputs["Color"],
                                printed.node_tree.nodes["Principled BSDF"].inputs["Base Color"])


def cameo(p,x,y,z,i):
    ink=books[[0,1,3,5,2,4][i%6]]
    width=.063 if not custom else .0819
    h=.088 if not custom else .1144
    g = group("Study card", (x,y,z), parent=p)
    if motion and i == 4:
        g.name = "Hoa hinge"
    g.rotation_euler.x=.26 if custom else -.095
    block((0,0,h/2),(width,.001,h), paper,g,.00049)
    if not custom:
        # Blender counts rows from the near side. HUD and atlas count from the far side.
        # Both the image and its Vietnamese name occupy the same print on the card.
        col,row=i%6,i//6
        half=width/2-.00055
        ink_face=geo([(-half,-.00051,.00055),(half,-.00051,.00055),
                      (half,-.00051,h-.00055),(-half,-.00051,h-.00055)],
                     [(0,1,2,3)],(0,0,0),printed,g)
        uv=ink_face.data.uv_layers.new()
        for loop,(u,v) in zip(uv.data,[(0,0),(1,0),(1,1),(0,1)]):
            loop.uv=((col+.01+.98*u)/6,(row+.01+.98*v)/4)
        return
    # Custom sizing example only. No player uploads in preproduction.
    m=width/.063
    block((0,-.0006,h*.56),(.054*m,.0003,.07*m),ink,g)
    face = books[6] if i%3==0 else paper
    def medallion(cx,cz,r,mat,offset,sy=1):
        o=disc((cx*m,offset,cz*m),r*m,.00025,mat,g,24,(pi/2,0,0))
        o.scale.y=sy
    medallion(0,.022,.021,face,-.001,.42)
    medallion(0,.049,.015,black,-.001,1.4)
    medallion(0,.046,.012,face,-.0014,1.45)
    medallion(-.003,.061,.014,black,-.0017,.49)
    if i%3==1:
        medallion(.01,.068,.008,black,-.0016)
    if i%4==2:
        block((0,-.0021,.061*m),(.044*m,.0004,.006*m),gold,g,.00015)
    for s in [-1,1]:
        medallion(s*.005,.047,.0016,black,-.002)
        if i%4==0:
            line([((s*.005+.004*cos(a*pi/8))*m,-.0022,(.047+.004*sin(a*pi/8))*m)
                  for a in range(16)],.00065,black,g,True)
    line([(-.003*m,-.002,.038*m),(0,-.002,.037*m),(.003*m,-.002,.038*m)],.00055,dark,g)
    letters=bpy.data.curves.new("Type study","FONT")
    letters.body=("AN KIM CHI HUY HOA LAN KHOA LAM MAI NAM OANH PHONG "
                  "THANH NGA KHANH VINH TRANG GIANG VY LINH MINH LONG NHUNG THU").split()[i]
    letters.size=.009*m
    letters.align_x="CENTER"
    letters.align_y="CENTER"
    obj("Scale label",letters,(0,-.0008,.007*m),g,black,(pi/2,0,0))


def rack(p,local):
    count = 4 if custom else 6
    rows = 1 if custom else 4
    dx = .092 if custom else .069
    w = count*dx+.02
    for j in range(rows):
        y = -.5 if custom else -.59+j*.094
        z = .768+j*.052
        block((0,y-.036,(z+.753)/2),(w,.094,z-.753),wood,p,.003)
        block((0,y-.078,z), (w,.006,.006),brass,p,.001)
        if local:
            for k in range(count):
                cameo(p, (k-(count-1)/2)*dx, y, z, j*count+k)
    end=z+(.104 if not custom else .121)
    clearance=.027 if custom else 0
    block((0,y+.024+clearance,(end+.753)/2),(w,.026,end-.753),wood,p,.004)
    if custom:
        block((0,y+.024,.761),(w,.031,.016),wood,p,.002)
    y+=clearance
    block((0,y+.038,(end+.76)/2),(w-.018,.004,end-.777),fabric,p,.002)
    for topo in [.771,end-.01]:
        block((0,y+.041,topo), (w-.026,.002,.0025),brass,p)
    crest(p,0,y+.042,(end+.76)/2,.034)
    for s in [-1,1]:
        for j in range(rows):
            rise=.024+j*.052
            side=s*(w/2+.001)
            yp = -.536 if custom else -.626+j*.094
            block((side,yp,.75+rise/2),(.004,.094,rise),dark,p,.001)
            block((side,yp,.751+rise),(.005,.094,.003),brass,p,.001)
        for k in range(3):
            line([(s*.064,y+.042,(end+.76)/2+k*.008-.008),
                  (s*(w*.45-.023*abs(k-1)),y+.042,(end+.76)/2+k*.008-.008)],.0012,brass,p)


def sweep(name, path, up, material, parent, count=20):
    """Parallel-transport cross sections along a curved limb in one coordinate frame."""
    verts, faces = [], []
    u = Vector(up)
    for k, (pos, width, depth) in enumerate(path):
        tangent = (path[min(k+1,len(path)-1)][0]-path[max(0,k-1)][0]).normalized()
        u = (u-u.dot(tangent)*tangent).normalized()
        v = tangent.cross(u)
        for j in range(count):
            a = 2*pi*j/count
            verts.append(pos + u*(cos(a)*width) + v*(sin(a)*depth))
            if k:
                ix, nx = k*count+j, k*count+(j+1)%count
                faces.append((ix-count,nx-count,nx,ix))
    faces += [tuple(reversed(range(count))),tuple(range(len(verts)-count,len(verts)))]
    existing=bpy.data.objects.get(name)
    if existing:
        for vertex, xyz in zip(existing.data.vertices,verts):
            vertex.co = xyz
        existing.data.update()
        return existing
    arm=geo(verts,faces,(0,0,0),material,parent,smooth=True)
    arm.name=name
    return arm


def sleeve(label,p,s,shoulder,wrist,cloth,cuff):
    # Analytic two-link IK. Pole stays outboard to prevent elbow flips.
    upper, lower = .287, .253
    direction = wrist - shoulder
    distance = direction.length
    assert abs(upper-lower)<distance<upper+lower, (label, distance)
    direction.normalize()
    pole = Vector((s*.92,-.18,-.88))
    pole = (pole-pole.dot(direction)*direction).normalized()
    along = (upper*upper-lower*lower+distance*distance)/(2*distance)
    elbow = shoulder + direction*along + pole*math.sqrt(upper**2-along**2)
    a, b = (elbow-shoulder).normalized(), (wrist-elbow).normalized()
    axis = a.cross(b)
    path = [(shoulder+a*t,r,r*1.07) for t,r in
            [(-.069,.012),(-.061,.041),(-.042,.064),(-.01,.079),(.038,.078),
             (.097,.071),(.161,.063),(.18,.066),(.193,.061)]]
    for j in range(11):
        t=j/10
        point = elbow - a*(.084*(1-t)**2) + b*(.084*t*t)
        r=.061+.0017*cos(t*pi*6)
        path.append((point,r,r*.99))
    for d,r in [(.095,.057),(.113,.058),(.147,.055),(.166,.05),(.172,.052),
                (.18,.048),(.187,.052),(.202,.046),(.207,.044),(.213,.042)]:
        path.append((elbow+b*d,r,r*.95))
    sweep(label+" sleeve",path,axis,cloth,p,28)
    band=[(wrist+b*t,r,r*.87) for t,r in
          [(-.049,.044),(-.046,.046),(-.041,.045),(-.014,.041),(-.01,.042),
           (-.006,.041),(-.003,.038)]]
    sweep(label+" cuff",band,axis,cuff,p,28)
    return max(abs((elbow-shoulder).length-upper),abs((wrist-elbow).length-lower))


INDEX = Vector((-.028,.166,-.034))


def hand(p,s,skin,label):
    # Wrist and all five digits inherit the same palm transform.
    palm=group(label,(0,0,0),parent=p)
    path=[(Vector((0,y,z)),w,d) for y,z,w,d in
          [(-.029,0,.026,.023),(-.005,0,.032,.023),(.022,-.001,.034,.021),
           (.051,-.004,.041,.019),(.075,-.007,.04,.016),(.094,-.009,.033,.011)]]
    sweep(label+" palm",path,(1,0,0),skin,palm)
    for k,(dx,length,r) in enumerate([(-.028,.166,.0085),(-.009,.174,.0088),
                                     (.01,.167,.0081),(.028,.151,.0072)]):
        x=s*dx
        ridge=.014 if k>0 and motion and label=="Local" else 0
        if ridge:
            length-=.012
        joints=[(x*.89,.074,-.008,r*1.21),(x,.094,-.009,r*1.09),
                (x,.115,-.011+ridge,r*1.04),(x,length-.028,-.021+ridge,r),
                (x,length-.013,-.031+ridge,r*.96),(x,length,-.034+ridge,r),
                (x,length+r*.68,-.034+ridge,.72*r),(x,length+r,-.034+ridge,.1*r)]
        sweep(label+str(k),[(Vector((u,v,z)),rad,rad) for u,v,z,rad in joints],(1,0,0),skin,palm,14)
    thumb=[(-.018,.018,-.004,.018),(-.035,.04,-.012,.015),
           (-.045,.061,-.02,.012),(-.051,.084,-.029,.011),(-.05,.098,-.03,.009),
           (-.049,.104,-.03,.003)]
    sweep(label+" thumb",[(Vector((s*x,y,z)),r,r) for x,y,z,r in thumb],(0,0,1),skin,palm)
    return palm


def seat(p, i):
    block((0,-.983,.426),(.47,.453,.07),wood,p,.019)
    block((0,-.983,.469),(.452,.432,.046),fabric,p,.021)
    block((0,-1.195,.848),(.465,.074,.416),wood,p,.033)
    block((0,-1.161,.85),(.43,.04,.35),fabric,p,.019)
    for s in [-1,1]:
        block((.2*s,-1.182,.465),(.04,.04,.93),wood,p,.006)
        block((.2*s,-.79,.217),(.04,.04,.434),wood,p,.006)
    if not i:
        return
    # Sculptural stand-ins exclusively for comparing silhouettes and sight lines.
    shirt = surface("Cloth",["","287172","993D2A","455275"][i],.82,grain=197)
    skin=surface("Clay",["","D49C75","E5B48D","BD825F"][i],.55)
    hair=surface("Hair",["","35241D","47261F","241D20"][i],.41,grain=90)
    buttons=surface("Collar",["","184341","F0CDA6","262940"][i],.71)
    twill = surface("Twill", "292733", .87, grain=126)
    for s in [-1,1]:
        profile((s*.1,-1.127,.547),[(0,.068,.052),(.087,.108,.076),
              (.255,.101,.066),(.411,.082,.076),(.487,.073,.066),
              (.512,.045,.058)],twill,p,24,(-pi/2,0,0))
        profile((s*.1,-.69,0),[(.062,.054),(.148,.059),(.36,.068),(.504,.08),
              (.56,.071)],twill,p,24)
        block((s*.1,-.625,.055),(.137,.251,.102),dark,p,.041)
    a = [0,.42,-.19,-.35][i]
    g=group("Seated silhouette", (0,-.976,0),a*.3,p)
    w=[0,.193,.171,.214][i]
    profile((0,0,0),[(.503,.167,.14),(.655,.146,.126),(.753,w-.021,.141),
                     (.873,w,.147),(.968,w+.006,.115),(.994,w-.017,.103),
                     (1.021,.105,.079),(1.025,.071,.06)],shirt,g)
    profile((0,0,1),[(0,.07),(.068,.052),(.131,.058)],skin,g)
    profile((0,0,.985),[(0,.094,.089),(.025,.085,.074),(.052,.071,.068),
                        (.063,.072,.068),(.067,.063,.06)],buttons,g)
    if i==2:
        for s in [-1,1]:
            line([(s*.067,.03,1.039),(s*.079,.083,1.006),(s*.012,.131,.92)],.008,buttons,g)
        disc((0,.141,.9),.012,.008,brass,g,rot=(pi/2,0,0))
    for s in [-1,1]:
        shoulder = g.location + g.rotation_euler.to_matrix() @ Vector((s*(w-.014),.002,.936))
        wrist = Vector((s*.282,-.678+.013*s*(i-2),.795))
        label=f"Guest {i} side {s}"
        sleeve(label,p,s,shoulder,wrist,shirt,buttons)
        palm=hand(p,s,skin,label)
        palm.location=wrist
        palm.rotation_euler.z=s*.028
    h=group("Head", (0,.017,1.069),a,g)
    h.rotation_euler.x = [.0,-.052,-.038,-.12][i]
    h.scale=(1,1,[1,1,.975,1.04][i])
    profile((0,0,0),[(.009,.022,.04,0,.046),(.022,.046,.063,0,.029),
            (.047,.064,.078,0,.015),(.088,.076,.089,0,.006),
            (.117,.081,.092),(.148,.08,.097),(.184,.077,.093),
            (.212,.067,.072),(.232,.045,.049),(.24,.017,.023)],skin,h)
    profile((0,.086,.077),[(0,.01,.011),(.006,.016,.022),(.014,.013,.028),
                         (.028,.009,.02),(.058,.007,.007)],skin,h,16)
    for s in [-1,1]:
        profile((s*.077,-.002,.069),[(0,.009),(.019,.015,.017),(.051,.016,.02),(.064,.005)],skin,h,16)
        eye = group("Look", (s*.033,.087,.115),-s*.412,h)
        profile((0,0,0),[(-.005,.009,.002),(0,.016,.005),(.006,.008,.002)],ivory,eye,16)
        disc((-.001,.005,.0005),.0055,.002,hair,eye,20,(pi/2,0,0))
        line([(-.015,.002,0),(0,.006,.0057),(.015,.002,0)],.0015,hair,eye)
        line([(s*.017,.096,.134),(s*.034,.092,.139),(s*.054,.077,.134)],.0034,hair,h)
        if i==2:
            disc((s*.082,.003,.069),.009,.008,gold,h,rot=(0,pi/2,0))
        if i==1:
            line([(s*.035+.027*cos(t*pi/16),.105-s*.009*cos(t*pi/16),
                   .115+.024*sin(t*pi/16)) for t in range(32)],.0021,black,h,True)
            line([(s*.061,.097,.12),(s*.086,.012,.123)],.002,black,h)
            line([(0,.103,.119),(s*.009,.103,.118)],.002,black,h)
    line([(-.021,.089,.053),(-.01,.094,.05),(0,.096,.049),(.01,.094,.05),
          (.021,.089,.053)],.00185,books[0],h)
    profile((0,-.019,0),[(.094,.081,.066),(.155,.089,.094),(.188,.089,.116),
            (.218,.078,.099),(.244,.059,.071),(.257,.031,.045),(.26,.009,.018)],hair,h)
    if i==2:
        profile((0,-.059,0),[(-.084,.091,.059),(-.056,.105,.061),(.123,.091,.07),
                                (.196,.081,.058)],hair,h)
        profile((.011,-.061,.203),[(0,.044),(.046,.065),(.084,.053),(.105,.024)],hair,h)
        for s in [-1,1]:
            line([(s*.033,.072,.223),(s*.077,.064,.161),(s*.083,.05,.083),
                  (s*.094,.064,.018),(s*.08,.08,-.056)],.012,hair,h)
    elif i==1:
        for k in range(6):
            line([(-.056,.069-k*.017,.174),(-.037,.086-k*.016,.209),
                  (.03,.075-k*.016,.239),(.071,.03-k*.013,.192)],.019,hair,h)
    else:
        profile((0,.019,0),[(.001,.028,.059),(.022,.058,.08),(.047,.071,.079),
                        (.067,.074,.067),(.105,.081,.049)],hair,h)
        for s in [-1,1]:
            line([(0,.097,.066),(s*.024,.093,.062),(s*.037,.084,.048)],.006,hair,h)
        for j in range(14):
            t=pi*j/7
            profile((.072*cos(t),.088*sin(t)-.014,.155),
                    [(0,.019),(.04,.032),(.074,.024),(.083,.008)],hair,h,12)


room()
table()
for i in range(4):
    anchor=group(f"Place {i}",(0,0,0),i*pi/2)
    seat(anchor,0 if study=="ember" else i)
    if study!="ember":
        rack(anchor,i==0)
camera=bpy.data.cameras.new("Lens")
cam=obj("Camera",camera,(0,-1.27,1.285))
scene.camera=cam
camera.lens=15.7
cam.rotation_euler.x=math.radians(72)
if custom:
    cam.location=(0,-1.137,1.27)
    cam.rotation_euler.x=math.radians(57)
    camera.lens=38
elif study=="board":
    cam.location=(0,-1.23,1.43)
    cam.rotation_euler.x=math.radians(55)
    camera.lens=40
if not motion:
    bpy.ops.render.render(write_still=True)
else:
    folder = Path(args[3]).resolve()
    folder.mkdir(parents=True,exist_ok=True)
    cam.location=(-.31,-1.17,1.388)
    cam.rotation_euler=(Vector((.033,-.521,.874))-cam.location).to_track_quat("-Z","Y").to_euler()
    camera.lens=41
    scene.render.use_persistent_data=True
    cloth=surface("Blue sleeve","2E4852",.75,grain=183)
    cuff=surface("Rib knit","162A32",.82)
    skin=surface("Clay hand","CA926B",.54)
    from mathutils.bvhtree import BVHTree
    palm=hand(None,1,skin,"Local")
    tip=bpy.data.objects["Local0"].data
    index_tree=BVHTree.FromPolygons([v.co for v in tip.vertices],[list(p.vertices) for p in tip.polygons])
    card=bpy.data.objects["Hoa hinge"]
    rest=Vector((.282,-.678,.795))
    start=Vector((.189,-.959,.936))

    def ease(x):
        t=max(0,min(x,1))
        return t*t*t*(10+t*(-15+6*t))

    def pose(frame):
        f=(frame-1)/71
        reach=ease((f-.03)/.34)-ease((f-.64)/.33)
        press=ease((f-.37)/.27)
        angle=-.095+(1.524+.095)*press
        card.rotation_euler.x=angle
        # Follow the top rear edge. Rotate the finger contact normal as the card folds.
        turn=Matrix.Rotation(angle,3,'X')
        surface_point=card.location + turn @ Vector((0,.0005,.088))
        beta = 1.14+.43*press
        normal=Vector((0,cos(beta),sin(beta)))
        palm.rotation_euler=(-reach*(.42-.22*press),0,.028+.33*reach)
        orient=palm.rotation_euler.to_matrix()
        # Use the actual index mesh, with a 0.2 mm tolerance at the card edge.
        estimate=INDEX-orient.transposed()@normal*.0085
        pad=index_tree.find_nearest(estimate)[0]
        target=pad+(estimate-pad).normalized()*.0002
        wrist=rest.lerp(surface_point-orient@target,reach)
        wrist.z+=(.108+.046*press)*sin(pi*reach)
        palm.location=wrist
        err=sleeve("Active",None,1,start,wrist,cloth,cuff)
        touch=(wrist+orient@target-surface_point).length
        return err, touch if .37<=f<=.64 else None, angle

    intersections=[]
    def clearance(frame):
        # Triangle surfaces against the 24 card solids, measured in world coordinates.
        meshes=[o for o in bpy.data.objects if o.type=="MESH" and
                (o.name.startswith("Local") or o.name.startswith("Active"))]
        bpy.context.view_layer.update()
        solids=[o for o in bpy.data.objects if o.type=="MESH" and o.data.materials[0]==paper]
        pts, polys=[],[]
        for o in meshes:
            offset=len(pts)
            pts.extend([o.matrix_world@v.co for v in o.data.vertices])
            polys.extend([[i+offset for i in f.vertices] for f in o.data.polygons])
        bvh=BVHTree.FromPolygons(pts,polys)
        for o in solids:
            shape=BVHTree.FromPolygons([o.matrix_world@v.co for v in o.data.vertices],
                                       [list(f.vertices) for f in o.data.polygons])
            if bvh.overlap(shape):
                intersections.append((frame, o.parent.name))
                print("Intersect", frame, o.parent.name, tuple(round(v,3) for v in o.parent.location))
        edge=card.matrix_world@Vector((0,.0005,.088))
        return bvh.find_nearest(edge)[3]

    frames=[int(v) for v in args[4:]] or list(range(1,73))
    stats=[]
    for frame in range(1,73):
        stats.append((*pose(frame),clearance(frame)))
        if frame in frames:
            scene.render.filepath=str(folder / f"fold-{frame:03}.jpg")
            bpy.ops.render.render(write_still=True)
    contacts=[e[1] for e in stats if e[1] is not None]
    print(f"Max mesh gap at contact {1000*max(e[3] for e in stats if e[1] is not None):.4f} mm")
    print(f"Bone deviation {1000*max(e[0] for e in stats):.5f} mm, "
          f"target error {1000*max(contacts):.5f} mm on {len(contacts)} contact frames")
    if intersections or any(e[0]>.001 or (e[1] is not None and e[3]>.002) for e in stats):
        raise RuntimeError("Fold study failed the sampled bone, card collision or contact test.")
