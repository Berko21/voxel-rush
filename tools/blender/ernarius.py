"""Ernarius. A sculpted portrait with an articulated stone-throwing body."""
from pathlib import Path
from math import pi, sin, cos, exp, sqrt
from random import Random
import sys
import bpy
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from parts import (WORK, ROOT, scene, material, finish, block, rod, tube, loft, ink,
                   steel, rail, brass, pewter, leather, honey, palette, verts, faces, colors)

skin = material('Warm skin',0xc67d60,0,.74)
flush = material('Blush',0xc47a59)
shade = material('Warm shade',0xa05e47)
beard = material('Five o clock',0xb2765c)
hair = material('Hair',0x211a20)
brow = material('Brows',0x52312a)
scruff = material('Stubble',0x704335)
fold = material('Fold',0x854738)
black = material('Lashes',0x24151b)
iris = material('Iris',0x402422)
white = material('Eye',0xe1be9e)
upper = material('Upper lip',0xa45043)
lower = material('Lower lip',0xc97562)
lip = material('Lip line',0x572a25)
cap = material('Black canvas',0x181921,0,.78)
piping = material('Piping',0x343342)
vest = material('Puffer',0x22222b,.12,.44)
fabric = material('Cotton',0xa29274)
hem = material('Hem',0x78684f)
navy = material('Denim',0x303345)
jean = material('Faded twill',0x454858)
boot = material('Boots',0x272129)
red = material('Oxide',0xb5261c,.16,.44)
oxide = material('Red leather',0x78271e)
dark = material('Basalt',0x392831,.19)
stone = material('Iron ore',0x60403b,.22)
gold = material('Copper',0xe88f39,.5,.32)
bone = material('Stitch',0xfde5c3)
fire = material('Embers',0xff6514)
bsdf = palette[fire].node_tree.nodes['Principled BSDF']
bsdf.inputs['Emission Color'].default_value = palette[fire].diffuse_color
bsdf.inputs['Emission Strength'].default_value = 3
rng = Random(17)
parts = {}


def part(name,pivot=(0,0,0)):
    key = 'ernarius.'+name
    finish(key)
    obj = scene.objects[key]
    obj.data.transform(Matrix.Translation(-Vector(pivot)))
    obj.location = pivot
    parts[name] = obj


def rings(x,y,rows,mat,n=12):
    loft([[(x+a*cos(i*2*pi/n),y+dy+b*sin(i*2*pi/n),z) for i in range(n)]
          for z,a,b,dy in rows],mat)


def oval(x,y,z,a,b,c,mat,n=8):
    rings(x,y,[(z+c*h,a*r,b*r,0) for h,r in
               [(-1,.27),(-.63,.81),(0,1),(.64,.81),(1,.27)]],mat,n)


def stroke(points,r,mat,n=5):
    a,b=points[0],points[-1]
    axis=(0,1,0) if abs(b[0]-a[0])>abs(b[2]-a[2]) else (1,0,0)
    tube(points,r if isinstance(r,list) else [r]*len(points),mat,n,axis)


# Vertical sections of the skull. Width, face plane, occiput and cheek roundness.
profile = [
    (1.714,.094,.312,.085,2),(1.742,.199,.375,-.06,2.12),
    (1.786,.258,.408,-.134,2.15),(1.846,.299,.416,-.207,2.24),
    (1.91,.321,.411,-.259,2.4),(1.982,.342,.402,-.288,2.45),
    (2.054,.355,.39,-.304,2.5),(2.13,.357,.38,-.32,2.52),
    (2.203,.347,.39,-.325,2.55),(2.302,.338,.373,-.31,2.48),
    (2.406,.308,.333,-.284,2.4),(2.54,.206,.257,-.205,2),
    (2.588,.117,.14,-.142,2)]


def section(z):
    for a,b in zip(profile,profile[1:]):
        if z<=b[0]:
            f = max(0,(z-a[0])/(b[0]-a[0]))
            return [i+(j-i)*f for i,j in zip(a[1:],b[1:])]
    return profile[-1][1:]


