"""Rigid skin template. Coordinates in the tables are Blender X, Y forward, Z up."""
import bpy
import json
from mathutils import Vector


def operator():
    bones = {
        'Root': ('', 0,0,0), 'Pelvis': ('Root',0,0,.83),
        'Spine': ('Pelvis',0,0,.96), 'Body': ('Spine',0,0,1.14),
        'Neck': ('Body',0,0,1.44), 'Head': ('Neck',0,0,1.51),
        'Back': ('Body',0,-.2,1.25), 'Weapon': ('Body',0,.34,1.24),
        'Barrel': ('Weapon',0,1.126,1.315), 'Magazine': ('Weapon',0,.513,1.264),
        'Grip': ('Weapon',-.1,.347,1.194), 'Front': ('Weapon',.1,.607,1.194),
        'Load': ('Magazine',.09,.538,1.098), 'Support': ('Weapon',.08,.395,1.19),
    }
    for s,k in [(-1,'L'),(1,'R')]:
        x = s*.159
        bones.update({
            'Hip'+k: ('Pelvis',x,0,.819), 'Knee'+k: ('Hip'+k,x,0,.434),
            'Foot'+k: ('Knee'+k,x,0,.183), 'Toe'+k: ('Foot'+k,x,.17,.09),
            'Clavicle'+k: ('Body',s*.18,0,1.356),
            'Arm'+k: ('Clavicle'+k,s*.39,0,1.31),
            'Elbow'+k: ('Arm'+k,s*.444,.14 if s<0 else .245,1.035),
            'Hand'+k: ('Elbow'+k,s*.10,.477+s*.13,1.194),
        })
    return bones


def ash():
    bones = {
        'Receiver': ('',0,-.1,0), 'Mag': ('Receiver',0,.126,-.05),
        'Bolt': ('Receiver',-.087,.026,.025),
        'Barrel': ('Receiver',0,.94,.012), 'Sleeve': ('Receiver',-.54,-.18,-.405),
        'Palm': ('Sleeve',-.19,.26,-.175), 'Thumb': ('Palm',-.164,.301,-.103),
        'ThumbTip': ('Thumb',-.11,.42,.007),
        'Trigger': ('Receiver',.126,-.212,-.178), 'Index': ('Trigger',.071,-.116,-.115),
    }
    for i in range(4):
        bones['Finger'+str(i)] = ('Palm',-.116,.315+i*.049,-.104)
    return bones


def frost():
    # Shared operator wrists and fingers; prop landmarks belong to this skin.
    bones = ash()
    bones['Mag'] = ('Receiver',0,.126,-.14)
    bones['Bolt'] = ('Receiver',-.082,.11,.048)
    bones['Barrel'] = ('Receiver',0,.938,.019)
    return bones


def export_rig(name, dest, bones, bind):
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == 'MESH']
    # Engine uses +Y up and +Z forward. Rigid meshes stay in model space.
    spec = {k:[parent,x,z,y] for k,(parent,x,y,z) in bones.items()}
    meshes[0]['rushRig'] = json.dumps(spec,separators=(',',':'))
    for obj in meshes:
        key = bind(obj.name)
        assert key in bones, obj.name
        obj['rushBone'] = key
    bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',export_yup=True,
        export_normals=False,export_texcoords=False,export_animations=False,export_extras=True)

    # The editable file has a real armature. Export above avoids duplicate per-vertex weights.
    data = bpy.data.armatures.new(name)
    rig = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    rig.show_in_front = True
    data.display_type = 'STICK'
    bpy.ops.object.mode_set(mode='EDIT')
    for k,(parent,x,y,z) in bones.items():
        bone = data.edit_bones.new(k)
        bone.head = (x,y,z)
        children = [p[1:] for p in bones.values() if p[0]==k]
        bone.tail = children[0] if children else Vector((x,y,z))+Vector((0,.065,0))
        if parent:
            bone.parent = data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    for obj in meshes:
        obj.parent = rig
        group = obj.vertex_groups.new(name=obj['rushBone'])
        group.add(list(range(len(obj.data.vertices))),1.0,'REPLACE')
        obj.modifiers.new('Rigid skin','ARMATURE').object = rig
    return rig
