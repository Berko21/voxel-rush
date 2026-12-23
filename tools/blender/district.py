"""Static city kit. Each building has the same four open entrances as the map."""
from math import sin, cos, pi
from pathlib import Path
from random import Random
import sys
import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from parts import ROOT, WORK, scene, finish, block, rod, material, palette, verts, faces, colors

for key, rgb in {
    'slate':0x333e52, 'joint':0x182435, 'void':0x0c1421, 'tin':0x697f89,
    'plaster':0xaea997, 'cream':0xcbb89b, 'cement':0x888c92, 'stone':0x586070,
    'teal':0x258e8b, 'green':0x23515a, 'jade':0x487564, 'wine':0x883857,
    'rust':0xb75532, 'brick':0x884137, 'gold':0xde9845, 'board':0x965e42,
    'wood':0xb37f54, 'glass':0x31495f, 'blue':0x638898, 'cold':0x8cabb3,
    'paper':0xe3d3aa, 'Embers':0xffa443, 'Hot':0xffdb92, 'Infrared':0xff3546,
    'Scanner':0x6ceeff, 'Rose':0xff5486, 'Lime':0x87ffbc,
}.items():
    material(key,rgb)
    if key[0].isupper():
        shader = palette[key].node_tree.nodes.get('Principled BSDF')
        shader.inputs['Emission Color'].default_value = palette[key].diffuse_color
        shader.inputs['Emission Strength'].default_value = 3.2

def box(x,y,z,w,d,h,m):
    block(x,y,z,w,d,h,m,0)

def poly(points,m):
    i = len(verts)
    verts.extend(points)
    faces.append(tuple(range(i,len(verts))))
    colors.append(m)

# Coordinates on a facade. Local u runs left to right, v up, t towards the street.
def pos(u,v,t):
    a,b = u,-depth-t
    return [(a,b,v),(-b,a,v),(-a,-b,v),(b,-a,v)][side]

def slab(u,v,t,w,h,d,m):
    box(*pos(u,v,t), *((d,w) if side%2 else (w,d)), h,m)

def panel(u,v,t,w,h,m,angle=0):
    c,s = cos(angle),sin(angle)
    poly([pos(u+c*i-s*j,v+s*i+c*j,t) for i,j in
          ((-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2))],m)

def pipe(a,b,r,m):
    rod(pos(*a),pos(*b),r,m,5)

def shop(detail):
    span = half-2.35
    industrial = kind in ('Foundry','Depot','Ruin')
    home = kind in ('Villa','Flats')
    if not detail:
        slab(0,5.21,0,4.70,.82,.55,'joint')
        slab(0,5.63,.14,2*half+.67,.34,.84,'slate')
        slab(0,5.09,.88,5.94,.36,1.54,trim)
        slab(0,4.88,1.64,5.97,.10,.087,light)
        # Same mounting surface for the individual street names in the game.
        slab(0,6.57,.48,6.94,1.59,.48,'joint')
        panel(0,6.57,.727,6.66,1.39,'void')
    for s in (-1,1):
        u=s*(half+2.35)/2
        a=u+s*.26
        w=span-1.29
        if not detail:
            slab(u,2.76,0,span,5.52,.55,base)
            panel(u,.48,.287,span,.91,trim)
            panel(s*2.64,2.44,.29,.56,4.83,'joint')
            panel(s*2.64,3.61,.308,.135,1.92,light)
            panel(a,2.68,.3,w+.23,3.05,'joint')
            panel(a,2.68,.32,w,2.8,'glass' if not industrial else 'stone')
            panel(a,3.69,.34,w,.69,'blue' if not industrial else 'tin')
            panel(a,2.37,.35,.094,2.12,'slate')
            panel(a,3.36,.36,w,.1,'joint')
            continue
        # Interior uses reversed winding. All details stay flush with collision walls.
        panel(u,.67,-.283,-span,1.31,trim)
        panel(u,1.39,-.29,-span,.088,'cream')
        panel(u,4.63,-.29,-span,.44,'slate')
        if s==1:
            panel(u,2.94,-.289,-1.6,1.87,'slate')
            panel(u,2.94,-.297,-1.42,1.69,'cream')
            panel(u,3.35,-.305,-1.31,.69,trim)
            for j in range(3):
                panel(u+.13,2.8-j*.19,-.309,-.93,.078,'stone')
        else:
            for j in (-1,1):
                panel(u+j*.32,2.9,-.3,-.165,.92,light,.73)
                panel(u+j*.32,2.29,-.3,-.165,.92,light,-.73)
        for j in range(3):
            panel(s*2.64,.46+j*.37,.311,.42,.14,'gold',s*.46)
        slab(a,1.125,.39,w+.34,.145,.24,'cement')
        if industrial or (side+int(s)+index)%4==0:
            for j in range(11):
                panel(a,1.41+j*.187,.376,w,.075,'slate')
            if industrial and s==1:
                for j in range(2):
                    panel(a,1.86+j*.75,.405+j*.01,w+.26,.23,'board' if j else 'wood',.29-j*.47)
        elif home:
            for j in (-1,1):
                panel(a+j*w*.355,2.32,.368,w*.235,1.93,'void')
            panel(a,2.78,.38,w,.084,'slate')
            panel(a,1.62,.38,w,.44,'jade')
        else:
            panel(a,3.84,.37,w*.7,.072,light)
            for j in range(3):
                panel(a,1.43+j*.6,.382,w,.085,'void')
                for i in range(5):
                    if rng.random()<.32:
                        continue
                    panel(a+(i-2)*w*.178,1.63+j*.6,.375,w*.145,.31,
                          rng.choice(['teal','brick','gold','void','cream']))
            panel(a,2.35,.394,.09,2.1,'joint')
        for i in range(4):
            panel(u+rng.uniform(-1.2,1.2),4.99,.285,rng.uniform(.06,.16),rng.uniform(.1,.7),'stone')
        panel(s*3.19,6.56,.74,.06,.96,light)
    if detail:
        slab(0,4.842,.87,2.65,.065,.23,'Hot')
        for k in [-1,1]:
            pipe((k*2.76,5.27,1.51),(k*2.76,5.91,.31),.04,'joint')

