"""Build the three regular enemies. +Y faces the player and +Z is up."""
from pathlib import Path
import sys
from math import sin, cos, pi
import bpy
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from parts import (WORK, ROOT, scene, material, finish, block, rod, tube, loft,
                   ink, steel, pewter, rubber, rail, brass, edge, leather, palette)

red = material('Vermilion', 0xd43822)
rust = material('Torn canvas', 0x81201f)
gold = material('Reflector tape', 0xf8aa35, .12)
skin = material('Lichen', 0x9da980)
sinew = material('Sinew', 0x5c735d)
jaw = material('Ashen skin', 0xc9ca99)
teeth = material('Bone', 0xf6dfaf)
mouth = material('Maw', 0x2c1020)
denim = material('Denim', 0x353c56)
boots = material('Waxed leather', 0x342a30)
khaki = material('Khaki', 0x8c7756)
olive = material('Ballistic weave', 0x585942)
sand = material('Ceramic', 0xc4a778, .22)
wine = material('Plum', 0x773753)
rose = material('Signal tape', 0xe13d71)
scarlet = material('Carmine enamel', 0xb61937, .41, .32)
blaze = material('Bright red', 0xfa3330, .3)
snow = material('Enamel', 0xcbd1db, .39)


def light(name, color, power=3):
    key = material(name, color)
    m = palette[key]
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Emission Color'].default_value = m.diffuse_color
    bsdf.inputs['Emission Strength'].default_value = power
    return key


acid = light('Sulphur', 0xe4ff31)
laser = light('Scanner', 0xff131b, 4)
pink = light('Infrared', 0xff3071)
hot = light('Hot', 0xffc998, 5)
actors = {}


def piece(name, pivot=(0,0,0)):
    # Retain a true local pivot for each limb. Names must be unique within one GLB.
    finish(name)
    obj = scene.objects[name]
    obj.data.transform(Matrix.Translation(-Vector(pivot)))
    obj.location = pivot
    current.append(obj)


def rings(x,y,rows,mat,n=8):
    loft([[(x+rx*cos(2*pi*i/n+pi/n),y+dy+ry*sin(2*pi*i/n+pi/n),z)
           for i in range(n)] for z,rx,ry,dy in rows],mat)


def ball(x,y,z,a,b,c,mat,n=7):
    rings(x,y,[(z+c*h,a*r,b*r,0) for h,r in
          [(-1,.37),(-.45,.92),(.26,1),(.8,.72),(1,.32)]],mat,n)


def spike(a,b,r,mat):
    tube([a,b],[r,.003],mat,5,axis=(0,1,0) if abs(a[0]-b[0]) > abs(a[2]-b[2]) else (1,0,0))


def beam(a,b,r,mat):
    rod(a,b,r,mat,6)


def legs(tactical):
    for s,side in [(-1,'L'),(1,'R')]:
        x = .158*s
        knee = .19*s
        ankle = .214*s
        tube([(x,0,.79),(x,0,.648),(knee,.062,.45)],
             [.131,.144 if tactical else .119,.11 if tactical else .093],olive if tactical else denim,7)
        tube([(knee,.062,.456),(knee,.01,.32),(ankle,-.025,.142)],
             [.106,.12 if tactical else .091,.083],rail if tactical else denim,7)
        if tactical:
            block(knee,.14,.428,.193,.095,.218,ink,.045)
            block(knee,.192,.43,.148,.041,.15,khaki,.028)
            block(knee,.215,.444,.114,.01,.025,sand,0)
            block(x+s*.123,-.008,.62,.082,.188,.178,khaki,.014)
            block(x+s*.125,-.008,.68,.089,.205,.043,olive,.014)
            rod((ankle,-.027,.117),(ankle,-.015,.265),.116,boots,8)
        else:
            ball(knee,.122,.454,.081,.054,.079,sinew)
            beam((knee-.084,.153,.414),(knee+.084,.149,.442),.021,leather)
            rod((ankle,-.013,.184),(ankle,-.006,.245),.099,rust if s == 1 else leather,7)
        block(ankle,.041,.082,.218,.367,.126,boots if tactical else rust,.036)
        block(ankle,.04,.033,.23,.384,.052,ink,.015)
        block(ankle,.166,.09,.217,.131,.084,rubber,.024)
        block(ankle,.224,.055,.193,.014,.022,steel if tactical else gold,0)
        piece('Leg'+side,(x,0,.76))


