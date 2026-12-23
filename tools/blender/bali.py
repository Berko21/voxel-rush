"""Bali. +Y faces the player. Hair has its own pivot at the nape."""
from math import pi, sin, cos
from pathlib import Path
from random import Random
import sys
import bpy
from mathutils import Matrix, Vector

sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from parts import (ROOT, scene, finish, material, rod, block, tube, loft, ink, rail,
                   steel, rubber, brass, verts)
from boss_studio import face_surface, studio_shots

skin=material('Warm skin',0xd3926d)
blush=material('Ear',0xc17a5c)
root=material('Black',0x11101a,0,.47)
black=material('Ink black',0x1a1822,0,.45)
wave=material('Soft black',0x24212b,0,.41)
shine=material('Curl highlights',0x302d39,0,.42)
plum=material('Plum',0x843964)
berry=material('Mulberry',0xaf5078)
lining=material('Wine',0x482039)
trim=material('Velvet',0x672449)
cream=material('Wool',0xf1d9ad)
rib=material('Warm ribbing',0xc59c70)
gold=material('Crown',0xffbd43,.54,.3)
light=material('Gold rim',0xffdf8a,.39,.33)
stone=material('Garnet',0xe73163,.2,.22)
pants=material('Charcoal',0x292434)
leather=material('Oxblood',0x4b2933)
parts={}


def piece(name,pivot):
    key='bali.'+name
    finish(key)
    obj=scene.objects[key]
    obj.data.transform(Matrix.Translation(-Vector(pivot)))
    obj.location=pivot
    parts[name]=obj


def rings(x,rows,mat,n=12):
    loft([[(x+w*cos(a*2*pi/n),y+d*sin(a*2*pi/n),z) for a in range(n)]
          for z,w,d,y in rows],mat)


def oval(x,y,z,w,d,h,mat,n=8):
    rings(x,[(z+v*h,w*r,d*r,y) for v,r in
             [(-1,.24),(-.65,.76),(0,1),(.68,.78),(1,.26)]],mat,n)


