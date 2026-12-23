"""Chinazavr. +Y faces the player, +Z up. Export before posing in the studio."""
import sys
from math import cos, sin, pi
from pathlib import Path
from random import Random
import bpy
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from parts import (ROOT, scene, finish, loft, rod, tube, block, material,
                   ink, steel, edge, rail, pewter, rubber, glow, brass)
from boss_studio import face_surface, studio_shots

skin = material('Warm olive', 0xd3936c)
teal = material('Lagoon', 0x198e93)
aqua = material('Turquoise', 0x38beba)
deep = material('Shadow teal', 0x115462)
seam = material('Midnight', 0x152833)
cloth = material('Cargo twill', 0x243649)
bone = material('Ivory', 0xffedc2)
amber = material('Amber', 0xff9d28)
parts = {}


def piece(name, pivot):
    key = 'chinazavr.'+name
    finish(key)
    obj = scene.objects[key]
    obj.data.transform(Matrix.Translation(-Vector(pivot)))
    obj.location = pivot
    parts[name] = obj


def rings(x, rows, mat, n=12):
    loft([[(x+w*cos(2*pi*i/n), y+d*sin(2*pi*i/n), z) for i in range(n)]
          for z,w,d,y in rows],mat)


def oval(x,y,z,w,d,h,mat,n=8):
    rings(x,[(z+v*h,w*r,d*r,y) for v,r in
             [(-1,.24),(-.66,.74),(0,1),(.62,.81),(1,.27)]],mat,n)


