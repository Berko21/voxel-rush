"""Build the Ash first-person prop. X right, Y forward, Z up, in game units."""
from math import cos, sin, pi
from pathlib import Path
import sys
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / "work"
WORK.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.context.preferences.filepaths.save_version = 0
palette = {}


def material(name, rgb, metal=0.0, rough=.58):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    rgba = [((rgb >> s & 255) / 255) ** 2.2 for s in (16, 8, 0)] + [1]
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = m.diffuse_color = rgba
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Roughness"].default_value = rough
    if name == 'Phosphor':
        bsdf.inputs["Emission Color"].default_value = rgba
        bsdf.inputs["Emission Strength"].default_value = 3
    palette[name] = m
    return name


ink = material('Carbon', 0x121927, .28)
rubber = material('Grip', 0x222633)
steel = material('Blued steel', 0x424f62, .68, .38)
rail = material('Graphite', 0x293346, .61, .45)
edge = material('Brushed edge', 0x8195aa, .79, .28)
pewter = material('Machined', 0x596b80, .7, .31)
brass = material('Brass', 0xe1aa59, .65, .34)
wood = material('Walnut', 0xa54120, .04, .39)
honey = material('Ember', 0xd86528, .06, .35)
grain = material('Heartwood', 0x61251a, .02, .46)
leather = material('Leather', 0x3e4554, 0, .64)
palm = material('Suede', 0x695946)
shell = material('Knuckle plates', 0x616f79, .24)
cloth = material('Twill', 0x364954)
suit = material('Suit', 0xff8326, .06)
glow = material('Phosphor', 0x6fffe2)
verts, faces, colors = [], [], []