def runner():
    legs(False)
    # Forward lean, exposed ribcage, torn jacket and high collar.
    rings(0,0,[(.642,.225,.153,-.05),(.79,.26,.16,-.045),(.94,.17,.14,.01)],denim)
    rings(0,0,[(.83,.18,.128,.005),(1.02,.196,.154,.035),
               (1.25,.305,.19,.082),(1.39,.32,.176,.104),(1.48,.147,.13,.136)],sinew)
    rings(0,0,[(.774,.267,.173,-.04),(.831,.258,.17,-.03)],boots)
    block(0,.146,.805,.133,.032,.066,brass,.012)
    block(0,-.077,1.202,.46,.216,.477,rust,.082)
    for s in [-1,1]:
        tube([(.236*s,-.022,.84),(.199*s,.04,1.05),(.26*s,.083,1.34),(.222*s,.09,1.455)],
             [(.072,.122),(.067,.14),(.114,.214),(.097,.165)],red,7)
        beam((s*.133,.183,1.064),(s*.19,.277,1.353),.016,gold)
        for j in range(3):
            z = 1.274-j*.072
            beam((s*.027,.273-j*.019,z),(s*(.147-j*.018),.252-j*.02,z+.036),.021,skin)
            spike((s*(.19+.043*j),.028,.916),(s*(.18+.069*j),-.03,.646+.091*((j+1)%2)),.066,rust)
        tube([(s*.291,.016,1.308),(s*.246,.027,1.509),(s*.164,.047,1.588)],
             [.123,.134,.103],rust,7)
        for i in range(2):
            spike((s*(.25+.059*i),0,1.49),(s*(.326+.1*i),-.132,1.75-.114*i),.061,jaw)
    ball(0,-.029,1.485,.254,.21,.168,rust)
    # Skull with sunken sockets, angular glowing eyes, teeth and split jaw.
    rings(0,.234,[(1.423,.118,.118,.062),(1.554,.2,.18,.041),(1.708,.244,.21,.007),
                  (1.836,.215,.189,-.024),(1.91,.132,.123,-.049)],skin,9)
    ball(0,.411,1.529,.15,.078,.106,mouth,8)
    ball(0,.413,1.445,.149,.08,.053,sinew,8)
    for s in [-1,1]:
        beam((s*.154,.394,1.58),(s*.107,.463,1.453),.036,jaw)
        beam((s*.022,.439,1.664),(s*.154,.405,1.714),.062,ink)
        beam((s*.044,.488,1.668),(s*.14,.453,1.708),.028,acid)
        beam((s*.024,.465,1.711),(s*.181,.399,1.78),.036,sinew)
        beam((s*.085,.433,1.596),(s*.183,.392,1.629),.029,jaw)
        spike((s*.197,.221,1.627),(s*.3,.154,1.728),.055,sinew)
        for j in range(3):
            x = s*(.021+.035*j)
            spike((x,.484,1.591),(x,.496,1.553-.013*(j%2)),.018,teeth)
            spike((x,.481,1.471),(x,.492,1.493+.014*j),.017,teeth)
    spike((0,.446,1.668),(0,.489,1.598),.035,sinew)
    for i in range(3):
        beam((-.125+i*.038,.365,1.841),(-.08+i*.038,.413,1.778),.011,rust)
    piece('Body')
    for s,side in [(-1,'L'),(1,'R')]:
        shoulder = (s*.345,.061,1.342)
        ball(*shoulder,.161,.181,.178,red)
        elbow = (s*.484,.092,1.057)
        tube([shoulder,(s*.417,.064,1.19),elbow],[.153,.116,.084],red if s == 1 else sinew,7)
        beam((s*.473,.044,1.253),(s*.48,.146,1.253),.028,gold)
        tube([elbow,(s*.515,.262,1.002),(s*.491,.52,1.006)],
             [.081,.105,.064],skin,7)
        for j in range(2):
            spike((s*.56,.201+.093*j,1.02),(s*.686,.155+.104*j,1.06),.049,sinew)
        rod((s*.493,.441,1.001),(s*.491,.501,1.005),.088,boots,7)
        ball(s*.488,.583,1.013,.096,.117,.078,sinew)
        for i in range(4):
            x = s*(.413+i*.052)
            b = (x+s*(i-1)*.015,.746-.023*abs(1-i),1.025-.019*i)
            beam((x,.609,1.035-.009*i),b,.024,skin)
            spike(b,(b[0]-.013*s,b[1]+.035,b[2]-.093),.025,jaw)
        beam((s*.445,.588,1.031),(s*.34,.664,.976),.029,skin)
        piece('Arm'+side,shoulder)


