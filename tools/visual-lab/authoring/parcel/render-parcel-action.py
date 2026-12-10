"""Original neutral D04 logistics pickup: independently rendered actor/parcel layers."""
from pathlib import Path
import hashlib, json, math
D=Path(__file__).resolve().parent
P=D.parent/'sofa'/'render-sofa-sit.py'
g={'__file__':str(P)}
exec(compile(P.read_text().split('for i,key in enumerate(poses):')[0],str(P),'exec'),g)
e,bpy,S,Vector,Matrix=(g[k] for k in ['e','bpy','S','Vector','Matrix'])
e['OUT']=D
S.cycles.samples=36
# approach halt through lift to two short carry steps. Standing sole world X
# remains +/- 0.116m; Y and lift explicitly authored per frame.
f0=(-.154,0); f1=(-.344,0); f2=(-.534,0)
frames=[
 ('near',.81,.02,0,-.47,.145,0,f0,f0,150),
 ('bend',.665,.09,32,-.47,.145,.25,f0,f0,140),
 ('reach',.475,.10,58,-.47,.145,.76,f0,f0,135),
 ('grasp',.442,.10,66,-.47,.145,1,f0,f0,155),
 ('lift',.54,.085,53,-.46,.39,1,f0,f0,130),
 ('straighten',.68,.04,28,-.405,.63,1,f0,f0,125),
 ('hold',.81,.02,6,-.382,.94,1,f0,f0,180),
 ('left-carry',.815,-.035,7,-.447,.95,1,(-.239,.075),f0,108),
 ('left-land',.809,-.11,6,-.512,.94,1,f1,f0,135),
 ('right-carry',.819,-.19,7,-.612,.95,1,f1,(-.347,.082),110),
 ('right-land',.81,-.36,6,-.762,.94,1,f1,f2,170),
]
src=g['body']
a=src.index("        limb('sleeve arm'")
b=src.index('    z=bounce',a)
body=src[:a]+src[b:]
exec(compile(body,str(P),'exec'),e)
w,h=272,304
S.render.resolution_x=w; S.render.resolution_y=h
def pixel(co):
 p=g['world_to_camera_view'](S,S.camera,Vector(co))
 return [round(p.x*w,4),round((1-p.y)*h,4)]
def make_actor(frame):
 name,hz,hy,tilt,py,pz,grip,lfoot,rfoot,time=frame
 e['torso']('male')
 bpy.context.view_layer.update()
 torso={o:o.matrix_world.copy() for o in S.objects if o.type in ('MESH','CURVE')}
 M=Matrix.Translation((0,hy,hz))@Matrix.Rotation(math.radians(tilt),4,'X')@Matrix.Translation((0,-.025,-.81))
 for o,m in torso.items():o.matrix_world=M@m
 def material(prefix):return next(o.data.materials[0] for o in torso if o.name.startswith(prefix))
 pants=material('trousers waist'); jacket=material('jacket body'); trim=material('pocket welt'); skin=material('jaw')
 report=[]
 for side,(y,lift) in [(-1,lfoot),(1,rfoot)]:
  x=side*.116
  hip=Vector((side*.113,hy,hz-.013))
  shin=Vector((x,y+.013,.151+lift))
  knee=hip.lerp(shin,.49)+Vector((0,-.067 if hz>.6 else -.222,.034))
  e['limb']('formed thigh',hip,knee,.10,.10,pants)
  e['limb']('formed calf',knee,shin,.09,.088,pants)
  e['box']('grounded foot',(x,y,.047+lift),(.19,.322,.094),e['off'],.038)
  e['add']('trainer upper',(x,y-.003,.107+lift),(.089,.153,.085),jacket)
  e['add']('trainer toe',(x,y-.109,.093+lift),(.074,.057,.044),trim)
  shoulder=M@Vector((side*.225,.020,1.28))
  rest=M@Vector((side*.318,-.014,.82))
  aim=Vector((side*.231,py-.011,pz+.034))
  hand=rest.lerp(aim,grip)
  if grip:
   # elbow arcs slightly outside the box rather than bending through it
   elbow=shoulder.lerp(hand,.49)+Vector((side*.075,.027,.018))
  else: elbow=M@Vector((side*.306,.023,1.045))
  wrist=hand+(elbow-hand).normalized()*.052
  e['limb']('connected upper sleeve',shoulder,elbow,.092,.101,jacket)
  e['limb']('connected forearm',elbow,wrist,.077,.08,jacket)
  e['add']('fitted cuff',wrist,(.075,.076,.045),trim)
  e['add']('gripping palm',hand,(.044,.070,.064),skin)
  e['add']('curved thumb',(hand.x-side*.021,hand.y-.045,hand.z+.031),(.026,.040,.026),skin)
  if grip==1:assert abs(hand.x)-.044<=.19<=abs(hand.x)+.044
  report.append({'soleModelM':[x,y,lift], 'palmModelM':[round(v,4) for v in hand], 'armReachM':round((shoulder-wrist).length,4)})
 assert min(lfoot[1],rfoot[1])==0
 return report
