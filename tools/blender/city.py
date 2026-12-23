"""Assemble the complete playable area in Blender from the game's local mesh buffers."""
import sys
from pathlib import Path
import json
from array import array
import bpy
from mathutils import Vector

work=Path(__file__).resolve().parents[2]/'work'
draft='--draft' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene

def shader(name,emission):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    colors=nodes.new('ShaderNodeVertexColor')
    colors.layer_name='Facade'
    bsdf=nodes.get('Principled BSDF')
    mat.node_tree.links.new(colors.outputs['Color'],bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value=.55
    if emission:
        mat.cycles.emission_sampling="NONE"
        mat.node_tree.links.new(colors.outputs['Color'],bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value=4.8
    return mat

normal,glow=shader('Night',False),shader('Neon',True)
group=None
layers=('Street','Details','Architecture','Trim')
with open(work/'citydata.bin','rb') as data:
    for job in json.loads((work/'citydata.json').read_text()):
        if not group or group.name!=job['name']:
            group=bpy.data.collections.new(job['name'])
            scene.collection.children.link(group)
        count=job['count']
        values=array('f')
        values.fromfile(data,count)
        n=job['size']
        points,faces,colors,lit=[],[],[],[]
        for i in range(0,count,6*n):
            indices=[]
            for v in range(i,i+6*n,6):
                x,h,y=values[v:v+3]
                if indices and points[-1]==(x,y,h):
                    continue
                indices.append(len(points))
                points.append((x,y,h))
            if len(indices)<3:
                continue
            faces.append(indices[::-1])
            rgb=values[i+3:i+6]
            bright=max(rgb)>=224
            color=[(min(255,c)/255)**2.2 for c in rgb]+[1.]
            colors.extend(color*len(indices))
            lit.append(int(bright))
        name=group.name+' '+layers[len(group.objects)]
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(points,[],faces)
        mesh.materials.append(normal)
        mesh.materials.append(glow)
        attr=mesh.color_attributes.new(name='Facade',type='BYTE_COLOR',domain='CORNER')
        attr.data.foreach_set('color',colors)
        mesh.polygons.foreach_set('material_index',lit)
        mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        obj.location=(job['x'],job['z'],0)
        group.objects.link(obj)

def base(z,size,height,color):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,z))
    obj=bpy.context.object
    obj.scale=(size,size,height)
    mat=bpy.data.materials.new('Base')
    mat.diffuse_color=(*color,1)
    obj.data.materials.append(mat)

base(-1.54,168,3,(.045,.076,.11))
base(-3.34,166,.72,(.055,.18,.23))
base(-3.88,1600,.35,(.007,.014,.03))

def aim(obj,where):
    obj.rotation_euler=(Vector(where)-obj.location).to_track_quat('-Z','Y').to_euler()

scene.world=bpy.data.worlds.new('Twilight')
scene.world.color=(.115,.18,.33)
scene.render.engine='CYCLES'
scene.cycles.samples=5 if draft else 48
scene.cycles.use_denoising=False
scene.cycles.max_bounces=3
scene.cycles.sample_clamp_indirect=3
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
for loc,color,power,size in [((-79,-108,157),(1,.8,.64),423000,85),
                             ((109,46,133),(.29,.62,1),568000,69),
                             ((-57,126,82),(.38,.52,1),251000,74)]:
    bpy.ops.object.light_add(type='AREA',location=loc)
    lamp=bpy.context.object
    lamp.data.energy,lamp.data.color,lamp.data.size=power,color,size
    aim(lamp,(0,0,0))
bpy.ops.object.camera_add(location=(135,-222,234))
camera=scene.camera=bpy.context.object
camera.data.type='ORTHO'
camera.data.ortho_scale=247
camera.data.clip_end=1200
aim(camera,(0,0,7))
scene.render.resolution_x,scene.render.resolution_y=2048,1620
scene.render.resolution_percentage=36 if draft else 100
scene.render.filepath='//Voxel-City.png'
if not draft:
    bpy.ops.object.select_all(action='DESELECT')
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.region_3d.view_perspective='CAMERA'
            view.shading.color_type='VERTEX'
            view.clip_end=1200
    bpy.ops.wm.save_as_mainfile(filepath=str(work/'Voxel-City.blend'),compress=True)
scene.render.filepath=str(work/('city-draft.png' if draft else 'Voxel-City.png'))
bpy.ops.render.render(write_still=True)
