"""House 21. Street level remains open along both axes. Units are metres."""
from math import pi, cos, sin
from pathlib import Path
from random import Random
import sys
import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from parts import ROOT, WORK, scene, material, palette, finish, block, rod, verts, faces, colors

rng = Random(21)
draft = '--draft' in sys.argv
# Cross-section: core, outer skin, recessed glass and the steel balcony cages.
for name, rgb in {
    'Basalt':0x333c49, 'Joint':0x192337, 'Void':0x0b111e, 'Rain':0x344859,
    'Render':0x939698, 'Precast':0xb7b4a7, 'Patch':0x797f86, 'Chalk':0xd0c5ae,
    'Teal':0x239993, 'Oxide':0x285157, 'Turquoise':0x40b3b0,
    'Terra':0xd76432, 'Brick':0x833629, 'Stripe':0xe99842, 'Planks':0x845543,
    'Ply':0xa97954, 'Pane':0x294054, 'Sky':0x52718a, 'Cold':0x6995a6,
    'Blackout':0x131f30, 'Decay':0x595e65, 'Paper':0xc2b591,
    'Embers':0xffab50, 'Hot':0xffdc91, 'Infrared':0xff3521, 'Scanner':0x85ecff,
}.items():
    material(name, rgb)
    if name in ('Embers','Hot','Infrared','Scanner'):
        shader = palette[name].node_tree.nodes.get('Principled BSDF')
        shader.inputs['Emission Color'].default_value = palette[name].diffuse_color
        shader.inputs['Emission Strength'].default_value = 4 if name != 'Infrared' else 10

def box(x,y,z,w,d,h,mat):
    block(x,y,z,w,d,h,mat,0)

def poly(points, mat):
    i = len(verts)
    verts.extend(points)
    faces.append(tuple(range(i,len(verts))))
    colors.append(mat)

# Local coordinates on each elevation: u along facade, z up, t out from wall centre.
def point(u,z,t):
    a,b = u,-depth-t
    return [(a,b,z),(-b,a,z),(-a,-b,z),(b,-a,z)][side]

def slab(u,z,t,w,h,d,mat):
    box(*point(u,z,t), *((d,w) if side % 2 else (w,d)), h, mat)

def panel(u,z,t,w,h,mat,angle=0):
    c,s = cos(angle),sin(angle)
    poly([point(u+c*i-s*j,z+s*i+c*j,t) for i,j in
          ((-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2))],mat)

def line(a,b,r,mat):
    rod(point(*a),point(*b),r,mat,5)

def number(u,z,t,k,mat):
    # Painted 21 with a sloping flag on the 1.
    for i,j,w,h in [(-.37,.74,.8,.16),(-.05,.39,.16,.56),(-.37,.04,.8,.16),
                     (-.69,-.31,.16,.56),(-.37,-.66,.8,.16),(.52,.04,.19,1.55)]:
        panel(u+i*k,z+j*abs(k),t,w*k,h*abs(k),mat)
    panel(u+.31*k,z+.60*abs(k),t,.36*k,.16*abs(k),mat,.6 if k>0 else -.6)

def window(u,z,w,kind,detail):
    # Outer frames cast real shadows. Thin secondary details are culled at distance.
    if not detail:
        panel(u,z,.286,w+.22,2.34,'Joint')
        panel(u,z,.303,w,2.07,kind)
        slab(u,z-1.13,.38,w+.37,.13,.34,'Patch')
        panel(u+.14*w,z,.337,.10,2.1,'Basalt')
        return
    panel(u,z+.58,.344,w,.075,'Basalt')
    panel(u,z+.97,.325,w,.13,'Brick' if kind in ('Hot','Embers') else 'Blackout')
    if kind == 'Void':
        for sign in (-1,1):
            x = u+sign*w*.49
            poly([point(x,z-.96,.32),point(x,z+.53,.32),
                  point(x-sign*.38,z-.42,.32)],'Sky')
        panel(u-.13,z-.16,.38,w*.91,.21,'Planks',.28)
        panel(u+.14,z-.55,.405,w*.8,.19,'Ply',-.19)
    elif kind in ('Hot','Embers'):
        panel(u-.42*w,z-.1,.315,.16*w,1.8,'Brick')
        panel(u+.32*w,z+.71,.32,.28*w,.17,'Ply')
        if rng.random()<.6:
            for i in range(4):
                panel(u-.12*w,z+.38-i*.15,.321,.46*w,.055,'Planks')
    else:
        panel(u-w*.36,z+.78,.32,w*.23,.25,'Sky')
        panel(u+.32*w,z-.71,.32,w*.35,.55,'Blackout')

