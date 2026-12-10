"""Original Blender character sit/stand against the real trial sofa model."""
from pathlib import Path
import json,hashlib,math,sys
D=Path(__file__).resolve().parent
P=D.parent/'render-trial.py'
src=P.read_text().split('for requested in sys.argv')[0]
e={'__file__':str(P)}
exec(compile(src,str(P),'exec'),e)
bpy=e['bpy'];S=e['S'];e['OUT']=D
S.cycles.samples=36; S.render.threads=2
from mathutils import Matrix,Vector
from bpy_extras.object_utils import world_to_camera_view
# time, hip shift (Y), centre hip (Z), knee (Y), knee (Z), forward torso tilt.
poses=[
 ('standing',0,.022,.810,-.13,.480,0),
 ('anticipate',110,.034,.777,-.155,.477,7),
 ('lower',245,.085,.704,-.19,.505,12),
 ('make-contact',385,.198,.629,-.230,.564,7),
 ('seated',500,.235,.623,-.246,.568,-4),
 ('prepare-stand',880,.206,.639,-.244,.553,16),
 ('rise',1040,.088,.716,-.173,.497,12),
 ('recover',1205,.023,.804,-.133,.480,2),
]
# Remove the original cutaway character's generated walking legs, keeping
# its original face/head/clothes/upper-body geometry and all footwear materials.
body=src[src.index('def actor('):src.index('\ndef furniture()')]
start=body.index('        # Forward is -Y.')
end=body.index('    z=bounce',start)
body=body[:start]+body[end:]
body=body.replace('def actor(which,phase=None):','def torso(which,phase=None):')
exec(compile(body,str(P),'exec'),e)

def make_pose(key):
    _,_,hy,hz,ky,kz,tilt=key
    e['torso']('male')
    bpy.context.view_layer.update()
    torso={o:o.matrix_world.copy() for o in S.objects}
    H0=Vector((0,.025,.81))
    change=Matrix.Translation((0,hy,hz))@Matrix.Rotation(math.radians(tilt),4,'X')@Matrix.Translation(-H0)
    for o,m in torso.items():
        o.matrix_world=change@m
    mats=bpy.data.materials
    pa=next(o.data.materials[0] for o in torso if o.name.startswith('trousers waist'))
    ja=next(o.data.materials[0] for o in torso if o.name.startswith('jacket body'))
    tr=next(o.data.materials[0] for o in torso if o.name.startswith('pocket welt'))
    # Entire sit/stand stays planted. Leg endpoint chain is hip→knee→shin.
    for side in (-1,1):
        thigh=(side*.113,hy+.003,hz-.013)
        knee=(side*.115,ky,kz)
        shin=(side*.116,-.141,.151)
        e['limb']('continuous sitting thigh',thigh,knee,.100,.100,pa)
        e['limb']('continuous sitting calf',knee,shin,.090,.088,pa)
        # Identical heel/toe mesh base and same position for every sample.
        e['box']('sole remains planted',(side*.116,-.154,.047),(.19,.322,.094),e['off'],.038)
        e['add']('satin trainer upper',(side*.116,-.157,.107),(.089,.153,.085),ja)
        e['add']('trainer toe mesh',(side*.116,-.263,.093),(.074,.057,.044),tr)
    bpy.context.view_layer.update()
    sol=[o for o in S.objects if o.name.startswith('sole remains planted')]
    assert len(sol)==2
    for o in sol:
        assert abs(o.location.z-o.dimensions.z/2)<.00001
    feet=sorted(tuple(round(v,5) for v in o.location) for o in sol)
    assert feet==[(-.116,-.154,.047),(.116,-.154,.047)]
    # Seat top is local Z=.478 m (seat cushion box center .406 + half .144).
    # Pelvis radius .145 m; the pelvis bottoms .478 exactly at held seat.
    rim=hz-.145
    assert rim+.000001>=.478
    return feet,rim

def camera(height=.98,scale=2.71,xy=(0,0)):
    c=bpy.data.objects.new('Lab sit stand camera',bpy.data.cameras.new('Orthographic'))
    S.collection.objects.link(c);target=Vector((xy[0],xy[1],height))
    a=math.radians(45);el=math.radians(30)
    c.location=target+7*Vector((math.cos(el)*math.sin(a),-math.cos(el)*math.cos(a),math.sin(el)))
    c.rotation_euler=(target-c.location).to_track_quat('-Z','Y').to_euler()
    c.data.type='ORTHO';c.data.ortho_scale=scale;S.camera=c

def rig():
    e['light']('Large window key',(-3.6,-4.1,6.2),446,4.1,'FFF4EA')
    e['light']('Ambient fill',(4.1,-.1,4.1),268,4.4,'E3F0FF')
    e['light']('Soft top rim',(-.6,3.1,5.2),490,3.0,'FFF4E6')
def place_sofa():
    old=set(S.objects)
    e['furniture']()
    bpy.context.view_layer.update()
    poses={o:o.matrix_world.copy() for o in set(S.objects)-old}
    for o,M in poses.items():o.matrix_world=Matrix.Translation((0,.34,0))@M
W,H=272,304
S.render.resolution_x=W;S.render.resolution_y=H
meta={'camera':{'azimuth':45,'elevation':30,'orthoScale':2.71},'cellPx':[W,H],
      'sourceArtSha256':hashlib.sha256(P.read_bytes()).hexdigest(),
      'modelReference':{'seatTopZ':.478,'sofaLocalCentreY':.34,'actorFaces':'model -Y; screen SW','standHeightModelM':2.024},
      'poses':[]}
for i,key in enumerate(poses):
    e['clear']();rig();feet,rim=make_pose(key);camera()
    bpy.context.view_layer.update()
    p=world_to_camera_view(S,S.camera,Vector((0,0,0)))
    anchor=[round(p.x*W,4),round((1-p.y)*H,4)]
    assert anchor==[136.0,247.2053]
    name,t,y,z,ky,kz,tilt=key
    meta['poses'].append({'frame':i,'pose':name,'atMs':t,'groundPx':anchor,'heelCentresM':feet,'seatPelvisGapM':round(rim-.478,4),
                          'hipM':[0,y,z],'kneeM':[ky,kz],'forwardTiltDeg':tilt})
    if '--proof-only' not in sys.argv:e['render'](f'actor-sofa-{i:02}')
# Assembled model sample. Keep both methods independent in the art pack:
# no sofa geometry is baked into the transparent actor sequence above.
for label,index in [('standing',0),('seated',4),('about-to-stand',5)]:
    e['clear']();rig();make_pose(poses[index]);place_sofa()
    ground=e['mat']('Neutral room slabs','C4CDCB',.82)
    e['box']('Ground contact floor',(0,0,-.033),(3.22,2.80,.066),ground,.022)
    S.render.film_transparent=False;S.render.resolution_x=598;S.render.resolution_y=488
    camera(.83,2.89,xy=(0,.07))
    e['render']('sofa-proof-'+label)
(D/'sofa-action-reference.json').write_text(json.dumps(meta,indent=2)+'\n')
