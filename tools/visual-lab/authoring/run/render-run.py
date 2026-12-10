"""Original one-heading D04 sampled run gait rendered in Blender (not sped-up walk)."""
from pathlib import Path
import math,json
D=Path(__file__).resolve().parent
P=D.parent/'sofa'/'render-sofa-sit.py'
g={'__file__':str(P)}
exec(compile(P.read_text().split('for i,key in enumerate(poses):')[0],str(P),'exec'),g)
e,bpy,S,Vector,Matrix=(g[k] for k in ['e','bpy','S','Vector','Matrix'])
e['OUT']=D
S.cycles.samples=36
S.render.resolution_x=272; S.render.resolution_y=304
src=g['body'];a=src.index("        limb('sleeve arm'");b=src.index('    z=bounce',a)
exec(compile(src[:a]+src[b:],str(P),'exec'),e)
# Half-cycle: model-relative shoe centre Y, bounding sole-floor gap, rocker angle.
# The contacting heel coordinates have an intentional common support bound.
phases=[
 ('land', 0.00,.841,11,(-.25,0,-8),(.33,.10,25),58),
 ('load', .13,.795,15,(-.12,0,0),(.185,.24,40),60),
 ('drive', .28,.868,13,(.03,0,0),(-.055,.23,-7),56),
 ('toe-off',.45,.921,12,(.20,0,28),(-.238,.15,-19),55),
 ('flight',.57,.953,10,(.273,.103,33),(-.295,.093,-12),57),
]
def render_actor(info,lead_side):
 name,travel,hz,lean,lead,trail,duration=info
 e['torso']('male')
 bpy.context.view_layer.update()
 body={o:o.matrix_world.copy() for o in S.objects if o.type in ('MESH','CURVE')}
 H=Matrix.Translation((0,.005,hz))@Matrix.Rotation(math.radians(lean),4,'X')@Matrix.Translation((0,-.025,-.81))
 for o,M in body.items():o.matrix_world=H@M
 def material(prefix):return next(o.data.materials[0] for o in body if o.name.startswith(prefix))
 cloth=material('jacket body'); dark=material('trousers waist'); skin=material('jaw'); trim=material('pocket welt')
 contacts=[]
 for side in (-1,1):
  is_lead=side==lead_side
  yy,lift,pitch=lead if is_lead else trail
  rad=math.radians(pitch)
  RR=Matrix.Rotation(rad,3,'X')
  lift0=abs(math.sin(rad))*.161+abs(math.cos(rad))*.047
  sole=Vector((side*.119,yy,lift+lift0))
  assert abs(sole.z-lift0-lift)<1e-7
  def apply(p): return sole+RR@Vector(p)
  shoe=e['box']('running curved rubber sole',sole,(.19,.322,.094),e['off'],.038)
  shoe.rotation_euler.x=rad
  upper=e['add']('runner woven upper',apply((0,-.003,.060)),(.089,.153,.085),cloth);upper.rotation_euler.x=rad
  toe=e['add']('runner toe overlay',apply((0,-.109,.046)),(.074,.057,.044),trim);toe.rotation_euler.x=rad
  hip=H@Vector((side*.113,.025,.797))
  ankle=apply((0,.013,.104))
  knee=hip.lerp(ankle,.53)+Vector((side*.005,-(.108+(.095 if lift>.16 else 0)),.021))
  e['limb']('runner raised thigh',hip,knee,.099,.10,dark)
  e['limb']('runner bent calf',knee,ankle,.087,.089,dark)
  shoulder=H@Vector((side*.225,.020,1.28))
  pump=(.22 if is_lead else -.25)*(1 if name in ('land','load') else .63 if name=='drive' else .22)
  elbow=shoulder+Vector((side*.064,pump+.029,-.239))
  hand=elbow+Vector((side*.016,-.208,.089 if pump<0 else .04))
  e['limb']('runner upper sleeve',shoulder,elbow,.095,.101,cloth)
  e['limb']('runner forearm',elbow,hand,.081,.083,cloth)
  e['add']('runner hand',hand,(.056,.065,.062),skin)
  e['add']('runner thumb',(hand.x-side*.032,hand.y-.02,hand.z+.018),(.025,.031,.031),skin)
  # This floor point is the conservative bounding rectangle's rocker pivot.
  # Rounded actual mesh may clear that bound; measure evaluated sole triangles.
  bpy.context.view_layer.update()
  evaluated=shoe.evaluated_get(bpy.context.evaluated_depsgraph_get())
  coords=[evaluated.matrix_world@v.co for v in evaluated.data.vertices]
  minimum=min(p.z for p in coords)
  if lift==0 and minimum>0:
   # Translate sole and its linked upper/toe to the actual bevel contact.
   for o in (shoe,upper,toe):o.location.z-=minimum
   bpy.context.view_layer.update()
   evaluated=shoe.evaluated_get(bpy.context.evaluated_depsgraph_get())
   coords=[evaluated.matrix_world@v.co for v in evaluated.data.vertices]
   minimum=min(p.z for p in coords)
  assert minimum>=-1e-6
  assert (abs(minimum)<1e-6) == (lift==0)
  soft=[p for p in coords if abs(p.z-minimum)<.00001]
  contacts.append(dict(side=side,zeroLift=lift==0,minMeshZM=round(minimum,6),shoeCentreRelativeYM=yy,modelPitchDeg=pitch,contactRelativeYM=round(sum(p.y for p in soft)/len(soft),5)))
 return contacts
meta={'projection':{'azimuth':45,'elevation':30,'orthoScaleM':2.71},'view':'SW, model forward −Y projected toward +v', 'cellPx':[272,304],'floorPinPx':[136,247.2053],'stepAdvanceM':.64,'cycleAdvanceM':1.28,'frames':[]}
for half,side in enumerate((-1,1)):
 for i,phase in enumerate(phases):
  frame=half*len(phases)+i
  e['clear']();g['rig']();g['camera']()
  probes=render_actor(phase,side)
  bpy.context.view_layer.update()
  p=g['world_to_camera_view'](S,S.camera,Vector((0,0,0)))
  assert [round(p.x*272,4),round((1-p.y)*304,4)]==[136,247.2053]
  count=sum(v['zeroLift'] for v in probes)
  assert count==(0 if phase[0]=='flight' else 1)
  e['render'](f'run-sw-{frame:02}')
  global_travel=half*.64+phase[1]
  meta['frames'].append(dict(index=frame,stage=phase[0],leadSide=side,rootTravelM=global_travel,durationMs=phase[-1],contactCount=count,contacts=probes))
(D/'run-sw-reference.json').write_text(json.dumps(meta,indent=2)+'\n')