def balcony(u,z,detail):
    if not detail:
        slab(u,z-1.42,.89,3.72,.21,1.59,'Patch')
        slab(u,z-.84,1.59,3.58,.91,.1,'Oxide')
        for s in (-1,1):
            slab(u+s*1.75,z-.84,.92,.09,.93,1.32,'Teal')
        slab(u,z-.22,1.6,3.73,.077,.14,'Basalt')
        return
    for k in range(-2,3):
        panel(u+k*.685,z-.83,1.65,.64,.77,rng.choice(['Teal','Teal','Turquoise','Oxide']))
        panel(u+k*.685,z-1.18,1.66,.64,.055,'Oxide')
        slab(u+k*.685,z-.3,1.59,.046,.31,.06,'Joint')
    for s in (-1,1):
        slab(u+s*1.76,z-.22,.91,.084,.08,1.39,'Basalt')
        slab(u+s*1.76,z+.07,1.58,.074,2.92,.074,'Basalt')
    panel(u-1.26,z-.88,1.675,.41,.6,'Terra')
    panel(u-1.26,z-.72,1.68,.41,.08,'Stripe')

def ac(u,z):
    slab(u,z,.57,1.28,.73,.61,'Render')
    panel(u,z,.89,1.22,.64,'Decay')
    for j in range(5):
        panel(u+.35,z+.2-j*.1,.91,.37,.045,'Basalt')
    for r,t,m in [(.289,.905,'Joint'),(.214,.919,'Patch'),(.101,.929,'Rain')]:
        poly([point(u-.244+r*cos(i*pi/6),z+r*sin(i*pi/6),t) for i in range(12)],m)
    line((u+.46,z-.34,.51),(u+.46,z-.59,.34),.04,'Joint')

def ground(detail):
    # Floor opening is 4.7 m wide, 4.8 m to underside of lintel.
    length = half-2.35
    if not detail:
        slab(0,5.18,0,4.7,.76,.55,'Basalt')
        slab(0,5.62,.16,half*2+.6,.33,.95,'Joint')
        slab(0,5.83,.21,half*2+.7,.14,.97,'Render')
        slab(0,5.08,.91,5.98,.32,1.76,'Oxide')
        slab(0,4.91,1.8,5.99,.11,.09,'Embers')
        slab(0,4.84,.91,3.18,.07,.2,'Hot')
        for s in [-1,1]:
            u = s*(2.35+length/2)
            slab(u,2.76,0,length,5.52,.55,'Patch')
            slab(u,.64,.04,length,1.2,.58,'Oxide')
            slab(s*2.69,2.45,.11,.64,4.88,.55,'Joint')
            slab(s*2.69,3.63,.4,.16,1.65,.07,'Embers')
            panel(u+s*.27,2.77,.322,length-1.13,2.55,'Joint')
            panel(u+s*.27,2.77,.345,length-1.41,2.28,'Pane')
            slab(u+s*.27,1.47,.42,length-1,.16,.38,'Render')
        return
    for s in (-1,1):
        u = s*(2.35+length/2)
        v = u+s*.27
        slab(v,3.35,.39,length-1.18,.093,.15,'Basalt')
        for i in [-1,1]:
            slab(v+i*(length-1.4)*.19,2.76,.385,.072,2.28,.14,'Basalt')
        panel(v,3.64,.35,length-1.44,.42,'Cold')
        panel(v,2.38,.355,length-1.45,1.39,'Blackout')
        if s<0:
            for j in range(3):
                panel(v,1.91+j*.47,.48+j*.012,length-1.12,.285,
                      ('Planks','Ply','Planks')[j],(.18,-.14,.07)[j])
        else:
            for j in range(6):
                panel(v,3.19-j*.124,.45,length-1.3,.087,'Rain')
            panel(v+.29,2.05,.416,.61,.77,'Paper',.07)
            panel(v+.29,2.24,.421,.47,.18,'Terra',.07)
        for i in range(3):
            panel(s*2.68,.55+i*.36,.392,.51,.158,'Stripe',s*.45)
        # Flush interior cladding and wayfinding.
        back = -1
        for h,l,m in [(.76,1.43,'Teal'),(1.57,.13,'Stripe'),(4.61,.41,'Basalt')]:
            panel(u,h,-.29,back*(length-.05),l,m)
        panel(u,3.1,-.31,-1.69,1.66,'Joint')
        number(u,3.1,-.32,-.78,'Scanner')
        panel(u,2.05,-.31,-2.3,.085,'Chalk')
    slab(-3.97,4.76,.36,1.58,1.19,.13,'Oxide')
    panel(-3.97,4.76,.434,1.45,1.08,'Joint')
    number(-3.93,4.73,.45,.54,'Hot')
    for i in range(3):
        panel(-5.09-i*.27,4.76,.32,.135,.55,'Chalk',-.39)
    slab(0,5.17,1.82,5.99,.37,.12,'Rain')
    for s in (-1,1):
        line((s*2.61,5.33,1.59),(s*2.61,5.84,.34),.05,'Basalt')
    for p in [-1.04,0,1.04]:
        panel(p,5.19,1.89,.57,.094,'Chalk')

