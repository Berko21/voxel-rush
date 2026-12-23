"""Shared head topology and portrait camera for Blender boss assets."""
from math import cos, sin, pi, exp
import bpy
from mathutils import Matrix, Vector
from parts import WORK, scene, palette, material, loft, verts, faces, colors


def face_surface(levels, relief, skin):
    """Build cross sections and give decals the same depth as the sculpt."""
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
        return (front+back)/2+(front-back)/2*(1-a**2.44)**(1/2.44)+(1-a**4)*relief(g)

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
    return section, face, ribbon


def studio_shots(title, draft, portrait, full, rear=None):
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
        if not draft and name==title:
            bpy.ops.object.select_all(action='DESELECT')
            for area in bpy.context.screen.areas:
                if area.type=='VIEW_3D':
                    area.spaces.active.region_3d.view_perspective='CAMERA'
                    area.spaces.active.shading.color_type='MATERIAL'
            scene.render.filepath='//'+title+'.png'
            bpy.ops.wm.save_as_mainfile(filepath=str(WORK/(title+'.blend')),compress=True)
        scene.render.filepath=str(WORK/(name+('-draft' if draft else '')+'.png'))
        bpy.ops.render.render(write_still=True)
    shot(title+'-Face', *portrait)
    shot(title, *full)
    if rear:
        # Keep the camera and studio lighting fixed for the reverse view.
        turn=Vector((0,0,1))
        for obj in list(scene.objects):
            if obj.name.startswith(title.lower()+'.'):
                obj.matrix_world=Matrix.Rotation(pi,4,turn) @ obj.matrix_world
        shot(title+'-Back', *rear)
