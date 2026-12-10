"""Original Modern Soft Chibi resident checks an offline prop phone."""
from pathlib import Path
import hashlib,json,math
D=Path(__file__).resolve().parent
P=D.parent/'sofa'/'render-sofa-sit.py'
g={'__file__':str(P)}
exec(compile(P.read_text().split('for i,key in enumerate(poses):')[0],str(P),'exec'),g)
e,bpy,S,Vector,Matrix=(g[k] for k in ['e','bpy','S','Vector','Matrix'])
e['OUT']=D
S.cycles.samples=36
w,h=272,304
S.render.resolution_x=w;S.render.resolution_y=h
src=g['body'];a=src.index("        limb('sleeve arm'");b=src.index('    z=bounce',a)
exec(compile(src[:a]+src[b:],str(P),'exec'),e)
# Separate phone transform, model coordinates, and shoulder/head follow.
# An already-formed grip starts low beside the pocket: no simulated fabric intersection.
frames=[
 ('low-grip',(.308,-.068,.815),-24,12,0,180),
 ('raise',(.279,-.352,1.093),-13,14,3,180),
 ('read',(.215,-.540,1.384),-25,21,17,450),
 ('thumb-check',(.215,-.540,1.384),-25,21,21,210),
 ('withdraw',(.267,-.289,1.105),-13,14,6,180),
 ('lower',(.308,-.068,.815),-24,12,0,180),
]
def phone_matrix(when):
 _,centre,pitch,yaw,_,_=when
 return Matrix.Translation(centre)@Matrix.Rotation(math.radians(yaw),4,'Z')@Matrix.Rotation(math.radians(pitch),4,'X')
def mapped(m,p): return m@Vector(p)
def pixel(p):
 a=g['world_to_camera_view'](S,S.camera,Vector(p))
 return [round(a.x*w,4),round((1-a.y)*h,4)]
def actor(when,thumb_check=False):
 _,_,_,_,tilt,_=when
 e['torso']('male')
 bpy.context.view_layer.update()
 base={o:o.matrix_world.copy() for o in S.objects if o.type in ('MESH','CURVE')}
 pivot=Vector((0,-.01,1.39))
 nod=Matrix.Translation(pivot)@Matrix.Rotation(math.radians(tilt),4,'X')@Matrix.Translation(-pivot)
 for o,m in base.items():
  if o.name.startswith(('neck','cranium','jaw','sculpted','ear','inner ear','temple','eye ','iris','pupil','warm eye','upper lash','brow','nose','quiet smile')):
    o.matrix_world=nod@m
 def material(prefix):return next(o.data.materials[0] for o in base if o.name.startswith(prefix))
 cloth=material('jacket body');dark=material('trousers waist');skin=material('jaw');trim=material('pocket welt')
 report=[]
 for side in (-1,1):
  x=side*.116
  foot=Vector((x,-.154,.047))
  e['box']('shoe contact sole',foot,(.19,.322,.094),e['off'],.038)
  e['add']('shoe upper',(x,-.157,.107),(.089,.153,.085),cloth)
  e['add']('shoe toe',(x,-.263,.093),(.074,.057,.044),trim)
  e['limb']('free trouser upper',(side*.113,.025,.797),(side*.115,-.13,.48),.10,.10,dark)
  e['limb']('free trouser calf',(side*.115,-.13,.48),(side*.116,-.141,.151),.09,.088,dark)
  S0=Vector((side*.225,.02,1.28))
  if side==1:
   m=phone_matrix(when)
   hand=mapped(m,(.059,-.019,-.055))
   elbow=S0.lerp(hand,.53)+Vector((.102,.045,-.068))
   fingers=mapped(m,(.041,-.022,-.035))
   thumb=mapped(m,(.025 if thumb_check else .051,.019,-.009 if thumb_check else -.042))
  else:
   hand=Vector((-.325,-.049,.826))
   elbow=Vector((-.305,.025,1.045))
   fingers=hand+Vector((.016,-.021,-.022))
   thumb=hand+Vector((.035,-.034,.003))
  wrist=hand+(elbow-hand).normalized()*.055
  e['limb']('phone upper sleeve',S0,elbow,.093,.102,cloth)
  e['limb']('phone forearm',elbow,wrist,.079,.082,cloth)
  e['add']('phone cuff',wrist,(.074,.078,.046),trim)
  e['add']('phone palm',hand,(.041,.046,.067),skin)
  e['add']('phone fingers',fingers,(.029,.023,.050),skin)
  e['add']('phone thumb',thumb,(.023,.027,.022),skin)
  report.append({'footM':[round(f,4) for f in foot], 'palmM':[round(f,4) for f in hand], 'thumbM':[round(f,4) for f in thumb], 'upperLengthM':round((S0-elbow).length,4),'forearmLengthM':round((elbow-wrist).length,4)})
  assert abs(foot.z-.094/2)<1e-7
 return report
