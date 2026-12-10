"""One authored seven-keyframe standing-desk interaction, no runtime state."""
from pathlib import Path
import json
D=Path(__file__).resolve().parent
B=D/'actor-base.py'
PROPS=D.parent/'workplace-kit'/'render-workplace-kit.py'
# Desk and laptop primitives; no output is written by the borrowed definition.
env={'__file__':str(PROPS)}
src=PROPS.read_text().split('meta={}')[0]
exec(compile(src,str(PROPS),'exec'),env)
from mathutils import Matrix,Vector
from bpy_extras.object_utils import world_to_camera_view
env['Matrix']=Matrix
bpy=env['bpy']; S=env['S']
# Keep exactly the B attendant geometry/garments/feet and replace only motions.
# Work-motion numbers are in metres on original model, forward is -Y.
keys=[
  # phase, left wrist xyz, right wrist xyz, head pitch and head yaw degrees
  ('read',(-.305,-.143,1.016),(.305,-.143,1.015),-2,4),
  ('reach',(-.216,-.356,1.143),(.199,-.356,1.143),1,2),
  ('hover',(-.143,-.438,1.188),(.150,-.435,1.188),3,1),
  ('left-tap',(-.133,-.472,1.198),(.146,-.437,1.189),4,1),
  ('right-tap',(-.144,-.444,1.188),(.151,-.466,1.198),3,0),
  ('check',(-.152,-.437,1.190),(.156,-.431,1.188),1,0),
  ('recover',(-.244,-.270,1.100),(.238,-.268,1.098),-1,2),
]
arms_at_rest=(-.32,-.012,.875),(.32,-.012,.875)
old='''        tilt=sign*swing
        limb('sleeve arm',(sign*.225,.02,1.28+bounce),(sign*.306,.023+tilt,1.045+bounce),.094,.102,ja)
        limb('sleeve forearm',(sign*.306,.023+tilt,1.045+bounce),(sign*.32,-.01+tilt,.875+bounce),.079,.082,ja)
        add('cuff',(sign*.32,-.01+tilt,.876+bounce),(.074,.078,.047),tr)
        add('hand',(sign*.327,-.014+tilt,.824+bounce),(.059,.062,.075),sk)
        add('thumb',(sign*.288,-.048+tilt,.824+bounce),(.026,.035,.038),sk)'''
new='''        wrist=work_pose[0 if sign==-1 else 1]
        shoulder=(sign*.225,.02,1.28+bounce)
        # The elbow is continuous as wrist height/reach changes, with a
        # low hinge in read/recover and enough clearance above desktop edge.
        bend=min(1,max(0,abs(wrist[1])/.48))
        elbow=(sign*(.298-.042*bend),-.031-.117*bend,1.035+.065*bend)
        limb('connected jacket upper sleeve',shoulder,elbow,.085,.090,ja)
        limb('connected jacket forearm',elbow,wrist,.067,.070,ja)
        v=Vector(wrist)-Vector(elbow)
        fore=v.normalized().lerp(Vector((0,-1,0)),1.0*bend).normalized()
        half=Vector(wrist)+.041*fore
        hand=add('connected hand',half,(.053,.039,.071),sk)
        hand.rotation_euler=fore.to_track_quat('Z','Y').to_euler()
        add('corded cuff',wrist,(.060,.061,.036),tr)
        add('visible work thumb',half+Vector((-sign*.044,.010,-.012)),(.022,.034,.029),sk)
        if work_pose[2]==sign:
            p=half+.038*fore+Vector((-sign*.019,0,-.005))
            q=Vector((sign*.132,-.579,1.171))
            limb('connected index reach',p,q,.015,.017,sk)
            add('key contact pad',q,(.014,.021,.008),sk)'''
bs=B.read_text()
s=bs[bs.index('def actor('):]
assert old in s
s=s.replace(old,new).replace('def actor(which,phase=None):','def actor(which,work_pose,angles,phase=None):')
# Conserve exact grounded lower body; only face movements around neck socket.
s=s.replace('    z=bounce\n    add(\'neck\'',"""    z=bounce
    add('neck'""")
