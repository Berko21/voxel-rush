"""Rush operator. +Y forward, sole at zero. Keep skin tint in Suit."""
import sys
from pathlib import Path
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from parts import (bpy, Vector, ROOT, WORK, scene, block as b, rod, tube, finish,
                   suit, ink, rubber, steel, rail, edge, pewter, cloth, glow, wood, brass, material)

glass = material('Polar', 0x098da6, .35)
white = material('Ivory', 0xe9eff1)
# Helmet with deep-set panoramic lens, jaw filter and comms
b(0,0,1.68,.49,.44,.43,ink,.11)
b(0,-.02,1.83,.53,.48,.27,steel,.095)
b(0,-.02,1.865,.33,.49,.215,rail,.07)
b(0,-.02,1.932,.112,.50,.085,suit,.018)
b(0,.22,1.807,.54,.085,.066,ink,.025)
b(0,.242,1.722,.49,.075,.153,rail,.047)
b(0,.284,1.727,.445,.029,.111,glass,.038)
b(0,.302,1.748,.411,.013,.044,glow,.02)
b(0,.304,1.77,.29,.012,.009,white,0)
b(0,.234,1.57,.265,.12,.19,steel,.06)
b(0,.30,1.573,.177,.035,.132,rubber,.03)
for i in range(3):
    b(0,.322,1.54+i*.032,.088+i*.017,.012,.009,pewter,0)
for s in (-1,1):
    b(s*.247,0,1.675,.095,.22,.24,ink,.038)
    b(s*.29,0,1.68,.043,.154,.158,suit,.015)
    b(s*.18,.218,1.588,.098,.075,.11,suit,.027)
    rod((s*.176,.24,1.576),(s*.176,.276,1.576),.039,ink,8)
    b(s*.12,-.267,1.8,.12,.03,.032,glow,0)
finish('Hero.Head')
# Carrier, shoulder straps and radio pack
b(0,0,1.136,.596,.385,.65,rubber,.1)
b(0,0,1.35,.64,.43,.246,suit,.08)
b(0,.166,1.234,.546,.175,.402,rail,.08)
b(0,.249,1.296,.42,.045,.175,steel,.04)
b(0,.278,1.31,.194,.02,.068,ink,.01)
for i in range(3):
    b((i-1)*.05,.292,1.31,.025,.012,.039,glow,0)
b(0,0,1.456,.51,.48,.107,rail,.036)
finish('Hero.Body')
b(0,-.247,1.202,.485,.205,.48,rail,.063)
b(0,-.362,1.244,.378,.066,.289,steel,.05)
b(0,-.404,1.295,.27,.022,.05,suit,0)
for i in range(3):
    b(0,-.401,1.17+i*.028,.19,.022,.013,ink,0)
rod((.229,-.26,1.32),(.27,-.28,1.75),.012,ink,6)
finish('Hero.Back')
b(0,0,.885,.625,.425,.113,ink,.035)
b(0,.226,.881,.154,.038,.088,pewter,.013)
finish('Hero.Pelvis')
for i in range(4):
    x=(i-1.5)*.133
    b(x,.248,1.061,.119,.14,.197,cloth,.015)
    b(x,.324,1.105,.124,.032,.084,steel,.014)
    b(x,.347,1.084,.045,.019,.057,ink,0)
for s in (-1,1):
    b(s*.216,.207,1.37,.094,.142,.187,ink,.014)
    b(s*.216,.284,1.364,.1,.027,.053,edge,.008)
    b(s*.316,0,.904,.117,.23,.155,cloth,.022)
finish('Hero.Spine')
for s,k in [(-1,'L'),(1,'R')]:
    b(s*.391,0,1.327,.224,.39,.28,suit,.058)
    b(s*.402,.201,1.33,.149,.028,.095,rail,.018)
    b(s*.402,.222,1.335,.088,.016,.022,white,0)
    elbow = (s*.444,.14 if s<0 else .245,1.035)
    wrist = (s*.10,.477+s*.13,1.194)
    rod((s*.39,0,1.31),elbow,.117,cloth,8)
    finish('Hero.Arm'+k)
    b(*elbow,.224,.21,.208,rail,.052)
    rod(elbow,wrist,.11,cloth,8)
    point = lambda t: Vector(elbow).lerp(Vector(wrist),t)
    rod(point(.14),point(.62),.126,steel,8)
    rod(point(.61),point(.72),.124,suit,8)
    rod(point(.72),point(.87),.112,ink,8)
    finish('Hero.Elbow'+k)
    b(*wrist,.194,.18,.161,rubber,.045)
    for i in range(3):
        b(s*.156,wrist[1]+.035-i*.046,1.212,.105,.038,.082,steel,.012)
    from surface_art import remote_gloves
    remote_gloves(s,wrist)
    finish('Hero.Hand'+k)