def shooter():
    legs(True)
    rings(0,0,[(.65,.255,.178,0),(.85,.297,.218,0),(1.28,.361,.228,0),
               (1.426,.294,.202,0)],olive)
    block(0,-.236,1.119,.501,.285,.559,rail,.046)
    block(0,-.38,1.127,.41,.056,.382,khaki,.033)
    block(0,.193,1.188,.552,.187,.435,khaki,.062)
    block(0,.287,1.245,.39,.043,.202,olive,.021)
    block(0,.31,1.288,.23,.022,.044,rose,0)
    for i in range(4):
        block((i-1.5)*.142,.211,.913,.124,.119,.203,boots,.018)
        block((i-1.5)*.142,.273,.956,.114,.036,.087,khaki,.008)
        block((i-1.5)*.142,.296,.942,.024,.012,.06,ink,0)
    for s in [-1,1]:
        beam((s*.211,-.068,1.423),(s*.212,.194,1.341),.069,rail)
        block(s*.215,.273,1.25,.064,.045,.286,rail,.01)
        block(s*.215,.311,1.334,.069,.02,.061,pewter)
        block(s*.327,-.026,.868,.152,.205,.193,boots,.021)
        block(s*.327,-.026,.929,.173,.207,.062,olive,.012)
        ball(s*.366,.008,1.292,.159,.204,.17,olive,8)
        block(s*.421,.047,1.35,.176,.367,.199,khaki,.042)
        block(s*.42,.237,1.354,.139,.02,.047,rose)
        block(s*.468,.032,1.281,.101,.29,.082,rail,.012)
        block(s*.283,.027,1.669,.089,.204,.24,ink,.025)
        block(s*.304,.075,1.665,.069,.159,.173,pewter,.012)
        tube([(s*.193,.271,1.503),(s*.293,.231,1.423),(s*.343,.076,1.409),
              (s*.261,-.204,1.337)], [.039,.04,.034,.035],rubber,7)
    # Damaged helmet, violet lenses and paired respirator filters.
    ball(0,.046,1.611,.288,.264,.305,ink,9)
    rings(0,.01,[(1.733,.326,.328,0),(1.894,.295,.3,-.012),
          (1.975,.219,.204,-.026),(2.004,.114,.132,-.024)],khaki,10)
    rings(0,.01,[(1.727,.341,.332,0),(1.78,.338,.343,0)],rail,10)
    block(0,.254,1.783,.584,.211,.069,olive,.02)
    block(0,.318,1.854,.175,.052,.135,ink,.013)
    block(0,.349,1.86,.094,.025,.078,pewter,.014)
    for i in range(3):
        beam((.111+i*.037,.301,1.788),(.147+i*.033,.255,1.893-.027*i),.012,boots)
    for s in [-1,1]:
        x = s*.127
        rod((x,.205,1.67),(x,.336,1.67),.113,rail,10)
        rod((x,.332,1.67),(x,.356,1.67),.09,steel,10)
        rod((x,.351,1.67),(x,.366,1.67),.073,wine,10)
        rod((x,.364,1.67),(x,.373,1.67),.05,pink,9)
        block(x-.019,.375,1.691,.027,.008,.013,snow)
        for a,b,r,mat in [(.198,.299,.09,rail),(.298,.337,.094,rose),
                          (.335,.371,.087,steel),(.37,.383,.068,ink)]:
            rod((s*.186,a,1.5),(s*.186,b,1.5),r,mat,9)
        for i in [-1,0,1]:
            block(s*.186+i*.031,.385,1.501,.011,.006,.072,pewter,0)
    ball(0,.292,1.525,.119,.123,.129,steel,8)
    for i in [-1,0,1]:
        block(0,.416,1.511+.031*i,.122,.008,.013,ink,0)
    beam((.208,-.27,1.36),(.253,-.263,1.947),.012,ink)
    rod((.253,-.263,1.947),(.257,-.263,1.979),.018,rose,6)
    piece('Body')
    # Gun and forearms pivot together; muzzle meets the existing warning marker.
    for s in [-1,1]:
        end = (.11,.44,.996) if s == 1 else (-.048,.822,1.051)
        elbow = (s*.414,.264,.932)
        tube([(s*.36,.053,1.24),elbow,end],[.129,.123,.079],olive,7)
        ball(*elbow,.115,.126,.11,rail)
        ball(*end,.116,.12,.117,boots)
    block(0,.532,1.136,.177,.756,.185,ink,.024)
    block(0,.754,1.144,.186,.468,.111,steel,.018)
    block(0,.574,1.259,.124,.201,.087,rail,.015)
    block(0,.677,1.262,.086,.014,.045,pink)
    block(0,.547,.957,.115,.16,.265,rubber,.023)
    rod((0,.877,1.138),(0,1.274,1.138),.057,ink)
    for s in [-1,1]:
        for i in range(5):
            block(.093*s,.719+i*.05,1.154,.016,.022,.068,rail,0)
    rod((0,1.176,1.138),(0,1.305,1.138),.083,steel)
    rod((0,1.271,1.138),(0,1.311,1.138),.079,pink)
    rod((0,1.308,1.138),(0,1.317,1.138),.049,ink)
    piece('Weapon',(0,.06,1.14))


