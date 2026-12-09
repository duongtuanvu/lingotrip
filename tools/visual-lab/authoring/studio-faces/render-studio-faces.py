"""Original procedural asset experiment; Blender 4/5, no extensions or network."""
import bpy, math, sys
from mathutils import Vector
from pathlib import Path
OUT=Path(__file__).resolve().parent/"renders"
OUT.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.render.engine='CYCLES'
S.cycles.samples=48
S.cycles.use_denoising=False
S.render.threads_mode='FIXED'
S.render.threads=3
S.render.image_settings.file_format='PNG'
S.render.image_settings.color_mode='RGBA'
S.render.resolution_x=272
S.render.resolution_y=304
S.render.resolution_percentage=100
S.render.film_transparent=True
S.view_settings.view_transform='AgX'
S.world=bpy.data.worlds.new('Lab ambience')
S.world.use_nodes=True
S.world.node_tree.nodes['Background'].inputs['Color'].default_value=(0.70,0.80,1.0,1)
S.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.24

def tone(h):
    return tuple((v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in (int(h[i:i+2],16)/255 for i in (0,2,4)))

def mat(name,h,rough=.48):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*tone(h),1)
    m.use_nodes=True
    p=m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value=m.diffuse_color
    p.inputs['Roughness'].default_value=rough
    return m

def add(name,p,s,m,rot=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=16,location=p)
    ob=bpy.context.object; ob.name=name; ob.scale=s
    if rot: ob.rotation_euler=rot
    ob.data.materials.append(m)
    for f in ob.data.polygons:f.use_smooth=True
    return ob

def box(name,p,s,m,edge=.05,rz=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p)
    ob=bpy.context.object;ob.name=name;ob.dimensions=s
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    ob.rotation_euler.z=rz
    ob.data.materials.append(m)
    b=ob.modifiers.new('Soft-wrapped edges','BEVEL');b.width=edge;b.segments=4
    ob.modifiers.new('Surface normals','WEIGHTED_NORMAL')
    return ob

def limb(name,a,b,w,d,m):
    dv=Vector(b)-Vector(a)
    ob=add(name,(Vector(a)+Vector(b))*.5,(w,d,dv.length/2+.045),m)
    ob.rotation_euler=dv.to_track_quat('Z','Y').to_euler()
    return ob

def line(name,pts,rad,m):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=16;c.bevel_depth=rad;c.bevel_resolution=4
    s=c.splines.new('BEZIER');s.bezier_points.add(len(pts)-1)
    for bp,p in zip(s.bezier_points,pts):
        bp.co=p;bp.handle_left_type='AUTO';bp.handle_right_type='AUTO'
    ob=bpy.data.objects.new(name,c);S.collection.objects.link(ob);ob.data.materials.append(m);return ob