def pane(u,z,w,h,detail,n,broken=False):
    lit = (n+side*7+index*3)%9 in (0,4) and not broken
    if not detail:
        panel(u,z,.298,w+.19,h+.21,'joint')
        panel(u,z,.32,w,h,'void' if broken else ('Embers' if lit else 'glass'))
        panel(u+.11*w,z,.358,.105,h,'slate')
        return
    panel(u,z+.25*h,.372,w,.07,'slate')
    panel(u,z-h*.5-.073,.36,w+.28,.11,'cement')
    if broken:
        for s in (-1,1):
            x=u+s*w*.488
            poly([pos(x,z-h*.48,.34),pos(x,z+h*.45,.34),pos(x-s*.38,z-h*.25,.34)],'blue')
        panel(u,z-.13,.398,w+.02,.16,'board',.22)
    elif lit:
        panel(u-w*.397,z,.337,w*.2,h,'brick')
        for i in range(3):
            panel(u,z+.44*h-i*.13,.35,w,.05,'board')
    else:
        panel(u,z+.375*h,.335,w,h*.21,'blue')
        panel(u,z-.4*h,.35,w,.17*h,'joint')
        if n%4==1:
            panel(u+.3*w,z,.343,.087,h,'slate')

def upper(detail):
    w=half*2+.54
    if not detail:
        slab(0,(roof+5.7)/2,0,w,roof-5.7,.55,base)
        slab(0,roof,.09,w+.36,.36,.82,'joint')
        slab(0,roof+.219,.08,w+.24,.11,.75,'tin')
    if kind in ('Hotel','Flats','Ruin'):
        count = {'Hotel':5,'Flats':4,'Ruin':2}[kind]
        for j in range(count):
            h=8.78+3.16*j
            for i in range(-2,3):
                u=i*2.58
                pane(u,h,1.79,2.07,detail,j*5+i,kind=='Ruin' and (i+j+side)%3!=0)
            if not detail:
                panel(0,h-1.413,.31,w,.21,'stone')
            if kind=='Flats':
                u=(-1 if side%2 else 1)*3.86
                if not detail:
                    slab(u,h-1.24,.83,5.11,.19,1.36,'cement')
                    slab(u,h-.72,1.41,5,.94,.14,trim)
                else:
                    for k in (-1,1):
                        slab(u+k*2.45,h-.72,.87,.09,1,1.17,trim)
                    for k in range(7):
                        panel(u+(k-3)*.68,h-.72,1.49,.625,.73,'teal' if k%3 else 'green')
                    slab(u,h-.13,1.42,5.16,.09,.13,'slate')
            if kind=='Hotel' and not detail:
                for k in (-1,1):
                    panel(k*5.16,h-.98,.37,1.82,.1,light)
        if kind=='Hotel' and not detail:
            for k in (-1,1):
                slab(k*6.39,14.83,.46,.44,17.39,.59,trim)
                panel(k*6.39,14.83,.768,.117,16.94,light)
            slab(0,roof+.17,.37,13.98,.12,.37,light)
        if kind=='Ruin':
            for i in range(-3,4):
                h=[1.78,.88,.39,.14,.54,2.69,3.83][(i+side)%7]
                if not detail:
                    slab(i*1.97,roof+h/2,0,1.93,h,.48,'stone')
                else:
                    for k in (-1,1):
                        pipe((i*1.97+k*.45,roof+h,0),(i*1.97+k*.64,roof+h+.91,.09),.039,'rust')
                    panel(i*1.94,roof-.67,.38,.09,1.58,'joint',.43)
    elif kind=='Hall':
        if not detail:
            slab(0,10.36,.31,7.11,5.66,.41,trim)
            slab(0,10.36,.58,6.38,5.16,.21,'joint')
            for k in (-1,1):
                slab(k*5,9.97,.43,1.73,7.53,.7,'slate')
                for i in (-1,0,1):
                    panel(k*5+i*.42,10.36,.792,.118,6.38-abs(i),light)
            for j in range(3):
                slab(0,13.26+j*.54,.5,9.35-j*1.83,.43,.59,'cream')
        else:
            # A torn sunburst movie poster.
            panel(0,10.29,.695,5.97,4.89,'wine')
            poly([pos(1.25*cos(t*pi/9),10.65+1.25*sin(t*pi/9),.71) for t in range(18)],'Embers')
            for k in range(5):
                panel(0,10.44-k*.23,.72,2.74,.085,'wine')
            for i in range(-4,5):
                h=.69+(i*5%7)*.24
                panel(i*.64,7.88+h/2,.73,.65,h,'joint')
                panel(i*.64,7.58+h,.74,.28,.14,'Scanner')
    elif kind=='Villa':
        for i in [-1,0,1]:
            pane(i*4.17,8.45,2.28,1.94,detail,i)
            for s in (-1,1):
                if not detail:
                    panel(i*4.17+s*1.48,8.45,.324,.5,2.17,trim)
                else:
                    for j in range(5):
                        panel(i*4.17+s*1.48,7.78+j*.32,.36,.44,.09,'joint')
    else:
        n=6 if kind=='Foundry' else 4
        for i in range(n):
            u=(i-(n-1)/2)*(w-1.15)/n
            pane(u,8.78,(w-2.92)/n,2.05,detail,i,kind=='Foundry' and i==1)
        if not detail:
            for s in (-1,1):
                slab(s*(half-.28),7.94,.39,.59,4.35,.63,trim)
            if kind=='Arcade':
                for j in (0,1):
                    slab(0,10.24+j*.39,.49,w+.24,.14,.61,light)
            elif kind=='Terminal':
                for j in (-1,1):
                    slab(j*5.15,9,.54,.7,6.02,.76,'cream')
                slab(0,10.68,.77,11.4,.42,.78,trim)
                panel(0,10.68,1.17,10.66,.092,light)
            else:
                panel(0,6.27,.316,w,.68,trim)
        elif kind in ('Foundry','Depot'):
            for i in range(-6,7):
                panel(i*.95,7.99,.418,.094,4.16,'stone')
    if detail:
        for s in (-1,1):
            slab(s*(half-.14),roof/2+2.97,.412,.13,roof-5.83,.146,'slate')
        if side%2==0:
            for k in range(2):
                def cable(t):
                    return (half*(t*2-1),9+1.3*t-(1.43+k*.47)*sin(pi*t),1.68)
                for j in range(7):
                    pipe(cable(j/7),cable((j+1)/7),.026,'joint')
            for s in (-1,1):
                pipe((s*half,9.65+s*.65,.25),(s*half,9.65+s*.65,1.75),.055,'slate')

