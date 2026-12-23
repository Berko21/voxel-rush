"""Kirillitsa, local +Y forward, +Z up. The head is replaceable independently."""
import sys
from pathlib import Path
from math import cos, sin, pi, exp
import bpy
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from parts import (ROOT, WORK, scene, material, palette, finish, block, rod, tube,
                   loft, brass, ink, steel, edge, rail, pewter, rubber, glow, verts, faces, colors)

blue = material('Indigo denim',0x304d80)
light = material('Faded cotton',0x5378a5)
deep = material('Dark seams',0x20335a)
gold = material('Yellow canvas',0xf3af27)
ochre = material('Ochre trim',0xb96816)
lemon = material('Reflective piping',0xffdd70)
oxide = material('Valve enamel',0xce3020,.22,.31)
boots = material('Oiled hide',0x533531)
tan = material('Glove leather',0xa36130)
skin = material('Skin',0xd79779)
cream = material('Porcelain',0xffedd1)
silver = material('Galvanized steel',0x99b2c6,.68,.34)
parts = {}


def piece(name, pivot):
    key = 'kirillitsa.' + name
    finish(key)
    obj = scene.objects[key]
    obj.data.transform(Matrix.Translation(-Vector(pivot)))
    obj.location = pivot
    parts[name] = obj


def rings(x, rows, mat, n=10):
    loft([[(x+w*cos(2*pi*i/n), y+d*sin(2*pi*i/n), z) for i in range(n)]
          for z,w,d,y in rows],mat)


def body():
    rings(0,[(.66,.32,.225,0),(.81,.381,.254,0),(1.11,.345,.26,0),
             (1.42,.432,.304,0),(1.61,.458,.284,-.025),(1.73,.26,.2,0)],gold,12)
    rod((0,0,1.59),(0,0,1.87),.189,skin,10)
    rod((0,0,1.69),(0,0,1.749),.251,ochre,12)
    rings(0,[(.62,.326,.24,0),(.765,.403,.292,0),(1.01,.366,.289,0),
             (1.22,.393,.304,0)],blue,12)
    for f in (-1,1):
        # Continuous braces run over the shoulder, with twin brass clasps.
        tube([(f*x,y,z) for x,y,z in [(.203,-.235,1.07),(.271,-.252,1.57),
              (.291,-.079,1.708),(.288,.091,1.702),(.244,.254,1.55),(.215,.295,1.25)]],
              [(.076,.027)]*6,blue)
        x = f*.216
        block(x,.314,1.402,.148,.05,.151,deep,.024)
        block(x,.345,1.404,.134,.023,.101,brass,.014)
        block(x,.362,1.405,.096,.022,.049,blue)
        rod((x,.347,1.29),(x,.373,1.29),.031,brass)
        block(f*.298,.198,.903,.124,.118,.19,boots,.02)
        block(f*.298,.262,.936,.129,.031,.092,tan,.014)
        # Twin pressure cylinders, visible around the back.
        rod((x,-.329,.9),(x,-.329,1.619),.159,rail,10)
        for z,m,h in [(.96,steel,.095),(1.08,glow,.033),(1.34,edge,.034),(1.53,brass,.061)]:
            rod((x,-.329,z),(x,-.329,z+h),.164,m,10)
        rod((x,-.329,1.612),(x,-.329,1.687),.079,pewter)
    block(0,.256,1.172,.574,.144,.363,blue,.04)
    block(0,.33,1.313,.566,.027,.035,light)
    block(0,.339,1.15,.388,.053,.227,deep,.039)
    block(0,.369,1.151,.352,.032,.192,light,.03)
    block(0,.39,1.222,.376,.023,.046,blue)
    for x in [-.144,.144]:
        rod((x,.395,1.22),(x,.414,1.22),.015,brass)
    # Round pressure dial and red pointer.
    for y,r,m in [(.382,.106,rail),(.412,.089,brass),(.433,.075,cream)]:
        rod((0,y,1.133),(0,y+.025,1.133),r,m,14)
    for i in range(7):
        a = (i-3)*.71
        rod((.049*sin(a),.461,1.133+.049*cos(a)),(.065*sin(a),.461,1.133+.065*cos(a)),.005,ink,4)
    rod((-.014,.469,1.119),(.041,.469,1.176),.007,oxide,5)
    rod((0,.46,1.133),(0,.48,1.133),.015,ink)
    rings(0,[(.819,.415,.314,0),(.936,.411,.31,0)],boots,12)
    block(0,.317,.879,.226,.065,.136,brass,.018)
    block(0,.355,.879,.15,.026,.079,ink)
    block(.042,.375,.879,.085,.022,.022,brass)
    piece('Body',(0,0,.76))