def phone(when):
 m=phone_matrix(when)
 black=e['mat']('Soft graphite phone frame','728BA1',.43)
 glass=e['mat']('Dim offline display','254B58',.24)
 lite=e['mat']('Pale neutral status rectangles','9ECDD0',.56)
 lens=e['mat']('Dark lens dot','26313A',.35)
 # Flat abstract geometric hints only, no calls/contacts/messages or account data.
 def box(name,p,dims,mat,bevel):
  o=e['box'](name,p,dims,mat,bevel)
  bpy.context.view_layer.update()
  o.matrix_world=m@o.matrix_world
 def dot(name,p,dims,mat):
  o=e['add'](name,p,dims,mat)
  bpy.context.view_layer.update()
  o.matrix_world=m@o.matrix_world
 box('rounded phone body',(0,0,0),(.145,.034,.248),black,.014)
 box('blank stylized screen',(0,.019,.002),(.123,.004,.213),glass,.008)
 box('offline neutral header',(0,.022,.067),(.09,.002,.013),lite,.002)
 box('offline neutral card',(0,.022,.021),(.088,.002,.043),lite,.004)
 for n,(x,z) in enumerate([(-.039,.081),(-.008,.102)]):
  dot('small back camera '+str(n),(x,-.02,z),(.014,.008,.014),lens)
meta={'claim':'Original authored art study only; not integrated or available in gameplay','projection':{'azimuth':45,'elevation':30,'orthoScaleM':2.71},'cellPx':[w,h],'actorGroundPx':[136,247.2053],'phoneSizeM':[.145,.034,.248],'frames':[]}
for i,frame in enumerate(frames):
 e['clear']();g['rig']();g['camera']()
 report=actor(frame,i==3)
 bpy.context.view_layer.update()
 assert pixel((0,0,0))==[136,247.2053]
 e['render'](f'phone-actor-{i:02}')
 # Foreground grip overlay - independent pass to restore occluded fingertips.
 for o in S.objects:
  if o.type in ('MESH','CURVE'):
   o.hide_render=not (o.name.startswith(('phone palm','phone fingers','phone thumb')) and o.location.x>0)
 e['render'](f'phone-grip-{i:02}')
 e['clear']();g['rig']();g['camera']();phone(frame)
 bpy.context.view_layer.update()
 e['render'](f'phone-prop-{i:02}')
 normal=phone_matrix(frame).to_3x3()@Vector((0,1,0))
 meta['frames'].append(dict(index=i,stage=frame[0],durationMs=frame[-1],phoneCentreM=frame[1],phoneCentrePx=pixel(frame[1]),screenNormalM=[round(x,5) for x in normal],contacts=report))
 if i in (0,2,3,4):
  e['clear']();g['rig']();g['camera']()
  actor(frame,i==3);phone(frame)
  mat=e['mat']('Neutral resident floor','B6C4BC',.78)
  e['box']('Sample contact surface',(0,0,-.03),(2.35,2.25,.06),mat,.013)
  e['render'](f'phone-proof-{i:02}')
(D/'phone-action-reference.json').write_text(json.dumps(meta,indent=2)+'\n')
