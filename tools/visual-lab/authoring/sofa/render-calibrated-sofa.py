"""Render the original sofa independently at actor RGBA pixel/metre scale."""
from pathlib import Path
import hashlib,json
D=Path(__file__).resolve().parent
P=D/'render-sofa-sit.py'
src=P.read_text().split('for i,key in enumerate(poses):')[0]
g={'__file__':str(P)}
exec(compile(src,str(P),'exec'),g)
bpy,S,Vector,e=(g[key] for key in ['bpy','S','Vector','e'])
e['clear']();g['rig']();e['furniture']();g['camera']();bpy.context.view_layer.update()
def projected(v):
 p=g['world_to_camera_view'](S,S.camera,Vector(v))
 return [round(p.x*272,4),round((1-p.y)*304,4)]
meshes=[o for o in S.objects if o.type=='MESH']
bounds=[o.matrix_world@Vector(v) for o in meshes for v in o.bound_box]
box=[[round(min(v[i] for v in bounds),5),round(max(v[i] for v in bounds),5)] for i in range(3)]
assert projected((0,0,0))==[136.0,247.2053]
feet=[{'groundPx':projected((o.location.x,o.location.y,0)), 'modelM':[round(o.location.x,3),round(o.location.y,3)]} for o in sorted(meshes,key=lambda x:x.name) if o.name.startswith('wooden foot')]
assert len(feet)==4
e['render']('apartment-sofa-calibrated')
(D/'apartment-sofa-calibration.json').write_text(json.dumps({'atlasMate':'actor-sofa-sit-stand.webp','camera':{'azimuth':45,'elevation':30,'orthoScaleM':2.71},'rasterPx':[272,304],'floorPivotPx':projected((0,0,0)),'phaseActorOriginFromSofaModelM':[0,-.34,0],'sofaMeshBoundsM':box,'footContacts':feet,'seatTopZ':.478},indent=2)+'\n')