def face_and_crown():
    brow=material('Brow',0x302024)
    shade=material('Fold',0x904f3a)
    lip=material('Rose',0xb56151)
    mouth=material('Lip crease',0x542422)
    eye=material('Eye',0x3c241c)
    white=material('Sclera',0xe5c2a5)
    # High forehead, wide cheek planes and a full, soft jaw.
    levels=[
        (1.737,.13,.296,-.015),(1.779,.228,.36,-.083),
        (1.841,.316,.387,-.172),(1.932,.36,.396,-.243),
        (2.043,.389,.385,-.296),(2.108,.393,.373,-.327),
        (2.173,.382,.361,-.356),(2.253,.37,.383,-.354),
        (2.373,.349,.363,-.35),(2.493,.324,.296,-.314),
        (2.58,.229,.206,-.243),(2.641,.077,.08,-.1)]

    def relief(g):
        return (.069*g(0,2.111,.05,.103)+.088*g(0,2.036,.058,.049)
                +.046*g(.066,2.029,.031,.03)-.012*g(.046,2.011,.019,.015)
                +.014*g(.154,2.25,.115,.042)-.021*g(.162,2.168,.103,.035)
                +.034*g(.211,2.068,.11,.078)+.018*g(.003,1.934,.133,.037)
                +.014*g(.009,1.834,.125,.046)-.008*g(.005,1.877,.122,.022)
                -.012*g(.159,1.947,.024,.027))
    _,face,ribbon=face_surface(levels,relief,skin)
    for s in (-1,1):
        def mark(samples,mat,d=.006):
            ribbon([(s*x,z-h,z+h) for x,z,h in samples],mat,d)
        oval(s*.382,.047,2.053,.053,.052,.095,blush)
        oval(s*.397,.09,2.054,.025,.014,.055,shade)
        oval(s*.385,.101,2.032,.018,.014,.034,skin)
        # Slightly lifted cheeks and relaxed, smiling eyelids.
        mark([(.079,2.16,.001),(.116,2.169,.013),(.164,2.173,.017),
              (.206,2.17,.012),(.254,2.165,.001)],white,.008)
        mark([(.122,2.172,.009),(.136,2.172,.016),(.157,2.174,.018),
              (.181,2.173,.016),(.193,2.173,.009)],eye,.012)
        mark([(.137,2.173,.01),(.151,2.174,.016),(.165,2.174,.016),
              (.177,2.173,.008)],root,.014)
        mark([(.071,2.158,.001),(.109,2.182,.005),(.156,2.19,.006),
              (.201,2.187,.006),(.252,2.166,.003),(.269,2.16,.0005)],brow,.018)
        mark([(.093,2.156,.001),(.15,2.155,.003),(.189,2.156,.003),
              (.249,2.164,.001)],shade,.01)
        mark([(.119,2.133,.001),(.163,2.129,.002),(.212,2.138,.0005)],shade,.004)
        oval(s*.145,face(.145,2.181)+.018,2.181,.0043,.003,.0035,cream,6)
        mark([(.099,2.254,.004),(.122,2.263,.016),(.158,2.261,.018),
              (.218,2.25,.015),(.254,2.245,.011),(.276,2.231,.001)],brow,.009)
        mark([(.114,2.257,.005),(.151,2.26,.012),(.219,2.252,.009),
              (.263,2.241,.001)],black,.012)
        mark([(.024,2.012,.001),(.043,2.016,.006),(.06,2.018,.006),
              (.076,2.023,.001)],mouth,.006)
        mark([(.077,2.008,.001),(.089,2.022,.002),(.086,2.041,.001)],shade,.004)
        mark([(.138,1.931,.001),(.154,1.947,.003),(.161,1.96,.001)],shade,.004)
    smile=[(-.159,1.944),(-.133,1.934),(-.086,1.932),(-.038,1.934),
           (0,1.931),(.037,1.933),(.089,1.932),(.135,1.937),(.158,1.95)]
    ribbon([(x,z,z+h) for (x,z),h in zip(smile,[.001,.006,.011,.019,.015,.018,.011,.005,.001])],lip,.009)
    ribbon([(x,z-h,z) for (x,z),h in zip(smile,[.001,.006,.018,.023,.024,.023,.016,.006,.001])],lip,.009)
    ribbon([(x,z-.003,z+.003) for x,z in smile],mouth,.014)
    ribbon([(.072,1.876,1.885),(.078,1.878,1.885)],shade,.004)
    # Dense crown of short curls around the temples, with the face kept open.
    rings(0,[(2.31,.397,.331,-.066),(2.444,.432,.399,-.049),
             (2.569,.384,.354,-.047),(2.666,.238,.241,-.057),
             (2.698,.117,.128,-.058)],root,16)
    rng=Random(40)
    for s in (-1,1):
        for j in range(5):
            t=j*.062
            path=[(-.081,.346-t,2.502+t*.54),(.085*s,.381-t,2.576+t*.18),
                  (.259*s,.343-t,2.518+t*.13),(.393*s,.244-t,2.435+t*.099),
                  (.446*s,.154-t,2.382),(.472*s,.136-t,2.425+j*.01)]
            tube(path,[.052,.087,.093,.073,.042,.005],(black,wave,root)[j%3],7,axis=(0,1,0))
        for j in range(6):
            y=.187-.069*j
            base=2.405+rng.uniform(-.035,.035)
            length=.371+.051*j
            pts=[]
            for i in range(14):
                v=i/13
                angle=2*pi*(1.33*v+j*.43)
                pts.append((s*(.397+.054*sin(angle)+.046*v), y+.067*cos(angle),base-length*v))
            tube(pts,[.085*(1-.42*i/13) for i in range(12)]+[.028,.004],
                 [black,root,wave][j%3],6)
        for j in range(3):
            z=2.322-.145*j
            tube([(s*.353,.112,z+.075),(s*.405,.136,z+.027),(s*.462,.135,z),
                  (s*.523,.117,z+.008),(s*.552,.108,z+.065)],
                 [.055,.061,.046,.026,.004],black,7,axis=(0,1,0))
    for j in range(3):
        z=j*.033
        tube([(-.118,.343,2.541+z),(-.039,.391,2.536+z),(.087,.399,2.459+z),
              (.186,.373,2.448+z),(.247,.321,2.478+z),(.271,.277,2.519+z)],
             [.032,.056,.04,.036,.025,.003],[black,wave,black][j],7,axis=(0,1,0))
    tube([(.085,.394,2.48),(.199,.368,2.454),(.223,.333,2.412),(.185,.354,2.378),
          (.164,.368,2.396)],[.027,.029,.019,.013,.002],black,6,axis=(0,1,0))
    crown()
    piece('Head',(0,0,1.764))