def skyline(detail):
    if not detail:
        box(0,0,5.73,14,2*radius,.33,'slate')
        box(0,0,roof-.06,14,2*radius,.21,'stone')
    else:
        for s in (-1,1):
            box(s*3,0,5.44,.34,2*radius,.22,'joint')
            box(s*3,0,5.31,.147,2.7,.043,light)
            box(0,s*3,5.43,14,.26,.23,'joint')
        box(0,0,5.42,3.65,1.82,.21,'joint')
        for i in range(-2,3):
            box(i*.64,0,5.297,.18,1.52,.066,'Hot')
    if kind in ('Villa','Foundry','Depot'):
        n = 3 if kind=='Foundry' else 1
        for i in range(n):
            left = -7.52 + i*15.04/n
            right = left+15.04/n
            peak = right-.53 if n==3 else 0
            h=roof+(2.57 if n==3 else 3.99)
            mat='brick' if kind=='Villa' else 'green'
            if not detail:
                for k in (-1,1):
                    y=k*(radius+.41)
                    p=[(left,y,roof+.12),(right,y,roof+.12),(peak,y,h)]
                    poly(p if k<0 else p[::-1],trim)
                for a,b,z1,z2 in [(left,peak,roof+.12,h),(peak,right,h,roof+.12)]:
                    y=radius+.42
                    poly([(a,-y,z1),(b,-y,z2),(b,y,z2),(a,y,z1)],mat)
            else:
                for j in range(-6,7):
                    rod((left,j,roof+.16),(peak,j,h+.046),.045,'slate',4)
                    if n==1:
                        rod((right,j,roof+.16),(peak,j,h+.046),.045,'slate',4)
    if detail:
        return
    if kind in ('Foundry','Villa'):
        for x in ([-4,4] if kind=='Foundry' else [-4]):
            height=10 if kind=='Foundry' else 5.2
            box(x,2,roof+height/2,1.26,1.26,height,'brick')
            box(x,2,roof+height,1.46,1.46,.37,'joint')
            box(x,2,roof+height-.75,1.29,1.29,.38,'cream')
    elif kind=='Terminal':
        for k in [-1,1]:
            box(k*3,0,roof+.74,3.61,11.62,1.44,'green')
            box(k*3,0,roof+1.56,3.91,11.84,.21,'tin')
    elif kind not in ('Ruin','Depot'):
        box(-1.3,1,roof+1,5.41,3.97,2.21,'cement')
        box(-1.3,1,roof+2.13,5.72,4.28,.22,'joint')
        rod((-2,1,roof+2),(-2,1,roof+5.33),.072,'joint',5)
        box(-2,1,roof+4.6,2.08,.061,.062,'tin')
        box(-2,1,roof+5.37,.21,.21,.23,'Infrared')
        for j in range(3):
            box(2+j*1.14,-3,roof+.64,.93,.89,1.32,'slate')
            box(2+j*1.14,-3,roof+1.36,1.12,1.11,.12,'tin')

