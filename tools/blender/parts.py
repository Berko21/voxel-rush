"""Build shared first-person props. X right, Y forward, Z up, in game units."""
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


def complete(name):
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
    if name == 'Ash':
        # Twin stitched seams, wrist buckle and segmented forearm protection.
        rod((-.369,.022,-.301),(-.349,.048,-.291),.115,rubber,10)
        rod((-.351,.047,-.291),(-.344,.057,-.288),.114,suit,10)
        for i in range(5):
            a=(-.394+i*.019,.035+i*.02,-.204+i*.009)
            rod(a,(a[0]+.011,a[1]+.01,a[2]+.005),.0035,edge,4)
        block(-.281,.202,-.117,.044,.04,.019,rail,.008)
        block(-.281,.203,-.106,.032,.021,.007,suit,0)
    finish('04 • Support sleeve')

    tube([(-.199,.248,-.186),(-.152,.308,-.126),(-.105,.381,-.099),(-.088,.458,-.093)],
         [(.082,.07),(.092,.083),(.099,.076),(.075,.066)],leather,10)
    if name == 'Ash':
        finish('05 • Support glove')
    # Four curled fingers under the fore-end, with padding and seams.
    for j in range(4):
        y = .315+j*.049
        tip = .007-abs(2-j)*.012
        tube([(-.116,y,-.104),(-.043,y,-.112),(.052,y,-.1),(.094,y,-.067),(.096,y,tip)],
             [.024,.027,.026,.024,.019],palm,7,axis=(0,1,0))
        rod((.094,y,-.071),(.096,y,tip),.022,rubber,7)
        rod((-.132,y,-.105),(-.129,y,-.078),.026,rail,7)
        if name == 'Ash':
            finish('Finger'+str(j))
    tube([(-.164,.301,-.103),(-.152,.322,-.032),(-.119,.361,.003),(-.11,.427,.021),(-.099,.45,.02)],
         [.049,.047,.038,.033,.022],leather,9)
    rod((-.133,.349,-.004),(-.12,.395,.015),.035,rail,8)
    rod((-.119,.399,.019),(-.109,.439,.02),.032,rubber,8)
    for j in range(3):
        rod((-.198+j*.006,.287+j*.025,-.08),(-.169+j*.006,.31+j*.025,-.039),.01,shell,6)
    tube([(-.17,.303,-.127),(-.162,.38,-.115),(-.126,.45,-.108)],
         [(.056,.067),(.049,.06),(.033,.045)],leather,8)
    if name == 'Ash':
        for j in range(3):
            x=-.196+j*.013
            y=.3+j*.046
            rod((x,y,-.114),(x+.019,y+.022,-.063),.018,rubber,6)
            rod((x-.007,y,-.107),(x+.007,y+.016,-.071),.013,steel,6)
            rod((x-.012,y+.004,-.081),(x-.008,y+.01,-.071),.004,suit,5)
    finish('Thumb' if name == 'Ash' else '05 • Support glove')

    # Right hand around the pistol grip; index rests along the guard.
    tube([(.33,-.48,-.345),(.237,-.345,-.28),(.166,-.262,-.224),(.126,-.212,-.178)],
         [.12,.109,.114,.081],cloth,10)
    rod((.18,-.278,-.237),(.12,-.21,-.183),.099,rubber,10)
    rod((.163,-.26,-.222),(.15,-.244,-.209),.102,suit,10)
    if name == 'Ash':
        finish('09 • Right sleeve')
    tube([(.132,-.224,-.181),(.088,-.171,-.138),(.059,-.118,-.144),(.05,-.086,-.145)],
         [.088,.088,.083,.065],leather,9)
    for j in range(3):
        z = -.128-j*.039
        y = -.116-j*.011
        tube([(.066,y,z),(.042,y+.053,z),(-.02,y+.063,z),(-.061,y+.029,z),(-.063,y-.031,z)],
             [.027,.026,.024,.022,.02],rubber,7,axis=(0,0,1))
        rod((.074,y,z),(.07,y+.034,z),.021,shell,6)
    if name == 'Ash':
        for j in range(3):
            z=-.123-j*.038
            rod((.09,-.143,z),(.11,-.189,z-.018),.013,ink,6)
            rod((.092,-.145,z+.008),(.103,-.174,z-.004),.0074,shell,6)
        rod((.19,-.3,-.247),(.198,-.314,-.25),.114,steel,10)
        finish('06 • Trigger glove')
    tube([(.071,-.116,-.115),(.073,-.058,-.087),(.057,-.004,-.083),(.035,.015,-.082)],
         [.026,.023,.02,.016],leather,7)
    if name == 'Ash':
        finish('Index')
    tube([(.065,-.17,-.119),(-.015,-.189,-.118),(-.071,-.161,-.101),(-.085,-.112,-.091)],
         [.053,.047,.04,.032],leather,8)
    rod((-.085,-.138,-.093),(-.085,-.101,-.091),.027,rubber,8)
    finish('Trigger' if name == 'Ash' else '06 • Trigger glove')

    dest = ROOT / "public" / "models" / f"{name.lower()}.glb"
    dest.parent.mkdir(parents=True,exist_ok=True)
    if name == 'Ash':
        from rig import ash, export_rig
        names = {'00':'Receiver','01':'Receiver','02':'Receiver','03':'Receiver',
                 '04':'Sleeve','05':'Palm','06':'Trigger','07':'Mag','08':'Bolt','09':'Trigger'}
        export_rig('Rush.AK',dest,ash(),lambda key: names.get(key[:2],key))
    else:
        bpy.ops.export_scene.gltf(filepath=str(dest), export_format='GLB', export_yup=True,
                              export_normals=False, export_texcoords=False, export_animations=False,
                              export_cameras=False, export_lights=False)
    print('Asset:', dest.stat().st_size, 'bytes')


    if "--studio" in sys.argv:
        studio(name)


def studio(name):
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
    scene.render.filepath = f'//{name}-Studio.png'
    bpy.ops.wm.save_as_mainfile(filepath=str(WORK / f'{name}.blend'),compress=True)
    bpy.ops.render.render(write_still=True)