def surface(x,z):
    width,front,back,p = section(z)
    t = abs(x)
    a = min(1,t/width)
    depth = (front-back)/2
    def g(u,v,w,h):
        return exp(-((t-u)/w)**2-((z-v)/h)**2)
    # Slight arch above each eye, tapered to zero at the lids and cap band.
    arch = 2.214 + .011*exp(-((t-.155)/.082)**2)
    ridge = .017*exp(-((t-.113)/.119)**2)*max(0,1-((z-arch)/.058)**2)**2
    # Continuous bridge, tip and alae, recessed lids, high cheeks and chin.
    relief = (.074*g(0,2.104,.044,.094)+.115*g(0,2.047,.054,.047)
              +.063*g(.068,2.032,.032,.028)-.016*g(.04,2.015,.021,.012)
              +.022*g(.115,2.218,.124,.041)+ridge-.022*g(.145,2.149,.087,.035)
              +.027*g(.196,2.069,.099,.078)+.019*g(0,1.958,.142,.041)
              +.022*g(.013,1.829,.129,.05)-.008*g(.01,1.891,.105,.023)
              -.013*g(.114+(2-z)*.45,1.979,.016,.06))
    return front-depth+depth*(1-a**p)**(1/p) + (1-a**5)*relief


def ribbon(rows,mat,lift=.004):
    # Rows are horizontal positions and lower / upper contours in face space.
    base=len(verts)
    for x,z1,z2 in rows:
        for z in (z1,z2):
            verts.append((x,surface(x,z)+lift,z))
    for i in range(len(rows)-1):
        j=base+i*2
        quad=(j,j+1,j+3,j+2)
        faces.append(quad if rows[1][0]>rows[0][0] else tuple(reversed(quad)))
        colors.append(mat)


def line(points,width,mat,lift=.004):
    ribbon([(x,z-r,z+r) for (x,z),r in zip(points,width)],mat,lift)