def portrait():
    hair = material('Espresso',0x261b1c)
    brown = material('Chestnut',0x392726)
    gloss = material('Warm hair highlights',0x543b32)
    dark = material('Roots',0x19151b)
    crease = material('Crease',0x945b44)
    lips = material('Rose',0xbc6560)
    upper = material('Upper lip',0x984843)
    line = material('Mouth',0x5c2825)
    shade = material('Whiskers',0x785140)
    iris = material('Brown eyes',0x362019)
    white = material('Eyes',0xecd2b6)
    rng = Random(52)
    # Profile taken from the less foreshortened frontal reference.
    levels = [
        (1.737,.096,.281,.045),(1.758,.14,.345,-.012),(1.80,.184,.362,-.088),
        (1.865,.246,.36,-.162),(1.954,.287,.354,-.236),(2.05,.321,.332,-.289),
        (2.138,.335,.328,-.32),(2.205,.327,.334,-.329),(2.265,.322,.347,-.326),
        (2.365,.319,.332,-.313),(2.473,.301,.293,-.28),(2.578,.199,.208,-.206),
        (2.641,.065,.062,-.068)]

    def relief(g):
        return (.084*g(0,2.104,.054,.146)+.119*g(0,2.018,.065,.061)
                +.052*g(.069,2.022,.027,.027)-.015*g(.049,2.002,.017,.014)
                +.023*g(.131,2.235,.115,.045)-.031*g(.141,2.169,.10,.048)
                +.022*g(.202,2.081,.096,.064)+.017*g(0,1.925,.132,.052)
                +.016*g(0,1.797,.122,.041)-.008*g(0,1.853,.087,.018)
                -.006*g(0,1.974,.009,.023))
    section,face,ribbon = face_surface(levels,relief,skin)
    for f in [-1,1]:
        def strip(samples,mat,depth=.006):
            ribbon([(f*x,z-r,z+r) for x,z,r in samples],mat,depth)
        oval(f*.32,.001,2.075,.047,.057,.1,skin)
        oval(f*.333,.042,2.084,.024,.02,.064,crease)
        oval(f*.32,.057,2.054,.019,.016,.039,skin)
        # Broad angled brows, low upper lids and dark irises.
        strip([(.068,2.158,.001),(.087,2.164,.013),(.116,2.168,.021),
               (.153,2.169,.021),(.187,2.169,.02),(.214,2.165,.002)],white,.009)
        strip([(.105,2.17,.008),(.118,2.17,.021),(.136,2.17,.025),
               (.155,2.17,.024),(.171,2.171,.016),(.175,2.171,.008)],iris,.013)
        strip([(.12,2.173,.01),(.132,2.173,.019),(.148,2.173,.019),
               (.16,2.173,.009)],dark,.017)
        oval(f*.131,face(f*.131,2.183)+.024,2.183,.004,.003,.004,bone,6)
        strip([(.06,2.157,.001),(.085,2.18,.004),(.117,2.192,.0065),
               (.156,2.196,.005),(.189,2.19,.005),(.222,2.161,.001)],hair,.019)
        strip([(.063,2.155,.001),(.121,2.146,.0025),(.162,2.145,.002),
               (.19,2.149,.003),(.217,2.16,.001)],crease,.01)
        strip([(.071,2.179,.001),(.112,2.204,.002),(.169,2.209,.002),
               (.212,2.185,.001)],crease,.006)
        strip([(.026,2.222,.006),(.057,2.228,.018),(.11,2.244,.021),
               (.181,2.258,.023),(.228,2.259,.017),(.258,2.25,.011),(.287,2.222,.001)],hair,.01)
        strip([(.039,2.218,.002),(.102,2.237,.012),(.183,2.254,.015),
               (.229,2.256,.009),(.271,2.235,.001)],dark,.014)
        for i in range(8):
            x=.032+i*.009
            z=2.218+(x-.032)*.27+rng.uniform(-.004,.004)
            strip([(x,z,.002),(x+.011,z+.025,.001)],brown,.015)
        strip([(.029,1.995,.001),(.047,2.003,.006),(.062,2.008,.006),
               (.078,2.009,.001)],line,.007)
        strip([(.079,2.0,.001),(.092,2.013,.002),(.089,2.038,.001)],crease)
        # Light, tapered moustache. Keep the central philtrum clear.
        for i in range(47):
            x=rng.uniform(.034,.149)
            z=1.974-.26*x+rng.uniform(-.012,.01)
            strip([(x,z,.0007),(x+.006,z-.006,.0013),(x+.009,z-.011,.0005)],
                  shade if i%6 else brown,.004)
        for i in range(48):
            x=rng.uniform(.002,.168)
            z=1.745+1.85*x*x+rng.uniform(0,.026)
            if x<section(z)[0]-.019:
                strip([(x,z,.0023),(x+.002,z+.004,.001)],shade,.003)
    mouth=[(-.122,1.917),(-.082,1.912),(-.039,1.907),(0,1.905),
           (.039,1.906),(.084,1.914),(.12,1.918)]
    ribbon([(x,z,z+h) for (x,z),h in zip(mouth,[.001,.014,.026,.02,.026,.013,.001])],upper,.008)
    ribbon([(x,z-h,z) for (x,z),h in zip(mouth,[.001,.015,.032,.036,.031,.016,.001])],lips,.01)
    ribbon([(x,z-.002,z+.003) for x,z in mouth],line,.014)
    ribbon([(-.003,2.235,2.24),(.002,2.234,2.241)],upper,.004)
    def lock(points,radii,mat,n=7,axis=(0,1,0)):
        # Round the locks at their crests, with a tapered tip over the temple.
        keys=[Vector((*pt,r)) for pt,r in zip(points,radii)]
        curve=[keys[0]]
        for i in range(len(keys)-1):
            a,b=keys[i:i+2]
            prev,after=keys[max(0,i-1)],keys[min(len(keys)-1,i+2)]
            curve.extend([(.5625*(a+b)-.0625*(prev+after)), b])
        tube([v.xyz for v in curve],[v.w for v in curve],mat,n,axis)

    # Swept curtains. The longer bank falls across the left side of the picture.
    rings(0,[(2.285,.336,.307,-.052),(2.426,.365,.37,-.039),
             (2.556,.319,.313,-.042),(2.625,.23,.232,-.039),(2.659,.104,.157,-.03)],dark,16)
    for f in (-1,1):
        lock([(f*.285,.071,2.47),(f*.332,.052,2.317),(f*.323,.078,2.194),
              (f*.313,.079,2.107)],[.074,.057,.033,.008],hair,8)
        for j in range(7):
            y=.137-.057*j
            drop=.085*j/6
            lock([(-.03,y,2.555),(.128*f,y,2.632+rng.uniform(-.02,.02)),(.257*f,y-.027,2.57+rng.uniform(-.03,.02)),
                  ((.346+rng.uniform(-.013,.014))*f,y-.018,2.443),(.337*f,y-.035,2.316-drop),
                  (.313*f,y-.069,2.22-drop)],
                 [.054,.072,.083,.064,.036,.005],brown if j%3==0 else hair,7,axis=(0,1,0))
        for j in range(6):
            h=j*.012
            depth=.254+j*.016
            tip=2.318 if f==1 else 2.385
            root=-.088+j*.004
            pts=[(root,depth-.058,2.51),(root+f*.051,depth-.02,2.61-h),
                 (root+f*.15,depth-.01,2.62-h),
                 (f*(.208-h*.84),depth,2.59-h*1.72),
                 (f*(.339-h*.84),depth-.049,2.471-h*1.68),
                 (f*.347,depth-.154,tip+.07-h*.85),
                 (f*.321,depth-.257,tip-.04-h*.45)]
            lock(pts,[.038,.055,.062,.071,.06,.033,.006],
                 [hair,brown,hair,brown,hair,brown][j],8,axis=(0,1,0))
            if j in (2,5):
                lock([(x,y+.038,z+.019) for x,y,z in pts[1:-1]],
                     [.003,.014,.017,.013,.002],gloss,5,axis=(0,1,0))
    for i in range(4):
        z=i*.022
        lock([(-.065,.327,2.525+z),(.031,.389,2.516+z),(.128,.411,2.399+z),
              (.249,.345,2.323+z),(.355,.176,2.34+z)],
             [.022,.041,.041,.024,.002],brown if i%2 else hair,7,axis=(0,1,0))
    for j in range(4):
        d=j*.016
        lock([(-.08,.347,2.483+d),(-.187,.358,2.541+d),(-.293,.304,2.483+d),
              (-.348,.192,2.323+d),(-.337,.081,2.246+d)],
             [.018,.034,.028,.019,.003],hair if j%2 else brown)
    # Nape
    rings(0,[(1.992,.19,.088,-.206),(2.18,.298,.157,-.182),
             (2.385,.339,.205,-.155),(2.551,.248,.176,-.126)],hair,12)
    piece('Head',(0,0,1.747))