def crown():
    # Small tilted coronet. No text or printed graphics.
    start=len(verts)
    rings(0,[(2.555,.318,.316,-.033),(2.598,.321,.319,-.033),
             (2.697,.343,.337,-.033)],gold,20)
    for z,r,m in [(2.575,.329,light),(2.612,.336,trim),(2.683,.35,light)]:
        rings(0,[(z,r,r,-.033),(z+.015,r+.002,r+.002,-.033)],m,20)
    def polar(a,r,z):
        return (r*sin(a),r*cos(a)-.033,z)
    for j in range(10):
        a=j*pi/5
        h=2.85 if j%2==0 else 2.794
        loft([[polar(a+da,r,z) for da,r in [(-w,r0),(w,r0),(w,r0-.03),(-w,r0-.03)]]
              for z,w,r0 in [(2.69,.314,.345),(h,.022,.375)]],gold)
        oval(*polar(a,.373,h),.023,.023,.024,light,6)
        rod(polar(a,.326,2.65),polar(a,.353,2.65),.041,light,8)
        rod(polar(a,.352,2.65),polar(a,.365,2.65),.029,stone,6)
    center=Vector((0,0,2.58))
    turn=Matrix.Rotation(-.115,3,'Y')
    for i in range(start,len(verts)):
        verts[i]=center+turn@(Vector(verts[i])-center)


def long_hair():
    # A solid underlayer keeps the scalp and coat covered as the outer locks move.
    rings(0,[(.949,.143,.061,-.6),(1.24,.424,.122,-.596),
             (1.675,.48,.165,-.515),(2.058,.412,.228,-.31),
             (2.329,.41,.216,-.244),(2.526,.338,.175,-.158),
             (2.613,.207,.127,-.129)],root,14)
    rng=Random(66)
    for row,n in [(0,9),(1,10)]:
        for j in range(n):
            a=2*j/(n-1)-1
            phi=rng.uniform(0,2*pi)
            loops=rng.uniform(1.65,2.78)
            end=.789+.45*abs(a)**1.54+rng.uniform(-.09,.095)+.148*row
            top=2.61-.183*abs(a)+.031*row
            lock=[]
            radii=[]
            for i in range(23):
                t=i/22
                z=top+(end-top)*t
                wave_phase=phi+t*2*pi*loops
                w=.026+.049*t
                x=a*(.25+.247*sin(pi*t)**.69+.099*t) + w*sin(wave_phase)
                d=min(1,max(0,(2.62-z)/1.16))
                y=-.236-.413*sin(pi*d*.5)-.068*row+.177*a*a+.063*cos(wave_phase)
                y-=.07*sin(pi*t)
                lock.append((x,y,z))
                r=(.105-.018*row)*min(1,.54+4*t)*min(1,4.25*(1-t)+.042)
                radii.append((r*1.08,r*.92))
            m=[root,black,wave,black][(j+row)%4]
            tube(lock,radii,m,6)
            if row and j%2==0:
                tube([(x+.018,y-r[1]*.92,z) for (x,y,z),r in zip(lock,radii)],
                     [.013*min(1,3*(1-i/22))+.001 for i in range(23)],shine,4)
    # Looser face-framing spirals sweep back over the shoulders.
    for f in [-1,1]:
        for j in range(3):
            pts=[]
            for i in range(17):
                t=i/16
                twist=t*3.75*pi+j*2.16
                pts.append((f*(.399+.14*t+.068*sin(twist)),
                            -.059-.46*t-.085*j+.059*cos(twist),2.314-(.963+.12*j)*t))
            tube(pts,[.079]*13+[.072,.046,.022,.004],(black,wave,root)[j],6)
    piece('Hair',(0,-.276,2.285))