specs = [
    ('Hall',6,13.6,'brick','wine','Rose'),
    ('Foundry',6,10.44,'brick','rust','Embers'),
    ('Villa',6,10.03,'cream','jade','Hot'),
    ('Hotel',7,23.3,'cement','wine','Rose'),
    ('Arcade',7,10.98,'green','teal','Scanner'),
    ('Terminal',7,11.28,'stone','teal','Lime'),
    ('Ruin',7,13.36,'cement','rust','Embers'),
    ('Flats',7,20.04,'plaster','green','Hot'),
    ('Depot',7,10.44,'tin','rust','Embers'),
]
for index,(kind,radius,roof,base,trim,light) in enumerate(specs):
    rng=Random(409+index)
    for detail in [False,True]:
        for side in range(4):
            depth,half = (7,radius) if side%2 else (radius,7)
            shop(detail)
            upper(detail)
        skyline(detail)
        finish(kind+('.Detail' if detail else '.Shell'))

dest=ROOT/'public'/'models'/'district.glb'
bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',export_yup=True,
    export_normals=False,export_texcoords=False,export_animations=False)
print('District:',dest.stat().st_size,'bytes')
if '--studio' in sys.argv:
    for i,(name,*_) in enumerate(specs):
        for layer in ('.Shell','.Detail'):
            bpy.data.objects[name+layer].location=((i%3-1)*24,(i//3-1)*24,0)
    bpy.ops.wm.save_as_mainfile(filepath=str(WORK/'District.blend'),compress=True)