def drone():
    # Suspended scanner, stepped armour, two shrouded counter-rotating fans.
    block(0,-.03,.028,1.046,.788,.475,rail,.141)
    block(0,-.029,.198,1.134,.821,.296,scarlet,.113)
    block(0,.312,.236,.987,.233,.123,blaze,.044)
    block(0,-.015,.345,.592,.669,.073,rubber,.024)
    for i in range(6):
        block(0,-.222+.078*i,.388,.364,.036,.018,pewter,0)
    block(0,-.062,-.226,.768,.532,.208,rubber,.061)
    for y,y2,r,mat in [(.28,.436,.277,ink),(.433,.461,.24,steel),
                         (.457,.475,.209,scarlet),(.47,.49,.176,laser),
                         (.485,.507,.146,mouth),(.501,.53,.109,laser),(.525,.539,.066,hot)]:
        rod((0,y,0),(0,y2,0),r,mat,14)
    for s in [-1,1]:
        x = .949*s
        block(s*.411,.365,.005,.195,.079,.203,ink,.032)
        for i in range(3):
            block(s*.412,.407,-.056+i*.055,.137,.023,.021,laser,0)
        block(s*.428,.106,-.219,.181,.416,.148,steel,.021)
        block(s*.428,.326,-.218,.158,.025,.062,blaze,.01)
        beam((s*.369,-.218,.179),(s*.54,-.484,.497),.021,steel)
        beam((s*.54,-.484,.497),(s*.565,-.523,.546),.022,laser)
        block(s*.71,0,.089,.514,.273,.16,steel,.032)
        block(s*.75,0,.166,.445,.142,.091,scarlet,.019)
        rod((x,0,-.155),(x,0,.273),.133,ink,9)
        rod((x,0,-.176),(x,0,-.102),.139,laser,9)
        rod((x,0,-.196),(x,0,-.163),.102,ink,9)
        # Open ducts; bands are solid trapezoids, never a filled disc.
        for i in range(16):
            a,b = [2*pi*q/16 for q in (i,i+1)]
            loft([[(x+r*cos(t),r*sin(t),h) for t,r in
                   [(a,.464),(a,.54),(b,.54),(b,.464)]] for h in [.108,.259]],
                 snow if i in (2,3,10) else scarlet if i%4 else rail)
        for j in range(3):
            a = j*2*pi/3
            beam((x,0,.101),(x+.512*cos(a),.512*sin(a),.134),.027,steel)
    piece('Body')
    for s,side in [(-1,'L'),(1,'R')]:
        x = s*.949
        for i in range(3):
            a = 2*pi*i/3
            def blade(t,r,w):
                return (x+r*cos(t)-w*sin(t),r*sin(t)+w*cos(t))
            path = [blade(a,.045,-.05),blade(a,.422,-.069),
                    blade(a,.45,.011),blade(a,.102,.059)]
            loft([[(u,v,z) for u,v in path] for z in [.219,.25]],pewter)
            beam((*blade(a,.398,-.063),.256),(*blade(a,.398,.016),.256),.012,gold)
        rod((x,0,.215),(x,0,.288),.129,ink,10)
        rod((x,0,.276),(x,0,.315),.081,blaze,10)
        piece('Fan'+side,(x,0,.241))


