"""Export the apartment props and a lighter rig for crowds from the Blender master.
blender -b -t 4 -P scripts/avatar/scenery.py -- public/studio.glb
"""
import bpy
import gzip
from pathlib import Path
import sys
import tempfile

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(Path(sys.argv[-1]).resolve()))
for obj in bpy.context.scene.objects:
    if obj.type != 'MESH':
        continue
    # Keep silhouette edges, reduce hidden tessellation on cloth and hair.
    bpy.context.view_layer.objects.active = obj
    decimate = obj.modifiers.new("Crowd", "DECIMATE")
    decimate.ratio = .48 if obj.name in {'Sofa','Tea','Mug'} else .175
    bpy.ops.object.modifier_apply(modifier=decimate.name)
    obj.data.color_attributes.active_color_index = 0

with tempfile.TemporaryDirectory() as tmp:
    glb = Path(tmp)/'scenery.glb'
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',
        export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True)
    Path('apps/web/public/art/career/scenery.bin').write_bytes(gzip.compress(glb.read_bytes(),mtime=0))
