"""Four genuine rotations of the original distance-driven Blender gait."""
import hashlib,json
from pathlib import Path
D=Path(__file__).resolve().parent
base=D.parent/'lingo-d04-contact-prep'/'render-distance-walk.py'
source=base.read_text().split('for requested in sys.argv')[0]
exec(compile(source,str(base),'exec'))
from mathutils import Matrix
from bpy_extras.object_utils import world_to_camera_view
S.cycles.samples=30
S.render.threads=2
S.render.resolution_x=272
S.render.resolution_y=304
OUT=D
DIRECTIONS={'ne':((0,-1),180),'nw':((-1,0),-90),'se':((1,0),90),'sw':((0,1),0)}
WIDTH,HEIGHT=272,304
FRAME_COUNT=6
STRIDE=.80
AZIMUTH=45
ELEVATION=30

def exact_lab_camera():
    c=bpy.data.objects.new('Lab exact isometric projection',bpy.data.cameras.new('Orthographic'))
    S.collection.objects.link(c)
    target=Vector((0,0,.98))
    a=math.radians(AZIMUTH); e=math.radians(ELEVATION)
    c.location=target+7*Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))
    c.rotation_euler=(target-c.location).to_track_quat('-Z','Y').to_euler()
    c.data.type='ORTHO';c.data.ortho_scale=2.71
    S.camera=c

def project3(v):
    p=world_to_camera_view(S,S.camera,Vector(v))
    return Vector((p.x*WIDTH,(1-p.y)*HEIGHT))

def lab_project(p):
    x,y=p
    return Vector(((x-y)*32,(x+y)*16))

def close(a,b,tol=1e-4):
    assert (a-b).length<tol,(tuple(a),tuple(b))

def asset_frame(heading,index,game,deg):
    clear()
    actor('male',index*math.tau/FRAME_COUNT)
    bpy.context.view_layer.update()
    R=Matrix.Rotation(math.radians(deg),4,'Z')
    native=R@Vector((0,-1,0));expected=Vector((game[0],-game[1],0))
    close(native,expected)
    actor_matrices={ob: ob.matrix_world.copy() for ob in S.objects}
    for ob, original in actor_matrices.items():
        ob.matrix_world=R@original
    bpy.context.view_layer.update()
    for ob, original in actor_matrices.items():
        # A rotation must not change products of axis lengths or detach pieces.
        close(ob.matrix_world.to_scale(),original.to_scale(),.0001)
    light('Large window key',(-3.6,-4.1,6.2),446,4.1,'FFF4EA')
    light('Ambient fill',(4.1,-.1,4.1),268,4.4,'E3F0FF')
    light('Soft top rim',(-.6,3.1,5.2),490,3.0,'FFF4E6')
    exact_lab_camera()
    bpy.context.view_layer.update()
    pivot=project3((0,0,0))
    close((project3(native)-pivot).normalized(),lab_project(game).normalized())
    px_per_world_unit=(project3((1,0,0))-pivot).length/lab_project((1,0)).length
    # Compare exact slope and common scale in both source model ground axes.
    close(project3((1,0,0))-pivot,px_per_world_unit*lab_project((1,0)),.001)
    close(project3((0,-1,0))-pivot,px_per_world_unit*lab_project((0,1)),.001)
    # Validate continuous model lock before resampling; root displacement in
    # world and the stance shoe's relative motion must cancel across poses.
    worst=0.0
    roots=[(i+.037)/100 for i in range(-10,200)]
    for k in (0,.5):
        last=None
        for ph in roots:
            y,z,is_stance=foot_pose(ph,offset=k,stride=STRIDE)
            if not is_stance:
                last=None;continue
            pos=native*(STRIDE*ph)+(R@Vector((0,y,z)))
            assert z==0.0 and abs(pos.z)<1e-7
            if last is not None:
                worst=max(worst,(project3(pos)-project3(last)).length)
            last=pos
    assert worst < .001,worst
    render(f'{heading}-{index:02}')
    return {'groundPivotPx':[round(pivot.x,4),round(pivot.y,4)],'nativeForward':list(expected),'projectedGroundDeltaPx':[round(x,5) for x in project3(native)-pivot],
      'labGroundDeltaPx':list(lab_project(game)),'assetPixelsPerLabLogicalPxAtUnitScale':round(px_per_world_unit,6),'maxAnalyticPlantedFootProjectedDriftPx':round(worst,7)}

meta={'camera':{'elevation':ELEVATION,'azimuth':AZIMUTH,'orthoScale':2.71},'framesPerDirection':FRAME_COUNT,'strideMetres':STRIDE,'framePx':[WIDTH,HEIGHT],
    'sourceSha256':hashlib.sha256(base.read_bytes()).hexdigest(),
    'gaitSha256':hashlib.sha256((D/'walk-cycle.py').read_bytes()).hexdigest(),
    'verified':'Projected ground axes, heading direction and continuous stance mathematically; no browser foot drift claim.', 'directions':{}}
for heading,(game,rotation) in DIRECTIONS.items():
    fm=[asset_frame(heading,index,game,rotation) for index in range(FRAME_COUNT)]
    assert all(f==fm[0] for f in fm)
    meta['directions'][heading]=dict(**fm[0],modelRotationDegrees=rotation,labTileVector=game)
(D/'projection-reference.json').write_text(json.dumps(meta,indent=2)+'\n')
