"""Original procedural asset experiment; Blender 4/5, no extensions or network."""
import bpy, math, sys
from mathutils import Vector
from pathlib import Path
OUT=Path(__file__).resolve().parent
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
import runpy
foot_pose = runpy.run_path(str(__import__('pathlib').Path(__file__).with_name('walk-cycle.py')))['foot_pose']
def actor(which,phase=None):
    skin,hair,high,jacket,shirt,pants,trim=chardata[which]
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
    if which=='female':
        for side in [-1,1]:
            line('blazer lapel',[(side*.125,-.116,1.342+bounce),(side*.13,-.172,1.23+bounce),(side*.085,-.179,1.11+bounce)],.019,tr)
            for zz in [1.074,.997]:
                add('brushed blazer buttons',(side*.098,-.174,zz+bounce),(.012,.006,.012),gold)
    add('shirt inset',(0,-.135,1.16+bounce),(.104,.047,.238),sh)
    for sign in (-1,1):
        line('raised jacket edge',[(sign*.105,-.14,1.36+bounce),(sign*.08,-.188,1.18+bounce),(sign*.095,-.163,.88+bounce)],.013,tr)
        line('pocket welt',[(sign*.159,-.129,.99+bounce),(sign*.2,-.106,1.035+bounce)],.008,tr)
        tilt=sign*swing
        limb('sleeve arm',(sign*.225,.02,1.28+bounce),(sign*.306,.023+tilt,1.045+bounce),.094,.102,ja)
        limb('sleeve forearm',(sign*.306,.023+tilt,1.045+bounce),(sign*.32,-.01+tilt,.875+bounce),.079,.082,ja)
        add('cuff',(sign*.32,-.01+tilt,.876+bounce),(.074,.078,.047),tr)
        add('hand',(sign*.327,-.014+tilt,.824+bounce),(.059,.062,.075),sk)
        add('thumb',(sign*.288,-.048+tilt,.824+bounce),(.026,.035,.038),sk)
        # Forward is -Y. One shoe is always flat on z=0.
        yy, lift = (-.055, 0) if phase is None else foot_pose(t / math.tau, offset=0 if sign == -1 else .5)[:2]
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
    if which=='female':
        add('tied bob',(0,.185,1.63+z),(.20,.147,.223),ha)
        add('side-swept tied hair',(.215,.143,1.638+z),(.101,.151,.156),ha,(.27,-.39,-.42))
        add('braided taper',(.254,.152,1.515+z),(.069,.106,.094),hi,(.19,-.33,-.24))
        add('small tie',(.237,.135,1.581+z),(.071,.058,.026),tr)
        add('curved left curtain',(-.224,-.089,1.721+z),(.075,.154,.172),ha,(.29,-.13,-.11))
        add('curved right curtain',(.237,-.082,1.685+z),(.062,.129,.155),ha,(.21,.12,.15))
    for sign in (-1,1):
        add('ear',(sign*.274,-.018,1.633+z),(.043,.066,.081),sk)
        add('inner ear',(sign*.297,-.039,1.633+z),(.016,.043,.049),blush)
        if which=='female': add('small ear stud',(sign*.299,-.052,1.586+z),(.016,.012,.015),gold)
        add('temple hair',(sign*.243,.034,1.718+z),(.067,.171,.122),ha)
        x=sign*.102
        add('eye white',(x,-.229,1.669+z),(.060,.030,.041),white,(0,0,sign*.20))
        add('iris',(x+.008,-.252,1.665+z),(.038,.014,.038),iris)
        add('pupil',(x+.012,-.263,1.665+z),(.020,.008,.025),eye)
        add('warm eye light',(x+.006,-.271,1.679+z),(.009,.004,.009),white)
        line('upper lash',[(x-.053,-.23,1.680+z),(x,-.253,1.710+z),(x+.053,-.226,1.687+z)],.005,ha)
        line('brow',[(x-.043,-.225,1.751+z),(x,-.245,1.762+z),(x+.043,-.228,1.754+z)],.010,ha)
    add('nose bridge',(0,-.237,1.602+z),(.038,.047,.048),sk)
    add('nose tip',(0,-.270,1.588+z),(.031,.025,.024),sk)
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

def furniture():
    cloth=mat('Sofa mist-blue upholstery','738A92',.81)
    lighter=mat('Seat textile','8EA3A6',.76)
    dark=mat('Legs warm walnut','594D46',.68)
    pillow=mat('Brick throw','BF8371',.72)
    for x in [-.79,.79]:
        for y in [-.222,.253]: box('wooden foot',(x,y,.058),(.10,.10,.116),dark,.017)
    box('Sofa frame',(0,.016,.223),(1.92,.72,.3),cloth,.089)
    box('Soft backrest',(0,.272,.52),(1.80,.173,.70),cloth,.080)
    for x in [-.422,.422]:
        box('separate padded seat',(x,-.042,.406),(.79,.563,.144),lighter,.064)
        box('back cushion',(x,.167,.653),(.79,.163,.36),lighter,.071)
    for x in [-.882,.882]: box('rolled square arm',(x,-.036,.43),(.177,.68,.45),cloth,.082)
    box('angled throw cushion',(.61,.056,.609),(.32,.123,.31),pillow,.049,-.16)