def body():
    rings(0,[(.619,.384,.269,0),(.786,.425,.303,0),(.905,.394,.261,0)],cloth)
    rings(0,[(.778,.412,.306,0),(.877,.439,.319,0),(.955,.453,.332,.011),
             (1.086,.428,.329,.006),(1.207,.446,.348,0),(1.477,.526,.364,-.023),
             (1.616,.514,.309,-.034),(1.745,.266,.208,0)],teal)
    rings(0,[(.758,.422,.303,0),(.802,.446,.317,0),(.846,.424,.312,0)],deep)
    rings(0,[(.833,.425,.312,0),(.854,.438,.317,0)],aqua)
    rod((0,0,1.547),(0,0,1.843),.196,skin)
    # Folded hood and ribbed collar.
    rings(0,[(1.316,.286,.168,-.247),(1.486,.434,.212,-.268),
             (1.707,.469,.25,-.192),(1.819,.37,.173,-.185)],deep)
    rings(0,[(1.546,.335,.322,-.038),(1.668,.421,.337,-.043),
             (1.77,.364,.284,-.081)],seam)
    block(0,.312,1.017,.539,.08,.223,deep,.069)
    block(0,.354,1.012,.482,.027,.181,teal,.064)
    for f in [-1,1]:
        tube([(f*.032,.299,1.571),(f*.198,.285,1.654),(f*.325,.19,1.695),
              (f*.39,-.057,1.752),(f*.32,-.274,1.758)],
             [.061,.071,.073,.079,.075],aqua,8,axis=(0,0,1))
        x=.152*f
        rod((x,.292,1.576),(x,.342,1.576),.036,brass)
        z=1.301+.033*f
        tube([(x,.349,1.575),(x*1.19,.358,1.44),(x*1.15,.369,z)],[.015]*3,bone)
        rod((x*1.15,.369,z),(x*1.15,.369,z-.052),.019,rail)
        rod((f*.253,.365,1.076),(f*.175,.367,.974),.012,aqua)
    # Three stacked chevrons echo the three landings.
    for j,m in enumerate([bone,glow,ink]):
        z=1.452-.075*j
        tube([(-.115,.351,z),(0,.367,z-.054),(.115,.351,z)],
             [.022,.027,.022],m,5,axis=(0,1,0))
    piece('Body',(0,0,.822))