def portrait():
    # Slim cheek planes, narrowing jaw and a long bridge. All accents follow this surface.
    from random import Random
    rng = Random(22)
    hair = material('Dark ash roots',0x493e36)
    ash = material('Ash brown',0x746451)
    flax = material('Light ash',0x8e795f)
    mid = material('Cool brown',0x675647)
    lash = material('Lid',0x39262a)
    crease = material('Crease',0x965e4d)
    lip = material('Lip',0xb66b63)
    darklip = material('Lip shadow',0x844344)
    iris = material('Hazel',0x4e4436)
    scruff = material('Stubble',0x785542)
    white = material('Sclera',0xecd6bf)
    earbud = material('Earbud',0xfaf8ed,.14)
    levels = [
        (1.737,.075,.235,.073),(1.756,.124,.31,.02),(1.791,.164,.341,-.067),
        (1.852,.211,.329,-.146),(1.943,.263,.332,-.208),(2.058,.304,.315,-.263),
        (2.13,.322,.315,-.304),(2.199,.314,.303,-.312),(2.266,.311,.333,-.307),
        (2.383,.313,.314,-.291),(2.492,.29,.272,-.26),(2.578,.2,.203,-.201),
        (2.641,.062,.061,-.06)]

    def section(z):
        for a,b in zip(levels,levels[1:]):
            if z<=b[0]:
                f=max(0,(z-a[0])/(b[0]-a[0]))
                return [i+(j-i)*f for i,j in zip(a[1:],b[1:])]
        return levels[-1][1:]

    def face(x,z):
        w,front,back=section(z)
        t=abs(x)
        a=min(t/w,1)
        def g(u,v,dx,dz):
            return exp(-((t-u)/dx)**2-((z-v)/dz)**2)
        relief = (.096*g(0,2.113,.047,.13)+.105*g(0,2.022,.054,.05)
                  +.05*g(.054,2.018,.026,.026)-.011*g(.035,2.005,.013,.011)
                  +.016*g(.104,2.26,.117,.038)-.028*g(.139,2.192,.086,.044)
                  +.026*g(.196,2.112,.081,.061)-.009*g(.207,2.0,.067,.069)
                  +.017*g(0,1.924,.127,.053)+.013*g(0,1.798,.092,.039)
                  -.008*g(0,1.856,.067,.024))
        return (front+back)/2+(front-back)/2*(1-a**2.44)**(1/2.44)+(1-a**4)*relief

    def ribbon(rows,mat,d=.005):
        k=len(verts)
        for x,low,high in rows:
            for z in (low,high):
                verts.append((x,face(x,z)+d,z))
        for i in range(len(rows)-1):
            j=k+i*2
            q=(j,j+1,j+3,j+2)
            faces.append(q if rows[1][0]>rows[0][0] else q[::-1])
            colors.append(mat)

    rows=[]
    for z in [1.737,1.756,1.775,1.794,1.821,1.85,1.873,1.894,1.91,1.924,1.939,
              1.961,1.982,1.997,2.009,2.021,2.035,2.054,2.075,2.099,2.123,
              2.148,2.168,2.19,2.213,2.236,2.256,2.279,2.308,2.36,2.415,2.49,2.58,2.641]:
        w,front,back=section(z)
        xs=[0,.05,.105,.155,.213,.267,.327,.398,.468,.533,.601,.675,.75,.821,.898,.963,1]
        row=[(a*w,face(a*w,z),z) for a in xs[:0:-1]+[-a for a in xs]]
        row += [(w*cos(pi+pi*i/12),(front+back)/2+(front-back)*.5*sin(pi+pi*i/12),z)
                for i in range(1,12)]
        rows.append(row)
    loft(rows,skin)
    for s in (-1,1):
        def strip(points,m,d=.006):
            ribbon([(s*x,z-h,z+h) for x,z,h in points],m,d)
        def oval(x,y,z,w,r,h,m):
            rings(s*x,[(z+dz*h,w*k,r*k,y) for dz,k in
                        [(-1,.32),(-.61,.78),(0,1),(.65,.82),(1,.31)]],m,8)
        oval(.318,.003,2.091,.062,.059,.116,skin)
        oval(.336,.046,2.091,.033,.022,.079,crease)
        oval(.325,.06,2.069,.022,.019,.044,skin)
        if s==-1:
            oval(.338,.072,2.092,.032,.035,.035,earbud)
            rod((-.359,.076,2.095),(-.359,.066,2.028),.014,earbud)
            block(-.358,.102,2.097,.018,.01,.008,rail,.003)
        # The eye whites narrow at the corners, with the top lid crossing the iris.
        strip([(.067,2.175,.001),(.091,2.185,.012),(.126,2.191,.023),
               (.152,2.193,.021),(.181,2.194,.015),(.209,2.19,.001)],white,.007)
        strip([(.104,2.19,.012),(.117,2.191,.021),(.135,2.192,.023),
               (.151,2.192,.02),(.161,2.193,.009)],iris,.01)
        strip([(.115,2.192,.008),(.125,2.192,.015),(.138,2.193,.015),
               (.147,2.194,.009)],ink,.018)
        oval(.126,face(.126,2.2)+.023,2.2,.005,.003,.005,earbud)
        strip([(.057,2.171,.001),(.09,2.198,.004),(.124,2.213,.006),
               (.159,2.214,.005),(.187,2.206,.005),(.218,2.185,.001)],lash,.016)
        strip([(.074,2.17,.001),(.123,2.167,.002),(.164,2.173,.002),(.21,2.189,.001)],crease,.009)
        strip([(.075,2.2,.001),(.12,2.226,.002),(.168,2.228,.002),(.209,2.207,.001)],crease)
        strip([(.043,2.248,.008),(.078,2.253,.016),(.135,2.27,.017),
               (.182,2.275,.013),(.219,2.266,.008),(.249,2.247,.001)],hair,.008)
        strip([(.051,2.251,.002),(.127,2.276,.005),(.187,2.279,.004),(.224,2.267,.001)],mid,.01)
        strip([(.022,2.002,.001),(.038,2.007,.006),(.054,2.009,.005),(.069,2.012,.001)],lash)
        strip([(.065,1.998,.001),(.078,2.011,.002),(.078,2.023,.001)],crease)
    mouth=[(-.102,1.918),(-.076,1.917),(-.035,1.918),(0,1.915),
           (.034,1.917),(.085,1.917),(.112,1.921)]
    ribbon([(x,z,z+h) for (x,z),h in zip(mouth,[.002,.011,.02,.014,.019,.01,.001])],darklip,.009)
    ribbon([(x,z-h,z) for (x,z),h in zip(mouth,[.001,.01,.022,.026,.022,.012,.001])],lip,.01)
    ribbon([(x,z-.003,z+.002) for x,z in mouth],lash,.013)
    for i in range(105):
        x=rng.uniform(-.18,.18)
        z=rng.uniform(1.748,1.803)+.95*x*x*2.55
        if abs(x)<section(z)[0]-.027:
            ribbon([(x,z,z+.004),(x+.002,z,z+.003)],scruff,.003)
    for x,z,r in [(-.128,1.96,.004),(-.101,2.085,.003),(.163,2.119,.003),(-.154,2.105,.002)]:
        ribbon([(x-r,z-r,z+r),(x+r,z-r,z+r)],crease,.004)
    # Loose locks sweep across the forehead. Layered, cooler roots show through.
    rings(0,[(2.324,.321,.333,-.029),(2.453,.363,.377,-.023),
             (2.586,.304,.306,-.028),(2.661,.19,.204,-.024),(2.691,.068,.082,-.01)],mid,14)
    for i in range(22):
        a=2*pi*i/22
        u,v=sin(a),cos(a)
        end=2.312-.41*max(0,-v)-.134*abs(u)+rng.uniform(-.044,.04)
        if v>.48: end=max(end,2.345)
        def lock(w,d,z,t):
            return (w*u+v*t,d*v-u*t-.025,z)
        tube([lock(.18,.17,2.596,-.059),lock(.319,.318,2.53,-.043),
              lock(.362,.381,2.415,.006),lock(.348,.367,(2.395+end)/2,.032),
              lock(.32,.322,end,.008)], [.077,.095,.069,.066,.014],
             rng.choice([mid,ash,mid,hair]),7,axis=(-v,u,0))
    for i in range(-5,6):
        x=i*.052
        d=.383-.97*x*x
        z=2.353+rng.uniform(-.061,.05)
        off=.051*sin(i*1.2)
        tube([(x-.067,d-.18,2.617),(x-.035,d-.046,2.548),
              (x+.021,d+.008,2.461),(x+off,d+.021,z+.05),
              (x+off-.038,d+.004,z)],
             [.058,.06,.043,.026,.003],rng.choice([mid,ash,ash,flax]),7)
    for i in range(12):
        x=rng.uniform(-.24,.24)
        y=rng.uniform(-.171,.194)
        h=2.71-.99*x*x+rng.uniform(-.05,.029)
        tube([(x-.087,y-.077,h-.122),(x-.043,y+.012,h-.036),(x+.033,y+.033,h),
              (x+.092,y+.087,h-.061)],[.044,.064,.042,.004],rng.choice([ash,flax,mid]),6,axis=(0,1,0))
    for i in [-4,-2,0,3,5]:
        x=i*.048
        y=.405-x*x
        tube([(x-.095,y-.13,2.576),(x-.051,y,2.511),(x+.017,y+.015,2.45),
              (x+.057,y+.009,2.404),(x+.041,y,2.34+.038*sin(i))],
             [.031,.023,.02,.011,.002],mid if i%2 else ash,6)
    piece('Head',(0,0,1.748))
    parts['Head'].data.transform(Matrix.Diagonal((.948,1,1,1)))