def street(only=None):
    curb=mat('pale stone','B6B5B0',.91); floor=mat('asphalt','59646A',.87)
    plant=mat('evergreen','64795F',.73); wood=mat('warm slats','9A7863',.63)
    if only is None:
        box('Rectangle sidewalk',(0,.071,.048),(2.42,1.32,.096),curb,.028)
        box('Asphalt edge',(0,-.72,.026),(2.42,.277,.052),floor,.014)
        for x in [-.92,-.32,.28,.88]: box('Crossing stripe',(x,-.73,.054),(.35,.101,.006),off,.003)
    offset=0 if only else .096
    if only in (None,'tree'):
        box('Tree planter',(0,0,.094+offset),(.55,.53,.188),black,.047)
        box('Tree trunk',(0,0,.414+offset),(.099,.103,.62),wood,.025)
        for p,dimensions in [((0,0,.932),(.39,.30,.39)),((-.12,.175,1.064),(.27,.267,.38)),((.17,-.075,1.134),(.25,.235,.34))]:
            add('Pruned leafy canopy',(p[0],p[1],p[2]+offset),dimensions,plant)
        if only is None:
            for obj in [o for o in S.objects if o.name.startswith(('Tree','Pruned'))]: obj.location+=Vector((-.75,.205,0))
    if only in (None,'bench'):
        before=set(S.objects)
        for x in [-.355,.355]: box('Bench foot',(x,0,.12+offset),(.077,.32,.24),black,.022)
        for y in [-.131,-.045,.041]: box('Rounded seat slat',(0,y,.265+offset),(.82,.083,.048),wood,.022)
        for z in [.432,.519]: box('Rounded back slat',(0,.127,z+offset),(.82,.047,.080),wood,.015)
        for x in [-.355,.355]: box('Back bracket',(x,.12,.373+offset),(.042,.05,.34),black,.015)
        if only is None:
            for obj in set(S.objects)-before:obj.location+=Vector((.315,.29,0))
    if only in (None,'lamp'):
        before=set(S.objects)
        box('Metal lamp post',(0,0,.716+offset),(.077,.079,1.432),metal,.033)
        box('Lamp fixture',(-.084,-.001,1.442+offset),(.29,.103,.083),black,.031)
        if only is None:
            for obj in set(S.objects)-before:obj.location+=Vector((.974,.524,0))

def building():
    wall=mat('Warm limestone','CAC4B8',.78)
    glass=mat('Reflective blue glass','4B6771',.24)
    dark=mat('Cobalt mullions','48585E',.52)
    warm=mat('Lit lobby surfaces','B9A484',.68)
    box('Stone plinth',(0,0,.05),(1.76,1.34,.10),wall,.022)
    box('Contemporary towers',(0,.05,1.37),(1.62,.99,2.54),wall,.042)
    for z in [.69,1.28,1.87,2.46]:
        box('Recessed facade dark',(0,-.454,z),(1.34,.045,.43),dark,.013)
        for x in [-.427,0,.427]:
            box('Window bay',(x,-.483,z),(.404,.024,.378),glass,.008)
        for y in [-.221,.162,.394]:
            box('Side window',(.817,y,z),(.024,.199,.332),glass,.009)
    box('Glass lobby portal frame',(.26,-.522,.315),(.62,.137,.545),dark,.026)
    box('Lobby stone tile',(.26,-.615,.084),(.64,.335,.049),warm,.018)
    for x in [.108,.412]:
        box('Blue-satin portal glass',(x,-.598,.305),(.278,.025,.487),glass,.013)
        box('Vertical pull',(x+(.068 if x<.26 else -.07),-.62,.307),(.016,.018,.11),metal,.006)
    box('Rain canopy',(.26,-.596,.65),(.827,.417,.081),dark,.028)

def render(name):
    S.render.filepath=str(OUT/(name+'.png'))
    bpy.ops.render.render(write_still=True)

for requested in sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ('male','female','npc','sofa','street','tower','walk'):
    phases=[i*math.tau/6 for i in range(6)] if requested=='walk' else [None]
    for index,phase in enumerate(phases):
        clear()
        light('Large window key',(-3.6,-4.1,6.2),446,4.1,'FFF4EA')
        light('Ambient fill',(4.1,-.1,4.1),268,4.4,'E3F0FF')
        light('Soft top rim',(-.6,3.1,5.2),490,3.0,'FFF4E6')
        if requested in chardata or requested=='walk':
            actor(requested if requested in chardata else 'male',phase)
            camera((0,0,.98),28 if requested!='walk' else 64,2.62)
        elif requested=='sofa':
            furniture();camera((0,0,.33),28,2.58)
        elif requested=='street':
            street();camera((0,0,.53),28,3.42)
        elif requested in ('tree','bench','lamp'):
            street(requested)
            center,zoom=dict(tree=(.62,1.96),bench=(.265,1.42),lamp=(.74,1.99))[requested]
            camera((0,0,center),28,zoom)
        elif requested=='tower':
            building();camera((0,0,1.23),28,3.70)
        elif requested=='cast-ground-proof':
            def place(which,xy):
                before=set(S.objects)
                actor(which)
                for obj in set(S.objects)-before:
                    obj.location+=Vector((xy[0],xy[1],0))
            place('male',(-.87,-.3))
            place('female',(0,-.23))
            place('npc',(.84,-.12))
            box('physical sidewalk slab',(0,0,-.078),(6.2,5.6,.155),mat('pale concrete','ACB6B3',.91),.023)
            for n in range(-3,4):
                line('concrete joint',[(n*.72,-2.6,.0003),(n*.72,2.6,.0003)],.003,black)
            for n in range(-3,4):
                line('concrete joint',[(-2.9,n*.63,.0003),(2.9,n*.63,.0003)],.003,black)
            S.render.film_transparent=False
            S.render.resolution_x=846
            S.render.resolution_y=618
            camera((0,0,.87),28,3.62)
        else:continue
        render(requested if phase is None else f'walk-{index:02}')