def portrait():
    zs=[1.714,1.738,1.768,1.795,1.823,1.85,1.88,1.904,1.928,1.95,1.968,
        1.991,2.007,2.017,2.031,2.045,2.059,2.077,2.097,2.118,2.142,2.162,
        2.186,2.207,2.228,2.252,2.278,2.307,2.343,2.406,2.51,2.58]
    skull=[]
    for z in zs:
        w,front,back,p=section(z)
        # Extra edge loops along the nose. Keep the back of the head coarse.
        xs=[0,.05,.095,.15,.2,.245,.3,.37,.445,.51,.58,.65,.73,.81,.885,.946,.985,1]
        row=[(v*w,surface(v*w,z),z) for v in xs[:0:-1]+[-u for u in xs]]
        row.extend((w*cos(pi+pi*i/12),(front+back)/2+(front-back)*.5*sin(pi+pi*i/12),z)
                   for i in range(1,12))
        skull.append(row)
    loft(skull,skin)
    for i,face in enumerate(faces):
        x,y,z=sum((Vector(verts[j]) for j in face),Vector())/len(face)
        if z<1.772+.155*abs(x)+rng.uniform(-.012,.012) and y>.008: colors[i]=beard
        elif y<-.01 and z>1.997 or abs(x)>.327 and z>2.156: colors[i]=hair
    for s in (-1,1):
        oval(s*.348,.022,2.023,.058,.059,.111,flush,9)
        oval(s*.37,.063,2.026,.028,.022,.071,shade)
        oval(s*.367,.081,2.015,.017,.011,.036,flush,6)
        # Short sideburns come out from under the cap.
        tube([(s*.339,.095,2.088),(s*.34,.084,2.195),(s*.32,.055,2.332)],
             [(.013,.048),(.027,.095),(.033,.132)],hair,7)
        def mirror(points,width,mat,h=.004):
            line([(s*x,z) for x,z in points],width,mat,h)
        dz = s*.0025
        eye=[(.059,2.136),(.09,2.144+dz),(.133,2.151+dz),(.18,2.153+dz),
             (.211,2.15+dz),(.238,2.143)]
        mirror(eye,[.001,.012,.016,.014,.009,.001],fold,.006)
        mirror(eye,[.0005,.006,.011,.009,.006,.0005],white,.009)
        mirror([(.102,2.147+dz),(.119,2.15+dz),(.149,2.152+dz),(.167,2.152+dz)],
               [.006,.011,.011,.007],iris,.011)
        mirror([(.108,2.15+dz),(.132,2.151+dz),(.153,2.153+dz)],[.005,.009,.006],black,.013)
        mirror([(.048,2.134),(.092,2.151+dz),(.137,2.161+dz),(.184,2.162+dz),
                (.213,2.155),(.246,2.144)],[.001,.005,.006,.005,.004,.0006],black,.014)
        mirror([(.087,2.167),(.145,2.18),(.19,2.176),(.223,2.161)],
               [.001,.0025,.002,.0005],shade)
        mirror([(.068,2.115),(.113,2.119),(.174,2.122),(.216,2.131)],
               [.0004,.0027,.002,.0005],shade,.006)
        oval(s*.117,surface(s*.117,2.153)+.015,2.154+dz,.005,.003,.004,bone,5)
        # Dense brows broken at the tail and subtly asymmetric.
        mirror([(.037,2.209),(.066,2.213),(.119,2.226+dz),(.173,2.231),
                (.218,2.226),(.257,2.209)],[.005,.014,.013,.01,.007,.001],brow,.006)
        mirror([(.053,2.21),(.085,2.212),(.146,2.226),(.185,2.225),(.234,2.215)],
               [.003,.01,.009,.006,.001],hair,.009)
        mirror([(.019,2.013),(.036,2.021),(.057,2.022),(.078,2.014)],
               [.001,.008,.008,.001],lip,.005)
        mirror([(.059,2.002),(.086,2.009),(.099,2.024),(.095,2.043)],
               [.001,.003,.004,.0001],shade,.006)
        mirror([(.108,1.991),(.134,1.964),(.157,1.93)], [.0001,.003,.0001],shade)
    # Slightly pursed lips with downturned corners.
    lipline=[(-.132,1.921),(-.109,1.936),(-.065,1.949),(-.032,1.954),
             (0,1.952),(.037,1.955),(.071,1.949),(.114,1.935),(.132,1.922)]
    ribbon([(x,z,z+.018*(1-abs(x)/.15)) for x,z in lipline],upper,.008)
    ribbon([(x,z-.029*(1-(x/.15)**2),z) for x,z in lipline],lower,.009)
    line(lipline,[.002,.006,.005,.004,.004,.004,.005,.006,.002],lip,.013)
    line([(-.082,1.895),(0,1.893),(.082,1.895)],[.0001,.003,.0001],shade)
    for _ in range(200):
        x=rng.uniform(-.297,.297)
        z=rng.uniform(1.765,1.868)+abs(x)*.15
        if abs(x)>section(z)[0]-.032: continue
        line([(x,z),(x+.002,z+.005)],[.0019,.0012],scruff,.003)

    # Panelled curved cap with a small ivory mountain monogram.
    rings(0,.012,[(2.286,.373,.414,0),(2.36,.378,.416,0),(2.483,.354,.39,-.012),
                  (2.578,.258,.282,-.026),(2.629,.099,.095,-.024)],cap,20)
    rings(0,.012,[(2.283,.377,.416,0),(2.311,.38,.42,0)],ink,20)
    for a in [-.9,0,.9,1.96,-1.96,pi]:
        stroke([(r*sin(a),d*cos(a)+o,z) for r,d,z,o in
                [(.377,.418,2.31,.012),(.381,.42,2.36,.012),(.356,.393,2.484,0),
                 (.26,.285,2.579,-.014),(.1,.097,2.631,-.012)]],.0038,piping)
    oval(0,-.011,2.634,.04,.041,.016,cap)
    sections=[]
    for i in range(-10,11):
        u=i/10
        x=.361*u
        y=.641-.29*u*u
        z=2.37-.105*u*u
        sections.append([(x,.055,z-.056),(x,y,z-.025),(x,y,z),(x,.055,z-.028)])
    loft(sections,cap)
    stroke([row[1] for row in sections],.006,oxide)
    stroke([row[2] for row in sections],.005,piping)
    for s in [-1,1]:
        stroke([(s*.076,.407,2.476),(s*.031,.419,2.41),(0,.416,2.454)],.009,bone)
    stroke([(0,.418,2.455),(0,.411,2.497)],.009,bone)
    part('Head',(0,0,1.755))