def limbs(f,side):
    x = f*.217
    rings(x,[(.171,.162,.17,0),(.32,.141,.157,0),(.44,.181,.19,.021),
             (.52,.161,.176,0),(.704,.202,.207,0),(.805,.165,.165,0)],blue)
    block(x,.177,.423,.243,.096,.217,deep,.042)
    block(x,.225,.427,.198,.036,.164,steel,.042)
    for z in (.406,.458):
        block(x,.247,z,.134,.02,.014,pewter)
    rod((x,0,.226),(x,0,.281),.178,light,10)
    block(x,.07,.13,.366,.573,.22,boots,.057)
    block(x,.216,.113,.372,.313,.169,rail,.047)
    block(x,.064,.043,.385,.598,.086,ink,.026)
    for i in range(3):
        block(x,.173-.052*i,.215+.012*i,.205,.021,.029,tan)
    piece('Leg'+side,(x,0,.762))
    x = f*.535
    rings(x,[(1.064,.128,.128,0),(1.365,.163,.174,0),
             (1.542,.192,.173,0),(1.642,.125,.111,0)],skin)
    rings(x,[(1.25,.171,.185,0),(1.402,.203,.21,0),
             (1.569,.201,.19,0),(1.662,.127,.125,0)],gold)
    for z,r,h,m in [(1.234,.186,.073,ochre),(1.268,.193,.044,lemon),(1.324,.199,.031,ochre)]:
        rod((x,0,z),(x,0,z+h),r,m,10)
    piece('Upper'+side,(x,0,1.509))
    rings(x,[(.639,.097,.108,0),(.842,.135,.133,0),(1.021,.153,.151,0),
             (1.164,.088,.098,0)],skin)
    for z,r,h,m in [(.679,.136,.193,rubber),(.759,.147,.064,tan),(.832,.148,.043,brass)]:
        rod((x,0,z),(x,0,z+h),r,m,10)
    piece('Fore'+side,(x,0,1.06))
    block(x,0,.609,.26,.261,.233,boots,.048)
    for j in range(4):
        block(x+f*.058,.092-j*.062,.599,.193,.058,.19,tan,.017)
    block(x-f*.073,.113,.647,.134,.096,.129,tan,.026)
    piece('Hand'+side,(x,0,.609))