for s,part in [(-1,'L'),(1,'R')]:
    x=s*.159
    b(x,0,.611,.291,.326,.45,cloth,.038)
    b(x,0,.652,.301,.345,.074,ink,.015)
    b(x+s*.143,-.02,.604,.087,.242,.216,steel,.019)
    finish('Hero.Hip'+part)
    b(x,0,.298,.238,.274,.363,rail,.021)
    b(x,.135,.425,.244,.122,.24,ink,.051)
    b(x,.201,.438,.199,.061,.172,pewter,.038)
    b(x,.236,.465,.116,.012,.024,suit,0)
    finish('Hero.Knee'+part)
    b(x,.049,.124,.278,.407,.197,rubber,.04)
    b(x,.055,.042,.29,.428,.081,ink,.019)
    b(x,.18,.132,.279,.165,.114,steel,.029)
    finish('Hero.Foot'+part)
b(0,.443,1.297,.137,.48,.135,ink,.021)
b(0,.427,1.364,.12,.39,.044,steel,.016)
b(0,.727,1.308,.145,.236,.113,wood,.022)
b(0,.245,1.255,.115,.19,.12,wood,.022)
rod((0,.824,1.315),(0,1.109,1.315),.034,steel,8)
rod((0,1.024,1.315),(0,1.126,1.315),.049,ink,8)
b(0,1.018,1.369,.034,.047,.128,ink)
finish('Hero.Rifle')
tube([(0,.513,1.264),(0,.531,1.116),(0,.614,.986)],[.068]*3,rail,8)
finish('Hero.Magazine')
b(0,.387,1.279,.102,.292,.095,steel,.019)
b(0,.317,1.199,.085,.094,.165,ink)
finish('Hero.Rescue')
dest = ROOT/'public'/'models'/'hero.glb'
dest.parent.mkdir(parents=True,exist_ok=True)
from rig import operator, export_rig
def binding(name):
    key = name.split('.')[1]
    return 'Weapon' if key in ('Rifle','Rescue') else key
export_rig('Rush.Operator',dest,operator(),binding)
if '--studio' in sys.argv:
    bpy.data.objects['Hero.Rescue'].hide_render=True
    scene.render.engine='CYCLES'
    scene.cycles.samples=6
    scene.cycles.use_denoising=True
    scene.render.resolution_x,scene.render.resolution_y=720,820
    scene.render.resolution_percentage=100
    scene.world=bpy.data.worlds.new('Night')
    scene.world.color=(.038,.063,.108)
    scene.view_settings.view_transform='AgX'
    def aim(o):
        o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
    for pos,col,power in [((3,4,5),(1,.86,.72),490),((-3,2,3),(.42,.72,1),330),
                          ((0,-3,4),(.24,.65,1),650)]:
        bpy.ops.object.light_add(type='AREA',location=pos)
        o=bpy.context.object
        o.data.energy=power
        o.data.color=col
        o.data.size=3
        aim(o)
    bpy.ops.mesh.primitive_plane_add(size=100,location=(0,0,-.003))
    m=bpy.data.materials.new('Floor')
    m.diffuse_color=(.018,.027,.052,1)
    bpy.context.object.data.materials.append(m)
    bpy.ops.object.camera_add(location=(3.5,5.8,2.74))
    scene.camera=bpy.context.object
    aim(scene.camera)
    scene.camera.data.type='ORTHO'
    scene.camera.data.ortho_scale=2.46
    scene.render.filepath=str(WORK/'Hero.png')
    bpy.ops.wm.save_as_mainfile(filepath=str(WORK/'Hero.blend'))
    bpy.ops.render.render(write_still=True)