portrait()


def studio(draft=False):
    # The studio pose is applied only after the neutral game geometry is exported.
    for tag,side,flex in [('R',1,.58),('L',-1,.33)]:
        top=parts['Upper'+tag]
        fore=parts['Fore'+tag]
        hand=parts['Fist'+tag]
        top.rotation_euler=(.04,-side*.199,0)
        fore.location=top.location+top.rotation_euler.to_matrix()@Vector((0,0,-.562))
        fore.rotation_euler=(flex,-side*.014,0)
        hand.location=fore.location+fore.rotation_euler.to_matrix()@Vector((0,0,-.505))
        hand.rotation_euler=(flex*.38,0,side*.15)
    scene.render.engine='CYCLES'
    scene.cycles.samples=6 if draft else 36
    scene.cycles.use_denoising=False
    scene.world=bpy.data.worlds.new('Dusk')
    scene.world.color=(.2,.235,.33)
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    def aim(obj,t):
        obj.rotation_euler=(Vector(t)-obj.location).to_track_quat('-Z','Y').to_euler()
    def light(pos,size,power,color,t=(0,0,1.5)):
        bpy.ops.object.light_add(type='AREA',location=pos)
        obj=bpy.context.object
        obj.data.shape='DISK'
        obj.data.size=size
        obj.data.color=color
        obj.data.energy=power
        aim(obj,t)
    light((2.4,3.6,4.0),3,315,(1,.81,.67))
    light((-2.7,2.2,2.65),2.9,146,(.58,.75,1))
    light((1.8,-1.9,3.3),2.1,565,(1,.26,.06))
    light((-2,-1.7,3.6),1.65,560,(.24,.6,1))
    light((0,2.7,1.8),1.4,28,(1,.88,.79),(0,.2,2.12))
    bpy.ops.mesh.primitive_plane_add(size=180,location=(0,0,-.006))
    bpy.context.object.data.materials.append(palette[material('Slate',0x192331,.31,.45)])
    bpy.ops.mesh.primitive_plane_add(size=50,location=(0,-9,7),rotation=(pi/2,0,0))
    bpy.context.object.data.materials.append(palette[material('Backdrop',0x1c293d)])
    bpy.ops.object.camera_add()
    camera=scene.camera=bpy.context.object
    def shot(name,loc,target,lens,w,h):
        camera.location=loc
        camera.data.lens=lens
        aim(camera,target)
        scene.render.resolution_x=w
        scene.render.resolution_y=h
        scene.render.resolution_percentage=54 if draft else 100
        scene.render.filepath='//'+name+'.png'
        if not draft and name=='Ernarius':
            bpy.ops.object.select_all(action='DESELECT')
            for area in bpy.context.screen.areas:
                if area.type=='VIEW_3D':
                    area.spaces.active.region_3d.view_perspective='CAMERA'
                    area.spaces.active.shading.color_type='MATERIAL'
            bpy.ops.wm.save_as_mainfile(filepath=str(WORK/'Ernarius.blend'),compress=True)
        scene.render.filepath=str(WORK/(name+'.png'))
        bpy.ops.render.render(write_still=True)
    shot('Ernarius-Face',(.32,2.74,1.942),(0,.055,2.114),70,1320,1190)
    shot('Ernarius',(-1.74,6.22,2.48),(0,.08,1.34),61,1440,1280)