def pipe():
    def band(a,b,r,m,n=12):
        rod((0,a,0),(0,b,0),r,m,n)
    band(-.302,1.594,.074,silver)
    band(-.256,.256,.086,rubber)
    for i in range(9):
        a=-.249+i*.056
        band(a,a+.021,.093,boots)
    for a,b,r,m in [(-.329,-.26,.104,brass),(.242,.342,.11,steel),(.306,.333,.117,brass),
                    (.375,.593,.083,rail),(.623,.649,.085,steel),(.93,.954,.085,steel),
                    (1.04,1.102,.117,pewter),(1.104,1.301,.101,brass),(1.239,1.284,.11,glow),
                    (1.329,1.568,.141,steel),(1.566,1.679,.177,pewter),(1.677,1.69,.141,ink),
                    (1.689,1.695,.094,glow),(1.694,1.698,.068,rail)]:
        band(a,b,r,m)
    for i in range(8):
        a=i*pi/4
        x,z=.147*sin(a),.147*cos(a)
        rod((x,1.666,z),(x,1.696,z),.016,silver,6)
    tube([(0,1.34,0),(0,1.459,-.064),(0,1.488,-.16),(0,1.488,-.31)],
         [.112,.134,.125,.123],silver,12)
    for z,r,m in [(-.302,.166,steel),(-.34,.147,brass),(-.378,.118,ink)]:
        rod((0,1.488,z),(0,1.488,z-.042),r,m,12)
    rod((0,1.46,.11),(0,1.46,.245),.046,brass)
    for i in range(12):
        def point(j):
            return (.167*cos(j*pi/6),1.46+.167*sin(j*pi/6),.236)
        rod(point(i),point(i+1),.025,oxide,7)
        if i%3==0:
            rod((0,1.46,.236),point(i),.017,oxide)
    rod((0,1.46,.219),(0,1.46,.274),.045,brass,6)
    piece('Pipe',(0,0,0))