def finish(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    used = list(dict.fromkeys(colors))
    for mat in used:
        mesh.materials.append(palette[mat])
    for poly, mat in zip(mesh.polygons, colors):
        poly.material_index = used.index(mat)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    verts.clear()
    faces.clear()
    colors.clear()


def loft(rings, mat):
    n = len(rings[0])
    base = len(verts)
    for ring in rings:
        verts.extend(ring)
    faces.append(tuple(reversed(range(base, base+n))))
    colors.append(mat)
    for _ in rings[1:]:
        for i in range(n):
            a, b = base+i, base+(i+1) % n
            faces.append((a, b, b+n, a+n))
            colors.append(mat)
        base += n
    faces.append(tuple(range(base, base+n)))
    colors.append(mat)


def block(x,y,z,w,d,h,mat,b=.002):
    # Chamfered cross sections along the barrel.
    a, c = w/2, h/2
    b = min(b, a*.9, c*.9)
    shape = [(-a+b,c),(a-b,c),(a,c-b),(a,-c+b),(a-b,-c),(-a+b,-c),(-a,-c+b),(-a,c-b)]
    if not b:
        shape = [(-a,c),(a,c),(a,-c),(-a,-c)]
    loft([[(x+i,y+t,z+j) for i,j in shape] for t in (-d/2,d/2)],mat)


def tube(points, radii, mat, n=8, axis=(1,0,0)):
    rings = []
    points = list(map(Vector,points))
    for i,(p,r) in enumerate(zip(points,radii)):
        t = (points[min(i+1,len(points)-1)]-points[max(i-1,0)]).normalized()
        v = t.cross(Vector(axis)).normalized()
        u = v.cross(t)
        a,b = r if isinstance(r,tuple) else (r,r)
        rings.append([p+u*(a*cos(j*2*pi/n))+v*(b*sin(j*2*pi/n)) for j in range(n)])
    loft(rings,mat)


def rod(a,b,r,mat,n=8):
    axis = (0,1,0) if abs(a[0]-b[0]) > abs(a[1]-b[1])+abs(a[2]-b[2]) else (1,0,0)
    tube([a,b],[r,r],mat,n,axis)


def barrel(y1,y2,z,r,mat,n=12):
    rod((0,y1,z),(0,y2,z),r,mat,n)


# Broad faceted receiver, stamped cover, latch and reinforcing ribs.
block(0,.018,-.009,.138,.464,.117,rail,.014)
block(0,.006,.025,.147,.445,.048,steel,.007)
block(0,.009,.049,.151,.44,.013,ink)
barrel(-.2,.21,.045,.065,steel,14)
for i,y in enumerate([-.182,-.157,-.019,.006,.108,.13]):
    barrel(y,y+.009,.045,.067,pewter if i%2 else rail,14)
block(0,-.207,.031,.134,.029,.127,rail,.031)
block(0,-.223,.055,.078,.013,.039,ink,.01)
block(0,-.23,.054,.049,.012,.022,pewter,.004)
for i in range(4):
    block((i-1.5)*.01,-.237,.054,.003,.003,.016,rail,0)
block(0,-.244,-.017,.107,.055,.078,rubber,.013)
for s in (-1,1):
    block(s*.069,.017,-.036,.007,.39,.012,ink)
    block(s*.074,.02,.022,.005,.27,.023,ink)
    block(s*.077,.07,.023,.005,.12,.009,brass)
    block(s*.061,-.05,.066,.006,.246,.007,pewter)
    for y in [-.179,-.144,.09,.154,.185]:
        rod((s*.067,y,-.011),(s*.074,y,-.011),.008,pewter)
    rod((s*.044,-.221,.013),(s*.044,-.226,.013),.008,edge)
    for i in range(3):
        rod((s*.073,-.135+i*.022,-.017),(s*.073,-.121+i*.022,.005),.005,suit)
block(-.087,.026,.025,.035,.035,.025,pewter)
block(-.11,.026,.025,.024,.053,.028,rail)
# Tangent sight ladder, luminous alignment points.
block(0,.191,.102,.099,.155,.032,rail,.007)
block(0,.183,.122,.066,.12,.011,pewter)
block(0,.174,.128,.018,.103,.003,ink,0)
for i in range(7):
    block(0,.15+i*.012,.13,.026 if i%2 else .045,.003,.002,edge,0)
block(0,.131,.117,.117,.025,.032,ink)
for s in (-1,1):
    block(s*.036,.13,.136,.043,.028,.028,steel,.005)
    rod((s*.031,.112,.137),(s*.031,.116,.137),.006,glow)
    rod((s*.04,.202,.115),(s*.061,.202,.115),.014,pewter)
finish('01 • Receiver')

# Split lacquered handguard with dark grooves, vents and bands.
block(0,.43,-.013,.154,.364,.124,wood,.028)
block(0,.437,.071,.124,.315,.078,honey,.028)
for s in (-1,1):
    block(s*.074,.427,.014,.01,.33,.024,honey,.004)
    for j in range(5):
        block(s*.078,.297+j*.062,.03,.008,.042,.018,ink)
    for j in range(3):
        rod((s*.078,.27,-.012-j*.011),(s*.078,.6,-.021-j*.007),.002,grain,5)
    block(s*.056,.429,.085,.009,.276,.009,wood)
for i in range(4):
    x = -.036+i*.019
    tube([(x,.276,.11),(x+.003,.36,.11),(x-.002,.423,.11),(x+.003,.54,.11),(x,.576,.11)],
         [.0003,.0016,.0009,.0014,.0003],wood,4)
for y in [.251,.605]:
    block(0,y,.014,.162,.035,.19,rail,.035)
    block(0,y+.012,.016,.164,.006,.192,pewter,.035)
barrel(.61,.932,.012,.032,rail)
barrel(.6,.716,.084,.028,pewter)
for y in [.632,.652,.672]:
    barrel(y,y+.01,.084,.031,rail)
rod((0,.705,.086),(0,.768,.012),.032,steel)
barrel(.72,.774,.012,.041,steel)
barrel(.807,.859,.012,.044,steel)
barrel(.86,.926,.012,.043,rail)
barrel(.919,.94,.012,.045,pewter)
barrel(.939,.941,.012,.029,ink)
rod((0,.619,-.035),(0,.845,-.035),.007,pewter)
block(0,.833,.077,.036,.05,.119,steel,.006)
block(0,.833,.143,.009,.016,.04,ink)
block(0,.824,.158,.009,.006,.011,suit)
for s in (-1,1):
    tube([(0,.833,.102),(s*.041,.833,.124),(s*.041,.833,.155),(s*.026,.833,.175)],
         [.013,.01,.009,.008],rail,6,axis=(0,1,0))
finish('02 • Walnut and front sight')

# Curved magazine, longitudinal embossing, guard and grip.
mag = [(0,.126,-.05),(0,.129,-.15),(0,.15,-.25),(0,.193,-.34),(0,.25,-.42)]
tube(mag,[(.057,.099)]*5,rail,10)
for s in [-1,1]:
    for j in [-.045,0,.045]:
        tube([(s*.054,y+j,z) for x,y,z in mag],[.006]*5,steel,6)
tube([(0,.236,-.40),(0,.256,-.43)],[(.065,.112)]*2,ink,10)
tube([(0,-.117,-.049),(0,-.178,-.255)],[(.049,.066)]*2,rubber)
tube([(0,-.094,-.06),(0,-.072,-.133),(0,.012,-.133),(0,.038,-.06)],[.009]*4,steel)
tube([(0,-.04,-.06),(0,-.055,-.095),(0,-.042,-.112)],[.008]*3,pewter)
finish('03 • Magazine and grip')

# Left sleeve comes up diagonally from below the camera.
tube([(-.54,-.18,-.405),(-.379,.013,-.302),(-.315,.088,-.276),(-.27,.16,-.235),
      (-.233,.21,-.213)], [.117,.129,.105,.115,.088],cloth,10)
for i,(x,y,z) in enumerate([(-.33,.078,-.28),(-.284,.141,-.245),(-.254,.18,-.227)]):
    rod((x,y,z),(x+.011,y+.014,z+.008),[.119,.116,.106][i],rail,10)
rod((-.259,.175,-.23),(-.192,.258,-.186),.097,ink,10)
rod((-.236,.204,-.214),(-.222,.222,-.204),.101,suit,10)
rod((-.204,.24,-.195),(-.177,.273,-.17),.093,leather,10)
# Raised protective plate and contrasting tape on the wrist.
tube([(-.306,.161,-.135),(-.261,.222,-.106)],[(.058,.015)]*2,ink,8)
tube([(-.301,.169,-.123),(-.269,.211,-.103)],[(.045,.01)]*2,shell,8)
for i in range(3):
    x = -.305+i*.014
    rod((x,.187,-.106),(x+.009,.201,-.098),.004,suit,5)
finish('04 • Support sleeve')

tube([(-.199,.248,-.186),(-.152,.308,-.126),(-.105,.381,-.099),(-.088,.458,-.093)],
     [(.082,.07),(.092,.083),(.099,.076),(.075,.066)],leather,10)
# Four curled fingers under the fore-end, with padding and seams.
for j in range(4):
    y = .315+j*.049
    tip = .007-abs(2-j)*.012
    tube([(-.116,y,-.104),(-.043,y,-.112),(.052,y,-.1),(.094,y,-.067),(.096,y,tip)],
         [.024,.027,.026,.024,.019],palm,7,axis=(0,1,0))
    rod((.094,y,-.071),(.096,y,tip),.022,rubber,7)
    rod((-.132,y,-.105),(-.129,y,-.078),.026,rail,7)
tube([(-.164,.301,-.103),(-.152,.322,-.032),(-.119,.361,.003),(-.11,.427,.021),(-.099,.45,.02)],
     [.049,.047,.038,.033,.022],leather,9)
rod((-.133,.349,-.004),(-.12,.395,.015),.035,rail,8)
rod((-.119,.399,.019),(-.109,.439,.02),.032,rubber,8)
for j in range(3):
    rod((-.198+j*.006,.287+j*.025,-.08),(-.169+j*.006,.31+j*.025,-.039),.01,shell,6)
tube([(-.17,.303,-.127),(-.162,.38,-.115),(-.126,.45,-.108)],
     [(.056,.067),(.049,.06),(.033,.045)],leather,8)
finish('05 • Support glove')

# Right hand around the pistol grip; index rests along the guard.
tube([(.33,-.48,-.345),(.237,-.345,-.28),(.166,-.262,-.224),(.126,-.212,-.178)],
     [.12,.109,.114,.081],cloth,10)
rod((.18,-.278,-.237),(.12,-.21,-.183),.099,rubber,10)
rod((.163,-.26,-.222),(.15,-.244,-.209),.102,suit,10)
tube([(.132,-.224,-.181),(.088,-.171,-.138),(.059,-.118,-.144),(.05,-.086,-.145)],
     [.088,.088,.083,.065],leather,9)
for j in range(3):
    z = -.128-j*.039
    y = -.116-j*.011
    tube([(.066,y,z),(.042,y+.053,z),(-.02,y+.063,z),(-.061,y+.029,z),(-.063,y-.031,z)],
         [.027,.026,.024,.022,.02],rubber,7,axis=(0,0,1))
    rod((.074,y,z),(.07,y+.034,z),.021,shell,6)
tube([(.071,-.116,-.115),(.073,-.058,-.087),(.057,-.004,-.083),(.035,.015,-.082)],
     [.026,.023,.02,.016],leather,7)
tube([(.065,-.17,-.119),(-.015,-.189,-.118),(-.071,-.161,-.101),(-.085,-.112,-.091)],
     [.053,.047,.04,.032],leather,8)
rod((-.085,-.138,-.093),(-.085,-.101,-.091),.027,rubber,8)
finish('06 • Trigger glove')

dest = ROOT / "public" / "models" / "ash.glb"
dest.parent.mkdir(exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(dest), export_format='GLB', export_yup=True,
                          export_normals=False, export_texcoords=False, export_animations=False,
                          export_cameras=False, export_lights=False)
print('Asset:', dest.stat().st_size, 'bytes')


def studio():
    # Staging lives exclusively in the editable file, outside the game export.
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 56
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 1520
    scene.render.resolution_y = 880
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.world = bpy.data.worlds.new('Night')
    scene.world.color = (.12,.16,.26)
    target = Vector((-.04,.245,-.128))

    def aim(obj, point):
        obj.rotation_euler = (Vector(point)-obj.location).to_track_quat('-Z','Y').to_euler()

    def softbox(pos,power,size,rgb):
        bpy.ops.object.light_add(type='AREA',location=pos)
        lamp = bpy.context.object
        lamp.data.energy, lamp.data.shape, lamp.data.size = power,'DISK',size
        lamp.data.color = rgb
        aim(lamp, target)

    softbox((-1.15,-.3,1.8),81,1.25,(.72,.85,1))
    softbox((.67,.9,.65),87,.72,(1,.39,.13))
    softbox((.7,-1,.35),74,.75,(.36,.67,1))
    softbox((-.84,1.4,.03),18,.5,(.61,.76,1))
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.59))
    bpy.context.object.name = 'Studio floor'
    bpy.context.object.data.materials.append(palette[material('Slate',0x1c2738,.1,.6)])
    bpy.ops.object.camera_add(location=(-1.57,-.78,.84))
    camera = scene.camera = bpy.context.object
    camera.data.lens = 44
    aim(camera,target)
    for obj in scene.objects:
        obj.select_set(False)
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            area.spaces.active.region_3d.view_perspective = 'CAMERA'
            area.spaces.active.shading.color_type = 'MATERIAL'
    scene.render.filepath = '//Ash-Studio.png'
    bpy.ops.wm.save_as_mainfile(filepath=str(WORK / 'Ash.blend'),compress=True)
    bpy.ops.render.render(write_still=True)


if '--studio' in sys.argv:
    studio()
