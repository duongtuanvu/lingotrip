"""CPU Blender authored transform/IK-like endpoint sampling, original art only."""
from pathlib import Path
import math, json, hashlib
D=Path(__file__).resolve().parent
P=D/'render-sofa-sit.py'
src=P.read_text().split('for i,key in enumerate(poses):')[0]
g={'__file__':str(P)}
exec(compile(src,str(P),'exec'),g)
e,bpy,S,Matrix,Vector=(g[k] for k in ['e','bpy','S','Matrix','Vector'])
e['OUT']=D
S.cycles.samples=36
# Correct turn poses to preserve one contacting foot at every edge and move
# left once, then right. Feet below are explicit WORLD model coordinates;
# all soles have centre z=.047 when planted.
turn=[(-.116,-.186,0),(.116,-.186,0)]
raw=[
    (180,-.34,turn[0],turn[1],100),
    (145,-.34,turn[0],(-.155,-.31,.066),105),
    (103,-.34,turn[0],(-.16,-.50,0),100),
    (62,-.34,(.128,-.30,.076),(-.16,-.50,0),105),
    (24,-.34,(.116,-.494,0),(-.16,-.50,0),100),
    (0,-.34,(.116,-.494,0),(-.135,-.493,.046),95),
    (0,-.34,(.116,-.494,0),(-.116,-.494,0),90),
    (0,-.269,(.116,-.494,0),(-.118,-.40,.075),90),
    (0,-.191,(.116,-.494,0),(-.116,-.267,.095),90),
    (0,-.127,(.116,-.494,0),(-.116,-.154,0),105),
    (0,-.085,(.117,-.399,.080),(-.116,-.154,0),85),
    (0,-.032,(.117,-.267,.088),(-.116,-.154,0),85),
    (0,0,(.116,-.154,0),(-.116,-.154,0),95),
]
def transform_point(pos,yaw,root):
 return Matrix.Rotation(math.radians(yaw),3,'Z')@Vector(pos)+Vector((0,root,0))
meta={'camera':{'azimuth':45,'elevation':30,'orthoScaleM':2.71},'cellPx':[272,304],'groundPx':[136,247.2053], 'worldAdvanceM':.34, 'frames':[]}
for i,(yaw,root,footR,footL,duration) in enumerate(raw):
    assert min(footL[2],footR[2])==0
    assert root<=0
    if i:
      prev=raw[i-1]
      assert footR==prev[2] and footR[2]==0 or footL==prev[3] and footL[2]==0,(i,prev)
    e['clear']();g['rig']();g['camera']()
    e['torso']('male')
    bpy.context.view_layer.update()
    body={o:o.matrix_world.copy() for o in S.objects if o.type in ('MESH','CURVE')}
    R=Matrix.Translation((0,root,0))@Matrix.Rotation(math.radians(yaw),4,'Z')
    for o,m in body.items():o.matrix_world=R@m
    pa=next(o.data.materials[0] for o in body if o.name.startswith('trousers waist'))
    ja=next(o.data.materials[0] for o in body if o.name.startswith('jacket body'))
    tr=next(o.data.materials[0] for o in body if o.name.startswith('pocket welt'))
    for side,foot in [(1,footR),(-1,footL)]:
      x,y,lift=foot
      hip=transform_point((side*.113,.025-.0,.797),yaw,root)
      # Bending relative to facing direction; pinned shoes retained in country coordinates.
      forward=Matrix.Rotation(math.radians(yaw),3,'Z')@Vector((0,-1,0))
      shin=Vector((x,y,lift+.151))-forward*.013
      knee=hip.lerp(shin,.49)+forward*.064
      knee.z+=.012
      if i in (0,6,12):
       knee=transform_point((side*.115,-.13,.480),yaw,root)
      if i in (0,6,12):
       shin=transform_point((side*.116,-.141,.151),yaw,root)
      assert (hip-knee).length<.47 and (knee-shin).length<.47,(i,side,(hip-knee).length,(knee-shin).length)
      e['limb']('turn thigh',hip,knee,.100,.100,pa)
      e['limb']('turn calf',knee,shin,.090,.088,pa)
      # Use centres at physical contact; forward does not change their height.
      for name, displacement, z, dims, mat in [
       ('turn planted sole',0,.047,(.19,.322,.094),e['off']),
       ('turn trainer upper',.003,.107,(.089,.153,.085),ja),
       ('turn toe mesh',.109,.093,(.074,.057,.044),tr)]:
       loc=(x+forward.x*displacement,y+forward.y*displacement,lift+z)
       if name.endswith('sole'):
        obj=e['box'](name,loc,dims,mat,.038)
       else:
        obj=e['add'](name,loc,dims,mat)
       obj.rotation_euler.z=math.radians(yaw)
    bpy.context.view_layer.update()
    assert all(abs(o.location.z-o.dimensions.z/2)<1e-6 for o in S.objects if o.name.startswith('turn planted sole') and o.location.z<.048)
    assert all(abs(o.matrix_world.to_scale().x - m.to_scale().x)<1e-5 for o,m in body.items())
    # Exactly repeat original sit standing art at final frame to guarantee no visible seam.
    if i == len(raw)-1:
      e['clear']();g['rig']();g['make_pose'](g['poses'][0]);g['camera']()
    e['render'](f'sofa-dock-{i:02}')
    meta['frames'].append(dict(index=i,yaw=yaw,rootModelY=root,soleR=footR,soleL=footL,durationMs=duration))
(D/'sofa-dock-reference.json').write_text(json.dumps(meta,indent=2)+'\n')