def make_parcel(y,z):
 kraft=e['mat']('Soft matte kraft carton','BD9B70',.77)
 tape=e['mat']('Pale recycled packing tape','E4CDA5',.62)
 label=e['mat']('Shipping waybill stock','EEE7D4',.84)
 ink=e['mat']('Slate parcel mark','777D76',.78)
 e['box']('Light closed carton',(0,y,z),(.38,.286,.29),kraft,.017)
 e['box']('Top tape seam',(0,y,z+.146),(.064,.278,.003),tape,.002)
 e['box']('Near tape fold',(0,y-.143,z+.048),(.064,.004,.187),tape,.002)
 e['box']('Unprinted address paper',(.084,y-.033,z+.148),(.102,.119,.003),label,.001)
 for x in [.066,.078,.095,.109]:
   e['box']('Decorative label bars',(x,y-.040,z+.150),(.004,.082,.002),ink,.001)

meta={'camera':{'azimuth':45,'elevation':30,'orthoScaleM':2.71},'cellPx':[w,h], 'anchorPx':[136,247.2053],'parcelDimensionsM':[.38,.286,.29],'forwardAxis':'model −Y / Lab +v','frames':[]}
for i,frame in enumerate(frames):
 name,hz,hy,tilt,py,pz,grip,lfoot,rfoot,time=frame
 if i: assert any(old==new and new[1]==0 for old,new in zip(frames[i-1][7:9],frame[7:9]))
 e['clear']();g['rig']();g['camera']()
 report=make_actor(frame)
 bpy.context.view_layer.update()
 assert pixel((0,0,0))==[136,247.2053]
 e['render'](f'actor-parcel-{i:02}')
 # Standalone parcel has its own ground anchor at box-centre XY. Consumer
 # projects actual parcel XY and subtracts height mount above resting plane.
 e['clear']();g['rig']();g['camera']()
 make_parcel(0,.145);e['render']('small-kraft-parcel') if i==0 else None
 bpy.context.view_layer.update()
 entry=dict(index=i,name=name,durationMs=time,parcelModelM=[0,py,pz],parcelLiftM=round(pz-.145,5),handsAndFeet=report)
 meta['frames'].append(entry)
 if i in (0,3,6,8,10):
  e['clear']();g['rig']();g['camera']()
  make_actor(frame);make_parcel(py,pz)
  # Real assembled reference checks foreground parcel/palm ordering. This is
  # not the runtime sprite and has no floor baked into either independent asset.
  ground=e['mat']('neutral workspace floor','C1C9C8',.85)
  e['box']('physical contact floor',(0,-.45,-.03),(2.25,2.35,.06),ground,.015)
  e['render'](f'proof-parcel-{i:02}')
(D/'parcel-reference.json').write_text(json.dumps(meta,indent=2)+'\n')
