"""Original distinct logistics attendant acknowledgement, no audio/lip sync."""
import hashlib, json, math, sys
from pathlib import Path
from mathutils import Matrix,Vector
D=Path(__file__).resolve().parent
A=D.parent/'attendant'/'render-attendant.py'
B=D.parent/'render-trial.py'
source=A.read_text().split('env["render"]("coordination-attendant")')[0]
init=source.index('env["clear"]()'); split=source.index('bpy.context.view_layer.update()\nroot')
g={'__file__':str(A)}
sys.argv=['blender','--','--base',str(B),'--out',str(D)]
exec(compile(source[:init],str(A),'exec'),g)
def reset():
    x=source[init:split];exec(compile(x,str(A),'exec'),g)
e=g['env'];bpy=g['bpy'];S=g['scene']
from bpy_extras.object_utils import world_to_camera_view

head_components=(
 'neck','cranium','jaw','sculpted hair','ear','inner ear','temple hair',
 'eye white','iris','pupil','warm eye','upper lash','brow','nose','quiet smile',
 'Distinct hair','Rounded bun','Amber tie','Long asymmetrical','Soft side-part','small ear'
)
phases=[
 # phase, neck pitch, modest yaw, ellipse opening radius, moving right wrist, time
 ('neutral',0,0,0,False,170),
 ('first beat',3,1,.016,False,155),
 ('brief acknowledgement',7,2,.009,False,130),
 ('second beat with hand',4,-2,.020,True,165),
 ('settle',1,-1,.005,False,170),
]
def face(tilt,yaw,gap,hand):
 if tilt==0 and yaw==0 and gap==0:return
 bpy.context.view_layer.update()
 mesh={o:o.matrix_world.copy() for o in S.objects if o.type in ('MESH','CURVE')}
 smile=next(o for o in mesh if o.name.startswith('quiet smile'))
 lip=smile.data.materials[0]
 bpy.data.objects.remove(smile,do_unlink=True)
 # Tiny stylised open lip: deliberate nonverbal shape, not a phoneme.
 dark=e['mat']('Soft inner lip shadow','513036',.69)
 flesh=e['mat']('Warm lower lip highlight','BC7566',.54)
 if gap:
  e['add']('spoken lip inset',(0,-.260,1.530),(.035,.010,gap),dark)
  e['line']('spoken lip lower',[(-.026,-.257,1.531-gap*.72),(0,-.270,1.526-gap*.82),(.027,-.257,1.531-gap*.72)],.0036,flesh)
 else:
  e['line']('spoken lip lower',[(-.035,-.237,1.535),(.002,-.249,1.526),(.035,-.237,1.537)],.006,lip)
 bpy.context.view_layer.update()
 P=Vector((0,-.008,1.39))
 H=Matrix.Translation(P)@Matrix.Rotation(math.radians(yaw),4,'Z')@Matrix.Rotation(math.radians(tilt),4,'X')@Matrix.Translation(-P)
 targets=[(o,o.matrix_world.copy()) for o in S.objects if o.name.startswith(head_components+('spoken lip',))]
 for o,m in targets:o.matrix_world=H@m
 if hand:
  bpy.context.view_layer.update()
  base=list(S.objects)
  forearm=next(o for o in base if o.name.startswith('sleeve forearm') and o.location.x>0)
  cuff=next(o for o in base if o.name.startswith('cuff') and o.location.x>0)
  palm=next(o for o in base if o.name.startswith('hand') and o.location.x>0)
  cloth,trim,skin=[piece.data.materials[0] for piece in (forearm,cuff,palm)]
  for o in base:
   if o.location.x>0 and o.name.startswith(('sleeve forearm','cuff','hand','thumb')):bpy.data.objects.remove(o,do_unlink=True)
  wrist=(.32,-.141,.927)
  e['limb']('acknowledgement forearm',(.306,.023,1.045),wrist,.079,.082,cloth)
  e['add']('acknowledgement cuff',wrist,(.074,.078,.047),trim)
  e['add']('acknowledgement hand',(.328,-.183,.916),(.059,.062,.073),skin,(-.12,0,.2))
  e['add']('acknowledgement thumb',(.295,-.197,.945),(.027,.035,.037),skin)

meta={'basis':'project-original coordination-attendant Blender source','baseSourceSha256':hashlib.sha256(A.read_bytes()).hexdigest(),'projection':{'azimuth':45,'elevation':30,'orthoScaleM':2.71},'cellPx':[272,304],'groundPx':[136,247.2053],'frames':[]}
for i,(name,tilt,yaw,gap,hand,dur) in enumerate(phases):
 reset();face(tilt,yaw,gap,hand)
 bpy.context.view_layer.update()
 coords=world_to_camera_view(S,S.camera,Vector((0,0,0)))
 assert [round(coords.x*272,4),round((1-coords.y)*304,4)]==[136,247.2053]
 soles=[o for o in S.objects if o.name.startswith('soft sole')]
 mm=[min((o.matrix_world@Vector(c)).z for c in o.bound_box) for o in soles]
 assert len(mm)==2 and all(abs(v)<1e-5 for v in mm)
 e['render'](f'attendant-talk-{i:02}')
 meta['frames'].append({'index':i,'name':name,'headPitchDeg':tilt,'headYawDeg':yaw,'stylizedMouthRadiusM':gap,'palmGesture':hand,'durationMs':dur,'floorSoleM':mm})
(D/'attendant-talk-reference.json').write_text(json.dumps(meta,indent=2)+'\n')