for key,build in [('runner',runner),('drone',drone),('shooter',shooter)]:
    # Blender enforces unique object names even across collections. Prefix for export.
    current = []
    build()
    bpy.ops.object.select_all(action='DESELECT')
    for obj in current:
        obj.name = key + '.' + obj.name
        obj.select_set(True)
    actors[key] = current
    path = ROOT / 'public' / 'models' / (key + '.glb')
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', use_selection=True,
        export_yup=True, export_normals=False, export_texcoords=False, export_animations=False)
    print(key, path.stat().st_size, 'bytes')


def studio():
    # Pose only after writing the neutral runtime meshes.
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 32
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 1728
    scene.render.resolution_y = 972
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.world = bpy.data.worlds.new('Night')
    scene.world.color = (.09,.13,.22)
    for key,pos,turn in [('runner',(1.65,.06,0),.39),('shooter',(-1.65,0,0),-.49),
                         ('drone',(0,-.28,1.64),-.17)]:
        group = bpy.data.objects.new(key.title(), None)
        scene.collection.objects.link(group)
        group.location = pos
        group.rotation_euler.z = turn
        if key == 'drone':
            group.rotation_euler.x = -.236
            group.rotation_euler.y = -.074
            group.scale = (.755,)*3
        for obj in actors[key]:
            obj.parent = group
            part = obj.name.split('.')[1]
            if key == 'runner':
                obj.rotation_euler.x = {'ArmR':.38,'ArmL':-.25,'LegL':.16,'LegR':-.23}.get(part,0)
            if key == 'shooter' and part == 'Weapon':
                obj.rotation_euler.x = -.18
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,0))
    bpy.context.object.data.materials.append(palette[material('Volcanic slate',0x202a39,.27,.43)])

    def aim(obj,p):
        obj.rotation_euler = (Vector(p)-obj.location).to_track_quat('-Z','Y').to_euler()

    def lamp(pos,power,size,rgb,target=(0,0,1.1)):
        bpy.ops.object.light_add(type='AREA',location=pos)
        obj = bpy.context.object
        obj.data.energy, obj.data.shape, obj.data.size = power,'DISK',size
        obj.data.color = rgb
        aim(obj,target)

    lamp((1.8,3.8,5),480,4,(.79,.88,1))
    lamp((-3.5,2.1,2.2),180,3,(.6,.76,1))
    lamp((2,-2,3),530,2.1,(1,.32,.12),(1.6,0,1))
    lamp((-2,-1.9,3),640,2.0,(.22,.57,1),(-1.65,0,1))
    lamp((0,-1.4,3.8),180,2,(.5,.72,1))
    lamp((0,-.18,1.34),15,.64,(1,.018,.028),(0,0,0))
    bpy.ops.object.camera_add(location=(0,8.8,2.78))
    camera = scene.camera = bpy.context.object
    camera.data.lens = 58
    aim(camera,(0,.07,1.035))
    bpy.ops.object.select_all(action='DESELECT')
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            area.spaces.active.region_3d.view_perspective = 'CAMERA'
            area.spaces.active.shading.color_type = 'MATERIAL'
    scene.render.filepath = '//NPC-Studio.png'
    bpy.ops.wm.save_as_mainfile(filepath=str(WORK / 'NPC.blend'),compress=True)
    bpy.ops.render.render(write_still=True)


if '--studio' in sys.argv:
    studio()