s=s.replace("    add('cranium'", "    face_before=set(S.objects)\n    add('cranium'")
s=s.replace("    if which=='npc':\n        box('attendant name badge'", """    face_objects=set(S.objects)-face_before
    bpy.context.view_layer.update()
    face_pivot=Vector((0,.0,1.425))
    pitch,yaw=angles
    R=Matrix.Translation(face_pivot)@Matrix.Rotation(math.radians(pitch),4,'X')@Matrix.Rotation(math.radians(yaw),4,'Z')@Matrix.Translation(-face_pivot)
    for o,M in [(o,o.matrix_world.copy()) for o in face_objects]:o.matrix_world=R@M
    if which=='npc':
        box('attendant name badge'""")
# Actor palette remains original attendant from the shared primitive file.
exec(compile(s,str(B),'exec'),env)
# Lab perspective, common full-resolution character cell dimensions.
S.cycles.samples=38
S.render.threads=2
S.render.resolution_x=272
S.render.resolution_y=304
env['OUT']=D
m={'rig':{'heightM':2.024,'deskHeightM':1.118,'deskCentreY':-.79,'laptopCentreY':-.601,'laptopYawDegrees':180,'keyboardCentreY':-.579,'keyboardZ':1.163,'publicSide':'-Y'},
   'camera':{'azimuth':45,'elevation':30,'orthographicScale':2.71},
   'root':[0,0,0],'direction':'SW screen / native -Y','framePx':[272,304],'frames':[]}
def camera_pivot():
    bpy.context.view_layer.update()
    p=world_to_camera_view(S,S.camera,Vector((0,0,0)))
    return [round(p.x*S.render.resolution_x,4),round((1-p.y)*S.render.resolution_y,4)]
def move_added(old,point,yaw=0):
    bpy.context.view_layer.update()
    for o,M in [(o,o.matrix_world.copy()) for o in set(S.objects)-old if o.type in ('MESH','CURVE')]:
        o.matrix_world=Matrix.Translation(point)@Matrix.Rotation(yaw,4,'Z')@M
def sprite(name,pose,angles):
    env['clear']();env['lighting']();env['actor']('npc',pose,angles);env['labcamera'](.98,2.71)
    assert camera_pivot()==[136.0,247.2053],camera_pivot()
    # True foot soles remain grounded for every arm/motion frame.
    soles=[o for o in S.objects if o.name.startswith('soft sole')]
    assert len(soles)==2 and all(abs(o.location.z-o.dimensions.z/2)<.00001 for o in soles)
    env['render'](name)
proof_only='--proof-only' in __import__('sys').argv
if not proof_only:sprite('attendant-idle',(*arms_at_rest,0),(0,0))
for index,(label,wl,wr,pitch,yaw) in enumerate(keys):
    if not proof_only:sprite(f'desk-action-{index:02}',(wl,wr,-1 if index==3 else 1 if index==4 else 0),(pitch,yaw))
    m['frames'].append({'pose':label,'index':index,'durationMs':[360,180,120,145,145,220,230][index],'leftWristM':wl,'rightWristM':wr,'head':[pitch,yaw]})
if proof_only:env['labcamera'](.98,2.71)
m['groundPivotPx']=camera_pivot()
if '--proof' in __import__('sys').argv:
    for index in (0,3,4):
        label,wl,wr,pitch,yaw=keys[index]
        env['clear']();env['lighting']();env['actor']('npc',(wl,wr,-1 if index==3 else 1 if index==4 else 0),(pitch,yaw))
        base=set(S.objects);env['desk']();move_added(base,Vector((0,-.79,0)))
        base=set(S.objects);env['laptop']();move_added(base,Vector((0,-.601,1.118)),env['math'].pi)
        env['box']('Grounded workplace stone slab',(0,-.44,-.031),(3.29,3.15,.062),env['white'],.035)
        for shift in (-.80,-.38,.045,.47,.88):
            env['line']('Floor joints',[(shift,-1.97,0),(shift,.94,0)],.0034,env['blue'])
        # Frame the desk from over the operator's shoulder; camera projection is unchanged.
        move_added(set(),Vector((0,0,0)),-env['math'].pi/2)
        S.render.resolution_x=682;S.render.resolution_y=530
        S.render.film_transparent=False
        env['labcamera'](.972,3.05)
        env['render']('desk-proof-'+label)
(D/'render-reference.json').write_text(json.dumps(m,indent=2)+'\n')