# Fixed random sequence for lit, empty and damaged apartments.
def facade(detail):
    global side,depth,half
    for side in range(4):
        depth,half = (7,6) if side%2 else (6,7)
        ground(detail)
        if not detail:
            slab(0,13.08,0,2*half+.53,14.48,.55,'Decay')
            slab(0,20.34,.18,2*half+.81,.43,.87,'Basalt')
            slab(0,20.6,.2,2*half+.94,.12,.92,'Precast')
            slab(.06,13.16,.36,2.23,14.46,.34,'Brick')
            slab(.06,17.49,.56,2.15,5.91,.13,'Terra')
            number(.13,18.49,.639,1.13,'Hot')
            for u in (-1.17,1.29):
                slab(u,13.07,.47,.18,14.58,.49,'Precast')
        else:
            for u in (-.78,-.56,-.34,-.12,.10,.32,.54,.76,.98):
                panel(u,15.94,.64,.068,2.49,'Brick')
            for u in (-half+.18,half-.18):
                slab(u,12.95,.42,.148,14.06,.17,'Rain')
                for i in range(4):
                    slab(u,6.81+i*3.56,.43,.237,.08,.22,'Patch')
        for level in range(4):
            z = 7.67+3.55*level
            if level<3:
                if not detail:
                    panel(.06,z,.554,1.62,2.51,'Joint')
                    for i in range(3):
                        panel(.06+(i-1)*.466,z,.56,.37,2.32,
                              'Embers' if (level+side+i)%5==0 else 'Pane')
                else:
                    panel(.06,z-.46,.57,1.61,.13,'Basalt')
            for s in (-1,1):
                u = s*(half+1.35)/2
                if not detail:
                    panel(u,z,.281,half-1.36,3.49,('Render','Patch','Render','Precast')[(level+side+s)%4])
                else:
                    # Water streaks, flaking corners and fracture lines.
                    for i in range(6):
                        a = u+rng.uniform(-1.42,1.42)
                        h = rng.uniform(.11,.61)
                        panel(a,z-1.12-h/2,.29,rng.uniform(.034,.16),h,'Decay')
                    a = u+s*(half-1.38)*.442
                    if (level+side+s)%3==0:
                        for j in range(4):
                            panel(a+(j%2)*.063,z+1.44-j*.39,.299,.045,.48,'Rain',(-1)**j*.49)
                kind = ('Embers','Pane','Void','Blackout','Hot','Pane','Blackout','Pane',
                        'Pane','Blackout','Void','Pane','Embers','Void','Blackout','Pane')[
                        (level*3+side*5+(5 if s>0 else 0))%16]
                if (s>0 and side==0 and level==2) or (s<0 and side==3 and level==3):
                    kind = 'Embers'
                window(u,z,2.57 if half==6 else 3.12,kind,detail)
                if s == (-1 if side%2==0 else 1):
                    balcony(u,z,detail)
                elif detail and (level+side)%3==0:
                    ac(u-.61,z-1.51)
        if detail:
            for j in range(2):
                def cable(t):
                    return (half*(2*t-1),10.91+2.02*t-(2.25+j*.59)*sin(pi*t),1.95)
                for i in range(10):
                    line(cable(i/10),cable((i+1)/10),.026,'Void')
            for s in [-1,1]:
                line((s*half,11.92+s*1.01,.34),(s*half,11.92+s*1.01,2),.054,'Basalt')

