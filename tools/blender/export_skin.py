"""Export a copy of the editable Hero.blend template without the studio or glTF weights."""
import json
import sys
from pathlib import Path
import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from rig import operator

args = sys.argv[sys.argv.index('--')+1:]
if len(args) != 1 or Path(args[0]).suffix.lower() != '.glb':
    raise ValueError('Expected one output path ending in .glb')
dest = Path(args[0]).resolve()
dest.parent.mkdir(exist_ok=True, parents=True)
rig = bpy.data.objects['Rush.Operator']
bones = operator()
spec = {}
for key,(parent,*_) in bones.items():
    bone = rig.data.bones[key]
    if (bone.parent.name if bone.parent else '') != parent:
        raise ValueError('Unexpected parent: '+key)
    x,y,z = bone.head_local
    spec[key] = [parent,round(x,6),round(z,6),round(y,6)]

required = set('Head Body Back Spine Pelvis Rifle Magazine Rescue'.split())
required.update(k+s for k in ('Arm','Elbow','Hand','Hip','Knee','Foot') for s in 'LR')
sources = [obj for obj in bpy.context.scene.objects if obj.type=='MESH' and obj.parent==rig]
keys = {obj.name.removeprefix('Hero.') for obj in sources}
if required-keys:
    raise ValueError('Missing operator meshes: '+str(required-keys))
if any(not obj.name.startswith('Hero.') or obj.name.count('.')!=1 for obj in sources):
    raise ValueError('Use unique Hero.Part names without numeric Blender suffixes')
if 'rig' in keys:
    raise ValueError('Reserved layer name')
# Make independent, unposed, model-space copies. Never save changes to the .blend.
bpy.ops.object.select_all(action='DESELECT')
copies = []
for obj in sources:
    node = obj.name
    key = obj.get('rushBone')
    if key not in bones:
        raise ValueError('Set rushBone on '+node)
    data = obj.data.copy()
    data.transform(rig.matrix_world.inverted() @ obj.matrix_world)
    obj.name = 'Source_'+node
    copy = bpy.data.objects.new(node,data)
    bpy.context.scene.collection.objects.link(copy)
    copy['rushBone'] = key
    copy.select_set(True)
    copies.append(copy)
copies[0]['rushRig'] = json.dumps(spec,separators=(',',':'))
bpy.context.view_layer.objects.active = copies[0]
bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',export_yup=True,
    use_selection=True,export_normals=False,export_texcoords=False,
    export_animations=False,export_extras=True)
print('Operator skin:',dest)
