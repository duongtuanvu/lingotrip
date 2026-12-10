"""Genuine hinge-axis pose exports from original apartment door art."""
from pathlib import Path
import json,hashlib
D=Path(__file__).resolve().parent
orig=D.parent/'apartment-kit'/'render-apartment-kit.py'
env={'__file__':str(orig)}
exec(compile(orig.read_text().split('metadata={}')[0],str(orig),'exec'),env)
bpy=env['bpy'];S=env['S'];env['OUT']=D
import math
from mathutils import Matrix,Vector
from bpy_extras.object_utils import world_to_camera_view
S.cycles.samples=42
S.render.threads=2
W,H=304,352
S.render.resolution_x=W;S.render.resolution_y=H
ANGLES=[0,12,29,48,66,81]
DURATIONS=[90,95,110,125,145,170]
hinge=Vector((-.487,-.090,0))
def camera():
    c=bpy.data.objects.new('Lab fixed door camera',bpy.data.cameras.new('Orthographic'))
    S.collection.objects.link(c); target=Vector((0,0,1.10))
    a=math.radians(45);e=math.radians(30)
    c.location=target+7*Vector((math.cos(e)*math.sin(a),-math.cos(e)*math.cos(a),math.sin(e)))
    c.rotation_euler=(target-c.location).to_track_quat('-Z','Y').to_euler()
    c.data.type='ORTHO';c.data.ortho_scale=3.08
    S.camera=c
def project(p):
    v=world_to_camera_view(S,S.camera,Vector(p))
    return [round(W*v.x,4),round((1-v.y)*H,4)]
def enc(m):
    return tuple(round(x,6) for row in m for x in row)
meta={'camera':{'azimuth':45,'elevation':30,'orthoScale':3.08,'centreZ':1.10},'oldStaticCamera':{'azimuth':28,'elevation':39},
      'opening':'positive swing into model +Y, old door public face -Y',
      'hingeAxisModelXY':[round(hinge.x,3),round(hinge.y,3)],'modelFrameFloorFootprintM':[1.17,.24],
      'framePx':[W,H],'sourceSha256':hashlib.sha256(orig.read_bytes()).hexdigest(),'poses':[]}
frame0=None; handle_radii=[]
for k,degrees in enumerate(ANGLES):
    env['clear']();env['pose_lights']();env['door']();camera()
    # Exact closed geometry, same frame unchanged as the apartment kit. The
    # two visible hinge-leaf plates are attached to the rotating slab.
    bpy.context.view_layer.update()
    stationary=('Actual stone door cap','Door casing','Threshold')
    poses={o:o.matrix_world.copy() for o in S.objects if o.type in ('MESH','CURVE') and not o.name.startswith(stationary)}
    assert len(poses)==8,(len(poses),[o.name for o in poses])
    fixed=tuple(sorted(enc(o.matrix_world) for o in S.objects if o.name.startswith(stationary)))
    if frame0 is None:frame0=fixed
    assert fixed==frame0 and len(fixed)==4
    hinge_at_z=Vector((hinge.x,hinge.y,.94))
    rot=Matrix.Translation(hinge)@Matrix.Rotation(math.radians(degrees),4,'Z')@Matrix.Translation(-hinge)
    assert (rot@hinge_at_z-hinge_at_z).length<.00001
    for o,start in poses.items():o.matrix_world=rot@start
    bpy.context.view_layer.update()
    for o,start in poses.items():
        assert (o.matrix_world.to_scale()-start.to_scale()).length<.00001
    assert tuple(sorted(enc(o.matrix_world) for o in S.objects if o.name.startswith(stationary)))==frame0
    handle=rot@Vector((.244,-.172,1.035))
    slab=next(o for o in poses if o.name.startswith('Walnut hinged slab'))
    assert abs(slab.location.z-1.097)<.00001 # Same threshold clearance at every pose.
    handle_radii.append(math.hypot(handle.x-hinge.x,handle.y-hinge.y))
    anchor=project((0,0,0))
    if 'groundPivotPx' not in meta:meta['groundPivotPx']=anchor
    assert anchor==meta['groundPivotPx']
    meta['poses'].append({'index':k,'degrees':degrees,'durationMs':DURATIONS[k],
        'handleModelM':[round(x,4) for x in handle],'handlePx':project(handle),'hingePx':project(hinge_at_z)})
    env['render'](f'wood-door-open-{k:02}')
assert max(handle_radii)-min(handle_radii)<.00001
assert len({tuple(r['handlePx']) for r in meta['poses']})==len(ANGLES)
meta['handleHingeRadiusM']=round(handle_radii[0],6)
(D/'door-motion-reference.json').write_text(json.dumps(meta,indent=2)+'\n')