def leg(f,side):
    x=.258*f
    rings(x,[(.433,.16,.153,0),(.537,.202,.19,.025),(.704,.221,.236,0),
             (.822,.204,.202,0),(.882,.148,.162,0)],cloth,10)
    rod((x,0,.568),(x,0,.635),.224,seam,10)
    block(x+f*.183,.074,.656,.121,.256,.194,rail,.03)
    block(x+f*.224,.077,.693,.068,.268,.079,steel,.017)
    block(x+f*.185,.203,.68,.069,.028,.045,amber)
    piece('Thigh'+side,(x,0,.822))
    # Compression rings, segmented sole and inset piston on each boot.
    rings(x,[(.106,.213,.219,0),(.259,.183,.183,0),(.436,.191,.184,0),
             (.524,.148,.132,0)],ink,10)
    for z,r,h,m in [(.222,.215,.066,steel),(.294,.196,.024,glow),
                    (.327,.217,.066,deep),(.387,.211,.052,pewter)]:
        rod((x,0,z),(x,0,z+h),r,m,10)
    block(x,.173,.463,.31,.135,.252,rail,.056)
    block(x,.246,.468,.269,.038,.187,teal,.051)
    block(x,.271,.467,.198,.029,.121,deep,.031)
    for j in [-1,1]:
        rod((x,.295,.444),(x+.069*j,.295,.489),.014,glow,5)
    block(x,.073,.171,.434,.597,.174,rail,.056)
    block(x,.244,.158,.451,.316,.141,steel,.045)
    block(x,.069,.087,.466,.684,.092,ink,.032)
    block(x,.069,.111,.468,.686,.023,glow,.011)
    for i in range(5):
        block(x,.341-i*.136,.034,.46,.119,.068,rubber,.015)
    for i in [-1,1]:
        a=x+i*.201
        rod((a,.05,.171),(a,.05,.344),.04,brass)
        rod((a,.05,.24),(a,.05,.379),.046,rail)
        rod((a,.05,.283),(a,.05,.309),.048,amber)
    for j in range(3):
        block(x+.123*(j-1),.393,.181,.084,.042,.042,pewter,.009)
    piece('Boot'+side,(x,0,.462))


def arm(f,side):
    x=.596*f
    rings(x,[(1.057,.137,.147,0),(1.173,.186,.197,0),(1.399,.198,.195,0),
             (1.534,.213,.202,0),(1.639,.169,.161,0),(1.692,.104,.117,0)],teal,10)
    for z,r,h,m in [(1.102,.178,.078,deep),(1.198,.196,.032,aqua),
                    (1.389,.209,.065,seam),(1.451,.218,.039,bone)]:
        rod((x,0,z),(x,0,z+h),r,m,10)
    # Black shoulder yoke with turquoise trim.
    rings(x,[(1.497,.223,.224,0),(1.612,.204,.218,0),(1.686,.139,.168,0),
             (1.703,.107,.104,0)],cloth,10)
    for j in [-1,1]:
        block(x+j*.05,.206,1.568,.053,.033,.074,aqua,.009)
    piece('Arm'+side,(x,0,1.51))
    rings(x,[(.731,.139,.142,0),(.895,.175,.182,0),(1.048,.189,.183,0),
             (1.152,.13,.131,0),(1.213,.054,.064,0)],deep,10)
    for z,r,h,m in [(.739,.172,.142,ink),(.806,.181,.037,amber),
                    (.899,.192,.064,teal),(1.021,.194,.07,aqua)]:
        rod((x,0,z),(x,0,z+h),r,m,10)
    block(x,.152,.978,.244,.11,.211,rail,.032)
    block(x,.212,.978,.196,.025,.148,steel,.031)
    block(x,.229,.977,.132,.02,.029,glow)
    block(x,0,.689,.315,.295,.266,ink,.061)
    for j in range(4):
        a=x+f*(j-1.5)*.076
        z=.677-.015*abs(j-1.4)
        block(a,.131,z,.071,.135,.162,cloth,.017)
        block(a,.185,z-.031,.065,.044,.082,skin,.017)
    tube([(x-f*.132,.01,.746),(x-f*.184,.086,.689),(x-f*.133,.149,.649)],
         [.069,.065,.046],rubber,7)
    oval(x-f*.133,.159,.645,.046,.047,.041,skin)
    piece('Glove'+side,(x,0,1.089))


def studio(draft):
    for f,side in [(-1,'L'),(1,'R')]:
        top,fore = parts['Arm'+side],parts['Glove'+side]
        top.rotation_euler = (-.14,-f*.215,0)
        fore.location=top.location+top.rotation_euler.to_matrix()@Vector((0,0,-.421))
        fore.rotation_euler = (.64+.19*f,f*.052,-f*.12)
    studio_shots('Chinazavr',draft,
                 ((.188,2.77,2.157),(0,.03,2.16),71,1280,1180),
                 ((-1.889,6.49,2.603),(0,.075,1.318),66,1410,1340))


portrait()
body()
for sign,label in [(-1,'L'),(1,'R')]:
    leg(sign,label)
    arm(sign,label)
if '--draft' not in sys.argv:
    dest=ROOT/'public'/'models'/'chinazavr.glb'
    bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',export_yup=True,
        export_normals=False,export_texcoords=False,export_animations=False)
    print('Asset:',dest.stat().st_size,'bytes')
if '--draft' in sys.argv or '--studio' in sys.argv:
    studio('--draft' in sys.argv)