def body():
    # Oatmeal sweater inside an open plum coat. Rows share one waist profile.
    rings(0,[(.558,.482,.337,.01),(.69,.601,.435,.039),(.879,.639,.471,.061)],pants)
    profile=[(.686,.604,.449,.089),(.797,.724,.558,.128),(.962,.81,.652,.137),
             (1.154,.864,.709,.121),(1.339,.823,.611,.092),(1.49,.767,.514,.068),
             (1.625,.707,.421,.043),(1.716,.482,.338,.022),(1.771,.297,.242,.029)]
    rings(0,profile,cream,20)
    rod((0,0,1.665),(0,0,1.853),.244,skin,14)
    rings(0,[(1.691,.378,.356,.012),(1.746,.324,.301,.016),
             (1.779,.297,.276,.017)],rib,16)
    for j in range(-4,5):
        a=j*.062
        strand=[((w+.006)*sin(a),off+(d+.003)*cos(a),z) for z,w,d,off in profile[:-1]]
        tube(strand,[.008]*len(strand),rib,5)
    for f in (-1,1):
        rows=[]
        edge=[]
        for z,w,d,off in profile:
            cut=.435 if z<1.56 else .435+(z-1.56)*2.14
            if z<.8: cut+=.087
            arc=[cut+(pi+.025-cut)*j/13 for j in range(14)]
            def pt(a,r):
                return (f*(w+r)*sin(a),off+(d+r)*cos(a),z)
            outer=[pt(a,.054) for a in arc]
            inner=[pt(a,.005) for a in arc[::-1]]
            rows.append((outer+inner)[::-f])
            edge.append(pt(cut,.066))
        loft(rows,plum)
        tube(edge,[.042]*len(edge),lining,7)
        tube([(x-.022*f,y+.026,z) for x,y,z in edge],[.011]*len(edge),gold,5)
        for i in [1,3,5]:
            x,y,z=edge[i]
            rod((x,y,z),(x,y+.035,z),.037,brass,8)
        # Raised collar, angled pocket and gold piping.
        tube([edge[5],edge[6],(f*.363,.286,1.758),(f*.428,.052,1.832),
              (f*.309,-.295,1.782)], [.068,.088,.091,.104,.099],berry,8)
        p=(f*.521,.653,1.006)
        q=(f*.682,.597,1.177)
        rod(p,q,.042,lining)
        rod((p[0],p[1]+.035,p[2]),(q[0],q[1]+.035,q[2]),.013,brass)
    piece('Body',(0,0,.759))