facade(False)
box(0,0,5.77,14,12,.43,'Basalt')
box(0,0,20.19,14,12,.37,'Decay')
box(-1.72,.6,21.46,5.56,4.11,2.32,'Patch')
box(-1.72,.6,22.68,5.85,4.45,.26,'Joint')
box(3.3,2.7,21.39,1.23,1.23,2.62,'Brick')
box(3.3,2.7,22.74,1.54,1.54,.23,'Basalt')
rod((-2.4,.7,22.67),(-2.4,.7,27.19),.104,'Joint',6)
box(-2.4,.7,27.21,.25,.25,.32,'Infrared')
finish('Block21.Shell')

facade(True)
for k in (-1,1):
    for i in range(4):
        box(0,k*(1.06+i*1.39),5.42,13.5,.12,.23,'Joint')
    box(0,3*k,5.21,2.46,.13,.084,'Scanner')
    box(k*4.6,0,5.21,.13,2.46,.084,'Hot')
    rod((-2.4,.7,25.35),(-2.4+k*2.51,.7+k*1.76,22.78),.035,'Joint',5)
    box(-2.4,.7,25.94+k*.63,2.41,.08,.07,'Basalt')
    for j in range(4):
        box(-3.35+j*.68,.7,25.94+k*.63,.048,1.05,.05,'Basalt')
for i in range(9):
    box(-3.9+i*.29,-1.48,21.57,.16,.079,1.17,'Basalt')
for i in range(3):
    box(3.5+i*.72,-2.6,21.04,.46,.46,1.11,'Render')
    box(3.5+i*.72,-2.6,21.62,.62,.62,.13,'Joint')
finish('Block21.Detail')

dest = ROOT/'public'/'models'/'block21.glb'
if not draft:
    bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',export_yup=True,
        export_normals=False,export_texcoords=False,export_animations=False)
    print('Block 21:',dest.stat().st_size,'bytes')

if draft or '--studio' in sys.argv:
    # Display plinth and photographic lighting are outside the game export.
    scene.render.engine='CYCLES'
    scene.cycles.samples=4 if draft else 56
    scene.cycles.sample_clamp_indirect=3
    scene.cycles.use_denoising=False
    scene.world=bpy.data.worlds.new('Blue hour')
    scene.world.color=(.095,.164,.31)
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    box(0,0,-.36,18.9,16.8,.66,'Basalt')
    box(0,0,-.09,19,16.9,.16,'Patch')
    for k in range(-8,9):
        box(k,0,-.003,.023,16.81,.011,'Decay')
    for k in range(-7,8):
        box(0,k,-.003,18.99,.024,.01,'Decay')
    finish('Studio plinth')
    bpy.ops.mesh.primitive_plane_add(size=400,location=(0,0,-.704))
    bpy.context.object.data.materials.append(palette[material('Midnight',0x122034,.24,.42)])
    def aim(obj,to):
        obj.rotation_euler=(Vector(to)-obj.location).to_track_quat('-Z','Y').to_euler()
    for pos,to,power,c,size in [
            ((-16,-20,31),(0,0,11),11500,(.89,.84,.76),13),
            ((15,-9,23),(0,0,9),6600,(.38,.69,1),10),
            ((-9,14,25),(0,0,13),22000,(.25,.56,1),9),
            ((-9,-12,6),(0,-5,2),1450,(1,.39,.11),4),
            ((0,-6.99,4.77),(0,-7,0),460,(1,.41,.1),2.7),
            ((7.94,0,4.77),(8,0,0),450,(1,.41,.1),2.7),
            ((0,0,4.96),(0,0,0),560,(.21,.67,1),3)]:
        bpy.ops.object.light_add(type='AREA',location=pos)
        lamp=bpy.context.object
        lamp.data.energy,lamp.data.color,lamp.data.size=power,c,size
        aim(lamp,to)
    bpy.ops.object.camera_add(location=(27,-46,26.5))
    camera=scene.camera=bpy.context.object
    camera.data.type='ORTHO'
    camera.data.ortho_scale=33.7
    aim(camera,(0,0,12.31))
    scene.render.resolution_x,scene.render.resolution_y=1360,1580
    scene.render.resolution_percentage=43 if draft else 100
    scene.render.filepath='//Block21.png'
    if not draft:
        bpy.ops.object.select_all(action='DESELECT')
        for area in bpy.context.screen.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.region_3d.view_perspective='CAMERA'
                area.spaces.active.shading.color_type='MATERIAL'
        bpy.ops.wm.save_as_mainfile(filepath=str(WORK/'Block21.blend'),compress=True)
    scene.render.filepath=str(WORK/('Block21-draft.png' if draft else 'Block21.png'))
    bpy.ops.render.render(write_still=True)