def body():
    rings(0,-.02,[(.607,.374,.226,0),(.732,.488,.311,0),(.902,.441,.286,0)],navy)
    rings(0,0,[(.813,.465,.321,.03),(1.12,.546,.35,.036),(1.449,.612,.329,.026),
               (1.617,.536,.32,.014),(1.728,.265,.233,0)],fabric)
    rings(0,.006,[(1.546,.294,.251,0),(1.741,.258,.224,0),(1.914,.282,.237,.007)],skin)
    rings(0,.016,[(1.638,.319,.299,0),(1.681,.313,.286,0)],hem)
    rings(0,0,[(.739,.475,.347,0),(.851,.482,.353,0)],boot)
    block(0,.354,.796,.216,.043,.107,brass,.021)
    block(0,.38,.798,.156,.016,.063,boot,.01)
    block(0,.393,.798,.109,.014,.018,gold)
    # Four separate padded baffles, cut open across the chest.
    for row in range(4):
        z=.84+.196*row
        w=[.589,.61,.667,.73][row]
        d=[.408,.429,.459,.429][row]
        def panel(a,t):
            # Tube around back; the local horizontal axis is normal to each seam.
            return ((w+t)*sin(a),(d+t)*cos(a),z)
        for s in (-1,1):
            strips=[]
            for j in range(14):
                angle=s*(.272+j*(pi-.27)/13)
                x,y,_=panel(angle,0)
                shape=[(-.068,-.085),(-.008,-.093),(.04,-.059),(.053,.026),(.025,.081),(-.069,.102)]
                section=[((w+t)*sin(angle),(d+t)*cos(angle),z+dz) for t,dz in shape]
                strips.append(section if s>0 else section[::-1])
            loft(strips,vest)
            rod((s*.151,d-.018,z-.092),(s*.186,d+.01,z+.088),.024,cap,7)
            if row in [0,2,3]:
                x=s*(.231+.014*row)
                rod((x,d*.946,z),(x,d*1.036,z),.023,brass,8)
    for s in [-1,1]:
        # Raised collar, red lining and contrasting zip seams.
        tube([(s*.462,.15,1.53),(s*.35,.152,1.654),(s*.305,.129,1.796)],
             [(.192,.225),(.131,.169),(.076,.124)],vest,8)
        stroke([(s*.198,.42,1.486),(s*.239,.358,1.644),(s*.32,.244,1.792)],
               [.029,.031,.024],red)
        stroke([(s*.491,.317,.816),(s*.541,.341,1.11),(s*.566,.341,1.384)],.027,oxide)
        stroke([(s*.169,.419,.784),(s*.169,.465,1.246),(s*.187,.445,1.52)],.013,pewter)
        block(s*.436,.357,1.022,.18,.094,.156,cap,.026)
        block(s*.436,.403,1.07,.182,.038,.071,rail,.016)
    # Sling, rivets and the small orange phone tucked in the side pocket.
    tube([(.437,.317,1.693),(.309,.46,1.541),(.113,.511,1.326),
          (-.093,.514,1.105),(-.296,.495,.895)],[(.043,.018)]*5,ink,8)
    stroke([(.458,.343,1.683),(.34,.476,1.544),(.135,.533,1.318),(-.217,.537,.934)],.006,leather)
    block(-.42,.418,.867,.423,.206,.318,boot,.039)
    block(-.415,.526,.865,.393,.061,.277,vest,.034)
    block(-.416,.559,.951,.36,.014,.02,pewter)
    block(-.544,.569,.923,.018,.016,.073,brass)
    block(-.401,.563,.834,.13,.02,.045,red)
    block(-.421,.468,1.058,.137,.036,.122,honey,.016)
    for dx,dz in [(0,0),(.035,-.013),(0,-.036)]:
        rod((-.394+dx,.481,1.093+dz),(-.394+dx,.495,1.093+dz),.014,ink,7)
    part('Body',(0,0,.764))


def legs(s,side):
    x=.26*s
    a=.309*s
    tube([(x,0,.764),(x,0,.602),(a,.021,.381),(a,-.008,.188)],
         [(.227,.234),(.232,.228),(.192,.205),(.161,.168)],navy,9)
    block(x+s*.176,.023,.604,.15,.289,.218,jean,.028)
    block(x+s*.193,.024,.662,.158,.297,.073,rail,.021)
    block(a,.171,.392,.268,.112,.23,boot,.054)
    block(a,.23,.398,.214,.041,.167,stone,.042)
    block(a,.251,.421,.176,.027,.039,oxide,.01)
    rod((a,-.012,.127),(a,-.012,.274),.191,boot,10)
    block(a,.077,.123,.374,.54,.205,boot,.074)
    block(a,.08,.05,.403,.555,.086,ink,.024)
    block(a,.23,.114,.378,.264,.116,rail,.032)
    block(a,.36,.088,.321,.018,.034,red,.009)
    for i in range(3):
        block(a,.214-.021*i,.176+.029*i,.206,.044,.021,hem)
    part('Leg'+side,(x,0,.764))