def limbs(f,side):
    x=.348*f
    rings(x,[(.332,.199,.189,0),(.451,.239,.242,.018),(.651,.274,.293,.024),
             (.792,.234,.22,.003)],pants,10)
    rod((x,0,.499),(x,0,.565),.264,lining,10)
    piece('Thigh'+side,(x,0,.759))
    rings(x,[(.103,.23,.243,0),(.296,.215,.239,.01),(.392,.235,.224,.019),
             (.492,.204,.202,0)],leather,10)
    rod((x,0,.302),(x,0,.403),.251,ink,10)
    rod((x,0,.351),(x,0,.382),.255,gold,10)
    block(x,.211,.361,.317,.111,.153,trim,.034)
    block(x,.277,.365,.143,.046,.091,brass,.018)
    block(x,.3,.365,.086,.024,.038,leather)
    block(x,.084,.165,.51,.69,.246,leather,.064)
    block(x,.253,.146,.521,.397,.167,rail,.06)
    block(x,.072,.083,.55,.787,.098,ink,.032)
    block(x,.072,.12,.557,.783,.026,brass,.012)
    for j in range(5):
        block(x,.382-j*.15,.033,.546,.13,.064,rubber,.019)
    piece('Boot'+side,(x,0,.414))
    x=f*.891
    rings(x,[(.947,.203,.218,0),(1.08,.226,.245,0),(1.318,.284,.292,-.018),
             (1.536,.275,.288,-.034),(1.642,.198,.245,-.04),
             (1.711,.085,.118,-.046)],plum,10)
    for z,r,h,m in [(1.12,.258,.072,lining),(1.194,.278,.036,gold),(1.242,.291,.045,berry)]:
        rod((x,0,z),(x,0,z+h),r,m,10)
    # Sculpted epaulette with a jewel in a stepped bezel.
    rings(x,[(1.422,.298,.297,-.019),(1.533,.314,.299,-.029),
             (1.655,.232,.253,-.025),(1.71,.112,.163,-.02)],lining,10)
    rings(x,[(1.442,.309,.31,-.019),(1.479,.32,.311,-.019)],brass,10)
    rod((x,.233,1.537),(x,.301,1.537),.09,gold,6)
    rod((x,.302,1.537),(x,.317,1.537),.065,stone,6)
    piece('Arm'+side,(x,0,1.473))
    rings(x,[(.702,.178,.18,0),(.851,.259,.268,0),(.96,.251,.265,0),
             (1.087,.224,.233,0),(1.162,.131,.15,0)],plum,10)
    for z,r,h,m in [(.69,.219,.162,lining),(.753,.233,.037,brass),
                    (.799,.254,.068,berry),(.864,.268,.027,light)]:
        rod((x,0,z),(x,0,z+h),r,m,10)
    block(x,0,.624,.382,.354,.271,skin,.074)
    for j in range(4):
        a=x+f*(j-1.5)*.091
        z=.601-abs(j-1.4)*.018
        block(a,.12,z,.092,.192,.211,skin,.036)
        block(a,.059,z-.091,.088,.183,.088,blush,.028)
    tube([(x-f*.132,.015,.691),(x-f*.216,.098,.606),(x-f*.171,.191,.565)],
         [.082,.079,.061],skin,8)
    if f==1:
        a=x+f*.045
        block(a,.195,.605,.094,.061,.089,gold,.017)
        block(a,.234,.605,.053,.018,.059,stone,.014)
    piece('Fore'+side,(x,0,1.029))


def studio(draft):
    for f,side in [(-1,'L'),(1,'R')]:
        arm,fore=parts['Arm'+side],parts['Fore'+side]
        arm.rotation_euler=(-.034,-f*.208,0)
        fore.location=arm.location+arm.rotation_euler.to_matrix()@Vector((0,0,-.444))
        fore.rotation_euler=(.783+.278*f,.067*f,-f*.052)
    studio_shots('Bali',draft,
                 ((.17,3.22,2.252),(0,.04,2.269),69,1260,1200),
                 ((-1.55,6.92,2.72),(0,.052,1.416),63,1410,1300),
                 ((.633,6.991,2.81),(0,.116,1.459),63,1320,1290))


# Assemble all the parts in a neutral pose before posing for the preview.
face_and_crown()
long_hair()
body()
for sign,label in [(-1,'L'),(1,'R')]:
    limbs(sign,label)
if '--draft' not in sys.argv:
    dest=ROOT/'public'/'models'/'bali.glb'
    bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',export_yup=True,
        export_normals=False,export_texcoords=False,export_animations=False)
    print('Asset:',dest.stat().st_size,'bytes')
if '--draft' in sys.argv or '--studio' in sys.argv:
    studio('--draft' in sys.argv)