def camera(center,az=28,ortho=2.65):
    camera=bpy.data.objects.new('Reference camera',bpy.data.cameras.new('Orthographic'))
    S.collection.objects.link(camera)
    a=math.radians(az); e=math.radians(39)
    camera.location=Vector(center)+7*Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))
    camera.rotation_euler=(Vector(center)-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.type='ORTHO';camera.data.ortho_scale=ortho
    S.camera=camera

def light(name,p,watts,size,h):
    d=bpy.data.lights.new(name,'AREA');o=bpy.data.objects.new(name,d);S.collection.objects.link(o)
    o.location=p;o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
    d.energy=watts;d.shape='DISK';d.size=size;d.color=tone(h)

def clear():
    for ob in list(S.objects): bpy.data.objects.remove(ob,do_unlink=True)

off=mat('Warm shoe rubber','E4DED3')
white=mat('Warm sclera','FAF0E7')
iris=mat('Brown iris','4F362E',.29)
eye=mat('Pupil','221C22',.38)
black=mat('Hardware','2F373D')
metal=mat('Satin aluminium','A9B0AE',.31)
gold=mat('Copper ear stud','D5B178',.29)
chardata={
 'male': ['E3AA82','261C20','3A2728','556A72','C6B9A1','424D5B','6F7D85'],
 'female':['DCA17F','4D2C29','694037','9A6966','E8CEC1','44515C','BD9089'],
 'npc':['B87954','211B1D','372C2A','425B58','CAD1C1','364343','819D8D'],
}
def actor(which,phase=None, hairstyle="tied", outfit="office", expression="neutral"):
    skin,hair,high,jacket,shirt,pants,trim=chardata[which]
    casual=outfit=='casual'
    if casual:
        jacket,shirt,pants,trim='597A79','F1DDAD','495E65','779E90'
    M=lambda name,col,rough=.48:mat(which+' '+name,col,rough)
    sk=M('warm skin',skin,.48); ha=M('hair',hair,.42); hi=M('hair highlight',high,.44)
    ja=M('woven jacket',jacket,.68); sh=M('cotton shirt',shirt,.62); tr=M('edge',trim,.58)
    pa=M('trouser',pants,.64); lip=M('lip','A35D58' if which!='npc' else '83504B')
    blush=M('warm cheek','E49A83' if which!='npc' else 'BC806D')
    t=0 if phase is None else phase
    swing=0 if phase is None else math.cos(t)*.19
    bounce=0 if phase is None else (.018*(1-math.cos(t*2)))
    add('trousers waist',(0,.025,.81+bounce),(.218,.149,.145),pa)
    add('jacket body',(0,.016,1.11+bounce),(.222 if which=='female' else .248,.159,.33),ja)
    if which=='npc':
        for side in [-1,1]:
            line('reflective work-shirt seam',[(side*.146,-.136,1.293+bounce),(side*.154,-.144,1.18+bounce),(side*.152,-.137,.961+bounce)],.014,tr)
        box('zippered radio jacket hem',(0,-.081,.888+bounce),(.267,.112,.056),ja,.023)
    if which=='female' and not casual:
        for side in [-1,1]:
            line('blazer lapel',[(side*.125,-.116,1.342+bounce),(side*.13,-.172,1.23+bounce),(side*.085,-.179,1.11+bounce)],.019,tr)
            for zz in [1.074,.997]:
                add('brushed blazer buttons',(side*.098,-.174,zz+bounce),(.012,.006,.012),gold)
    if casual:
        box('ribbed bomber waistband',(0,-.012,.876+bounce),(.409,.267,.074),tr,.031)
        for side in (-1,1):
            line('wrapped bomber collar',[(side*.13,-.096,1.376+bounce),(side*.115,-.172,1.318+bounce),(side*.056,-.189,1.277+bounce)],.023,tr)
            box('square bomber patch pocket',(side*.135,-.144,1.008+bounce),(.108,.041,.11),ja,.023,side*.14)
        line('zipper seam',[(0,-.168,.911+bounce),(0,-.199,1.075+bounce),(0,-.191,1.284+bounce)],.009,metal)
    add('shirt inset',(0,-.135,1.16+bounce),(.104,.047,.238),sh)
    for sign in (-1,1):
        if not casual: line('raised jacket edge',[(sign*.105,-.14,1.36+bounce),(sign*.08,-.188,1.18+bounce),(sign*.095,-.163,.88+bounce)],.013,tr)
        if not casual: line('pocket welt',[(sign*.159,-.129,.99+bounce),(sign*.2,-.106,1.035+bounce)],.008,tr)
        tilt=sign*swing
        limb('sleeve arm',(sign*.225,.02,1.28+bounce),(sign*.306,.023+tilt,1.045+bounce),.094,.102,ja)
        limb('sleeve forearm',(sign*.306,.023+tilt,1.045+bounce),(sign*.32,-.01+tilt,.875+bounce),.079,.082,ja)
        add('ribbed elastic cuff' if casual else 'cuff',(sign*.32,-.01+tilt,.876+bounce),(.075,.081,.06 if casual else .047),tr)
        add('hand',(sign*.327,-.014+tilt,.824+bounce),(.059,.062,.075),sk)
        add('thumb',(sign*.288,-.048+tilt,.824+bounce),(.026,.035,.038),sk)
        # Forward is -Y. One shoe is always flat on z=0.
        yy=-.055+sign*swing; lift=0 if phase is None else .11*max(0,math.sin(t)*sign)
        top=(sign*.113,.031,.803+bounce); knee=(sign*.115,yy*.50-.022,.48+lift*.62); shin=(sign*.117,yy+.035,.147+lift)
        limb('trouser upper',top,knee,.105,.11,pa)
        limb('trouser leg',knee,shin,.092,.092,pa)
        box('soft sole',(sign*.117,yy-.045,.047+lift),(.19,.322,.094),off,.038)
        add('sneaker upper',(sign*.117,yy-.048,.111+lift),(.089,.153,.089),ja)
        add('toe panel',(sign*.117,yy-.153,.097+lift),(.074,.057,.048),tr)
        for q in (-.068,-.093): line('lace',[(sign*.117-.032,yy+q,.17+lift),(sign*.117+.031,yy+q-.011,.177+lift)],.0045,off)
    z=bounce
    add('neck',(0,-.01,1.39+z),(.084,.088,.123),sk)
    add('cranium',(0,-.015,1.68+z),(.278,.237,.295),sk)
    add('jaw',(0,-.078,1.532+z),(.225,.179,.172),sk)
    add('sculpted hair base',(0,.026,1.774+z),(.297,.258,.253),ha)
    if which=='female' and hairstyle=='loose':
        add('short loose bob back',(0,.087,1.616+z),(.291,.207,.238),ha)
        for side in (-1,1):
            add('loose jaw-length blunt panel',(side*.238,.04,1.607+z),(.084,.184,.211),ha,(.09,-side*.15,0))
            line('loose curved cheek lock',[(side*.211,-.138,1.844+z),(side*.255,-.117,1.727+z),(side*.261,-.14,1.61+z),(side*.215,-.183,1.486+z)],.046,hi)
    if which=='female' and hairstyle=='tied':
        add('tied bob',(0,.185,1.63+z),(.18,.132,.155),ha)
        add('high ponytail root',(.212,.168,1.878+z),(.113,.129,.100),ha)
        add('pony bow knot',(.287,.146,1.838+z),(.050,.046,.033),tr)
        add('rounded ponytail tail',(.329,.133,1.701+z),(.113,.112,.203),ha,(.22,-.19,-.26))
        add('braided taper',(.350,.148,1.561+z),(.080,.103,.121),hi,(.19,-.24,-.22))
        add('curved left curtain',(-.224,-.089,1.721+z),(.075,.154,.172),ha,(.29,-.13,-.11))
        add('curved right curtain',(.237,-.082,1.685+z),(.062,.129,.155),ha,(.21,.12,.15))
    for sign in (-1,1):
        add('ear',(sign*.274,-.018,1.633+z),(.043,.066,.081),sk)
        add('inner ear',(sign*.297,-.039,1.633+z),(.016,.043,.049),blush)
        if which=='female': add('small ear stud',(sign*.299,-.052,1.586+z),(.016,.012,.015),gold)
        add('temple hair',(sign*.243,.034,1.718+z),(.067,.171,.122),ha)
        x=sign*.102
        eye_open = 1.20 if expression=='surprised' else 0.82 if expression=='smile' else 1.0
        add('eye white',(x,-.229,1.669+z),(.060,.030,.041*eye_open),white,(0,0,sign*.20))
        add('iris',(x+.008,-.252,1.665+z),(.038,.014,.038),iris)
        add('pupil',(x+.012,-.263,1.665+z),(.020,.008,.025),eye)
        add('warm eye light',(x+.006,-.271,1.679+z),(.009,.004,.009),white)
        line('upper lash',[(x-.053,-.23,1.680+z),(x,-.253,1.710+z),(x+.053,-.226,1.687+z)],.005,ha)
        raise_brow = .025 if expression=='surprised' else .008 if expression=='smile' else 0
        line('brow',[(x-.043,-.225,1.751+z+raise_brow),(x,-.245,1.762+z+raise_brow),(x+.043,-.228,1.754+z+raise_brow)],.010,ha)
    add('nose bridge',(0,-.237,1.602+z),(.038,.047,.048),sk)
    add('nose tip',(0,-.270,1.588+z),(.031,.025,.024),sk)
    mouth = M('mouth interior','663C3D',.65)
    if expression=='smile':
        add('open smiling mouth',(0,-.245,1.528+z),(.058,.018,.020),mouth)
        line('wide curved smiling lip',[(-.057,-.230,1.544+z),(-.030,-.251,1.519+z),(0,-.257,1.513+z),(.033,-.250,1.520+z),(.057,-.232,1.544+z)],.007,lip)
        add('small visible upper teeth',(0,-.259,1.535+z),(.032,.005,.007),white)
    elif expression=='surprised':
        add('round open lips',(0,-.244,1.53+z),(.036,.021,.040),lip)
        add('round surprised mouth opening',(0,-.261,1.53+z),(.024,.008,.030),mouth)
    else:
        line('quiet smile',[(-.035,-.237,1.535+z),(.002,-.249,1.526+z),(.035,-.237,1.537+z)],.006,lip)
    tilt=.36 if which=='female' else -.35 if which=='npc' else .48
    for i in range(5):
        xx=(i-2)*.073
        if which=='female':
            add('curtain bangs',(xx,-.165+i*.015,1.891+z-.026*abs(i-2)),(.113,.090,.061),ha if i%2 else hi,(0,tilt+(.073*i),0))
        elif which=='npc':
            add('side-parted short crop',(xx,-.126+i*.009,1.901+z-.030*abs(i-2)),(.11,.10,.052),ha,(0,-.34,.17))
        else:
            add('sculpted sweeping fringe',(xx,-.148+i*.009,1.898+z-.038*abs(i-2)),(.118,.097,.070),ha if i%2 else hi,(0,tilt+(.055*i),0))
    if which=='npc':
        box('attendant name badge',(-.145,-.13,1.194+z),(.084,.012,.031),off,.005,-.15)
        box('attendant radio',(.17,-.109,1.169+z),(.047,.042,.083),black,.009,.18)
        line('radio aerial',[(.18,-.12,1.19+z),(.19,-.12,1.26+z)],.006,black)

from bpy_extras.object_utils import world_to_camera_view
import json
meta={}

for view,azimuth in [('original',28),('opposite',-42)]:
    for expression in ('neutral','smile','surprised'):
        clear()
        light('Large window key',(-3.6,-4.1,6.2),446,4.1,'FFF4EA')
        light('Ambient fill',(4.1,-.1,4.1),268,4.4,'E3F0FF')
        light('Soft top rim',(-.6,3.1,5.2),490,3.0,'FFF4E6')
        actor('female',hairstyle='tied',outfit='office',expression=expression)
        camera((0,0,.98),azimuth,2.62)
        bpy.context.view_layer.update()
        name=f"female-office-{view}-{expression}"
        points=[world_to_camera_view(S,S.camera,Vector((x,y,z))) for x,y,z in ((0,0,0),(0,-.27,1.588))]
        meta[name]={'view':view,'azimuthDegrees':azimuth,'elevationDegrees':39,'expression':expression,'objects':len([o for o in S.objects if o.type in ('MESH','CURVE')]),'groundPx':[round(points[0].x*272),round((1-points[0].y)*304)],'faceAnchorPx':[round(points[1].x*272),round((1-points[1].y)*304)]}
        S.render.filepath=str(OUT/(name+'.png'))
        bpy.ops.render.render(write_still=True)
(OUT/'render-metadata.json').write_text(json.dumps(meta,indent=2)+'\n')
