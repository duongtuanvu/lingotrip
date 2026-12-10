"""Original standalone view of the rotated laptop from the desk-action proof."""
from pathlib import Path
from math import pi
import json
D=Path(__file__).resolve().parent
p=D.parent/'workplace-kit'/'render-workplace-kit.py'
env={'__file__':str(p)}
exec(compile(p.read_text().split('meta={}')[0],str(p),'exec'),env)
bpy=env['bpy']; S=env['S'];env['OUT']=D
from mathutils import Matrix,Vector
from bpy_extras.object_utils import world_to_camera_view
env['clear']()
env['laptop']()
bpy.context.view_layer.update()
models={o:o.matrix_world.copy() for o in S.objects}
turn=Matrix.Rotation(pi,4,'Z')
for o,m in models.items():o.matrix_world=turn@m
bpy.context.view_layer.update()
for o,m in models.items():
    assert (o.matrix_world.to_scale()-m.to_scale()).length<.00001
env['lighting']()
env['labcamera'](.149,.73)
bpy.context.view_layer.update()
W,H=S.render.resolution_x,S.render.resolution_y
def project(p):
    z=world_to_camera_view(S,S.camera,Vector(p))
    return [round(W*z.x,4),round(H*(1-z.y),4)]
# Laptop meshes remain planted on z=0 in its own cell. Lift the whole
# projected object to tabletop z=1.118 and rotate no further in Lab.
metadata={'spritePx':[W,H],'groundAttachmentPx':project((0,0,0)),
    'camera':{'type':'orthographic','azimuth':45,'elevation':30,'orthoScale':.73,'centreZ':.149},
    'laptopYawDegrees':180,'postTransformScreenNormal':[0,1,0],
    'deskActionReference':{'standSurfaceZ':1.118,'laptopCentreY':-.601,'actorFaces':'model -Y',
        'keyboardLeftKeyTopLocal':[-.132,.015,.047],'keyboardRightKeyTopLocal':[.138,.015,.047],
        'keyboardLeftKeyTopPx':project((-.132,.039,.047)),'keyboardRightKeyTopPx':project((.138,.039,.047))}}
# Raw key grid y=.065-r*.026, so the action uses row r=1 (local y=.039).
metadata['deskActionReference']['keyboardLeftKeyTopLocal']=[-.132,.039,.047]
metadata['deskActionReference']['keyboardRightKeyTopLocal']=[.138,.039,.047]
assert W==304 and H==352
env['render']('laptop-operator-facing')
(D/'operator-facing-reference.json').write_text(json.dumps(metadata,indent=2)+'\n')