def arms(s,side):
    # Neutral upper and lower segments point down. Their lengths are driven by the pose.
    x=.777*s
    z=1.49
    rings(x,0,[(z-.565,.174,.178,0),(z-.446,.234,.243,.033),(z-.317,.269,.28,.026),
           (z-.174,.229,.243,0),(z,.272,.266,0),(z+.158,.151,.171,0)],skin,10)
    rings(x,0,[(z-.162,.267,.27,0),(z-.04,.311,.297,0),(z+.101,.267,.26,0),
               (z+.187,.12,.129,0)],fabric,10)
    rings(x,0,[(z-.168,.274,.28,0),(z-.132,.286,.285,0)],hem,10)
    # Faceted mantle over the rolled sleeve.
    rings(x,-.023,[(z-.065,.312,.308,0),(z+.02,.338,.326,0),
                   (z+.147,.26,.274,0),(z+.212,.17,.16,0)],dark,9)
    rings(x,-.019,[(z-.073,.316,.315,0),(z-.022,.337,.328,0)],red,9)
    for j in range(3):
        u=x+s*(.012+.115*j)
        top=z+.27-.046*j
        tube([(u,-.017,z+.083-.036*j),(u+s*.059,-.035,top-.062),
              (u+s*.094,-.061,top)],[.126,.096,.041],stone if j!=1 else dark,6)
        stroke([(u,.122,z+.048-.034*j),(u+s*.039,.092,z+.124-.027*j),
                (u+s*.069,.051,top-.05)],.011,fire)
    stroke([(x-.167,.246,z+.017),(x,.312,z+.093),(x+.169,.239,z+.023)],.014,gold)
    part('Upper'+side,(x,0,z))
    z-=.562
    oval(x,0,z,.202,.197,.185,skin,8)
    rings(x,0,[(z-.45,.212,.211,0),(z-.369,.289,.276,0),
               (z-.179,.298,.303,0),(z-.044,.212,.216,0)],dark,9)
    for dz,r,mat in [(-.37,.298,red),(-.319,.299,brass),(-.114,.306,red)]:
        rod((x,0,z+dz-.031),(x,0,z+dz+.031),r,mat,10)
    for j in range(7):
        a=j*2*pi/7
        u,v=sin(a),cos(a)
        tube([(x+.241*u,.241*v,z-.35),(x+.262*u,.262*v,z-.199),
              (x+.242*u,.242*v,z-.082)],[.071,.088,.057],stone if j%2 else dark,5)
        stroke([(x+.311*u,.311*v,z-.335),(x+.355*u+.018*v,.355*v-.018*u,z-.211),
                (x+.323*u,.323*v,z-.136)],.011,fire)
    part('Fore'+side,(x,0,z))
    z-=.505
    block(x,0,z,.495,.438,.404,oxide,.073)
    block(x,.125,z+.043,.492,.288,.302,dark,.068)
    for j in range(4):
        dx=(j-1.5)*.119
        h=z-.036-.015*abs(j-1.5)
        block(x+dx,.181,h,.112,.241,.266,stone,.029)
        block(x+dx,.304,h+.019,.077,.028,.13,red,.018)
        block(x+dx,.137,h-.114,.112,.195,.108,dark,.017)
    tube([(x-s*.182,.007,z+.106),(x-s*.253,.11,z+.046),(x-s*.214,.236,z-.021)],
         [.101,.103,.071],oxide,7)
    part('Fist'+side,(x,0,z))


body()
for sign,tag in [(-1,'L'),(1,'R')]:
    legs(sign,tag)
    arms(sign,tag)
if '--draft' in sys.argv:
    studio(True)
else:
    dest=ROOT/'public'/'models'/'ernarius.glb'
    bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',export_yup=True,
        export_normals=False,export_texcoords=False,export_animations=False)
    print('Asset:',dest.stat().st_size,'bytes')
    if '--studio' in sys.argv:
        studio()