body()
portrait()
limbs(-1,'L')
limbs(1,'R')
pipe()
dest = ROOT/'public'/'models'/'kirillitsa.glb'
bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',export_yup=True,
    export_normals=False,export_texcoords=False,export_animations=False)
print('Asset:',dest.stat().st_size,'bytes')


def studio(draft):
    for side,f,angle in [('L',-1,.76),('R',1,1.21)]:
        top,fore,hand = (parts[k+side] for k in ('Upper','Fore','Hand'))
        top.rotation_euler = (.07,-f*.161,0)
        fore.location = top.location+top.rotation_euler.to_matrix()@Vector((0,0,-.449))
        fore.rotation_euler = (angle,0,0)
        hand.location = fore.location+fore.rotation_euler.to_matrix()@Vector((0,0,-.451))
    parts['Pipe'].location = parts['HandR'].location
    parts['Pipe'].rotation_euler = (.58,0,-.69)
    parts['HandR'].rotation_euler = parts['Pipe'].rotation_euler
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 4 if draft else 28
    scene.cycles.use_denoising = False
    scene.world = bpy.data.worlds.new('Dusk')
    scene.world.color = (.17,.205,.32)
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'

    def aim(obj,t):
        obj.rotation_euler = (Vector(t)-obj.location).to_track_quat('-Z','Y').to_euler()

    for pos,energy,color,size in [((2.2,3.6,4.4),355,(1,.85,.69),3),
                                  ((-2.6,2.4,2.91),135,(.63,.77,1),3),
                                  ((1.95,-1.85,3),480,(1,.36,.12),2),
                                  ((-2,-1.7,3.7),510,(.25,.66,1),1.75)]:
        bpy.ops.object.light_add(type='AREA',location=pos)
        lamp=bpy.context.object
        lamp.data.energy, lamp.data.shape, lamp.data.size=energy,'DISK',size
        lamp.data.color=color
        aim(lamp,(0,0,1.68))
    bpy.ops.mesh.primitive_plane_add(size=130,location=(0,0,-.001))
    bpy.context.object.data.materials.append(palette[material('Slate',0x192331,.29,.46)])
    bpy.ops.mesh.primitive_plane_add(size=50,location=(0,-7,7),rotation=(pi/2,0,0))
    bpy.context.object.data.materials.append(palette[material('Backdrop',0x142034)])
    bpy.ops.object.camera_add()
    camera=scene.camera=bpy.context.object

    def shot(name,pos,target,lens,w,h):
        camera.location=pos
        camera.data.lens=lens
        aim(camera,target)
        scene.render.resolution_x=w
        scene.render.resolution_y=h
        scene.render.resolution_percentage=49 if draft else 100
        if not draft and name=='Kirillitsa':
            bpy.ops.object.select_all(action='DESELECT')
            for area in bpy.context.screen.areas:
                if area.type=='VIEW_3D':
                    area.spaces.active.region_3d.view_perspective='CAMERA'
                    area.spaces.active.shading.color_type='MATERIAL'
            scene.render.filepath='//Kirillitsa.png'
            bpy.ops.wm.save_as_mainfile(filepath=str(WORK/'Kirillitsa.blend'),compress=True)
        scene.render.filepath=str(WORK/(name+('-draft' if draft else '')+'.png'))
        bpy.ops.render.render(write_still=True)
    shot('Kirillitsa-Face',(-.67,2.67,2.13),(0,.034,2.15),73,1210,1180)
    shot('Kirillitsa',(-1.76,6.63,2.69),(.49,.28,1.322),65,1440,1300)


if '--draft' in sys.argv or '--studio' in sys.argv:
    studio('--draft' in sys.argv)
