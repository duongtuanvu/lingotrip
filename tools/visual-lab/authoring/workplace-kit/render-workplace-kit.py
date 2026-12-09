"""Original local modular café and workplace asset study."""
from pathlib import Path
import json
from bpy_extras.object_utils import world_to_camera_view
D=Path(__file__).resolve().parent
primitive=D.parent/'render-trial.py'
exec(compile(primitive.read_text().split('for requested in sys.argv')[0],str(primitive),'exec'))
OUT=D
S.cycles.samples=40
S.render.threads=2
S.render.resolution_x=304
S.render.resolution_y=352
blue=mat('Satin slate powder coat','566F7B',.42)
lightblue=mat('Soft denim upholstery','859CA5',.65)
dark=mat('Matte dark charcoal','39484D',.46)
tint=mat('Cool acrylic','5D8293',.27)
steel=mat('Satin stainless steel','AAB5B2',.33)
walnut=mat('Smoked warm wood','735D50',.59)
oak=mat('Satin oak veneer','BB9B7B',.57)
white=mat('Warm porcelain and stone','DADBD0',.49)
mid=mat('Espresso portfolio brown','615049',.79)
bag=mat('Coffee sack sage','91A497',.85)
paper=mat('Kraft logistics stock','B8A17D',.78)
strap=mat('Pale paper parcel tape','D1BE95',.79)

def labcamera(center,scale):
    c=bpy.data.objects.new('Lab exact projection',bpy.data.cameras.new('Orthographic'))
    S.collection.objects.link(c)
    target=Vector((0,0,center));a=math.radians(45); e=math.radians(30)
    c.location=target+7*Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))
    c.rotation_euler=(target-c.location).to_track_quat('-Z','Y').to_euler()
    c.data.type='ORTHO';c.data.ortho_scale=scale
    S.camera=c
def cylindrical(name,p,r,d,m):
    bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=r,depth=d,location=p)
    o=bpy.context.object;o.name=name;o.data.materials.append(m)
    b=o.modifiers.new('Rounded manufactured edge','BEVEL'); b.width=min(r*.15,d*.25);b.segments=4
    o.modifiers.new('Stable surface normals','WEIGHTED_NORMAL')
    return o
def counter():
    # Public side -Y. Rear service doors are geometry, not baked signage.
    box('Recessed charcoal toe kick',(0,.025,.093),(1.875,.655,.186),dark,.045)
    box('Continuous commercial cabinet body',(0,.012,.509),(1.97,.743,.881),oak,.075)
    for i in range(15):
        x=-.845+i*.121
        box('Curved oak lath facing',(x,-.364,.532),(.095,.061,.778),oak,.026)
    box('Separate rounded stone worktop',(0,.00,.986),(2.09,.839,.116),white,.056)
    box('Curved metal trim under stone',(0,-.311,.935),(2.03,.237,.036),blue,.021)
    for x in [-.603,0,.603]:
        box('Back service cabinet door',(x,.383,.53),(.556,.047,.74),walnut,.025)
        line('Service cabinet handle',[(x-.096,.412,.744),(x-.088,.445,.744),(x+.08,.444,.744),(x+.088,.412,.744)],.011,steel)
def coffee_machine():
    # Tall stainless commercial body, dual group heads, cups + drip tray.
    box('Rubber vibration feet',(0,0,.026),(.63,.378,.052),dark,.018)
    box('Drip-tray chassis',(0,-.026,.075),(.674,.457,.097),steel,.034)
    box('Enclosure brushed steel',(0,.041,.297),(.662,.36,.405),steel,.051)
    box('Matte espresso face',(0,-.158,.325),(.58,.054,.303),blue,.024)
    box('Recessed lower machine cavity',(0,-.173,.219),(.506,.054,.176),dark,.023)
    box('Cup warmer top',(0,.047,.507),(.612,.337,.047),dark,.027)
    for x in [-.149,.149]:
        cylindrical('Metal group head',(x,-.194,.325),.058,.072,steel)
        line('Secure portafilter lever',[(x-.04,-.191,.313),(x-.071,-.238,.313),(x-.084,-.274,.314)],.018,dark)
        cylindrical('White espresso button',(x,-.184,.408),.023,.017,white).rotation_euler.x=math.pi/2
        cylindrical('White coffee cup',(x,-.212,.143),.047,.065,white)
        cylindrical('Dark espresso top',(x,-.212,.177),.035,.003,mid)
    for i in range(7):
        line('Drip grooves',[(-.264,-.256+i*.018,.13),(.264,-.256+i*.018,.13)],.0036,dark)
    line('Milk-steam wand',[(.236,-.172,.32),(.272,-.221,.286),(.275,-.239,.222),(.24,-.26,.187)],.012,steel)
    cylindrical('Spare cup atop machine',(.143,.059,.574),.067,.082,white)
    cylindrical('Spare cup mouth',(.143,.059,.616),.053,.006,dark)
def bistro_table():
    cylindrical('Weighted café base',(0,0,.04),.28,.08,dark)
    cylindrical('Powder coated table post',(0,0,.342),.058,.651,dark)
    cylindrical('Round oak bistro top',(0,0,.696),.402,.087,oak)
def chair_parts():
    for x in [-.164,.164]:
        for y in [-.156,.151]:
            limb('Splayed chair leg',(x,y,.376),(1.23*x,1.23*y,.036),.024,.024,walnut)
            box('Leg glide',(1.23*x,1.23*y,.019),(.042,.041,.038),dark,.013)
    box('Correlated plywood seat trim',(0,0,.411),(.439,.442,.041),oak,.033)
    box('Upholstered seat',(0,0,.445),(.443,.44,.063),lightblue,.051)
    for x in [-.158,.158]:
        limb('Wooden back ladder upright',(x,.162,.381),(x,.202,.756),.026,.028,walnut)
    box('Molded back rest',(0,.184,.721),(.415,.073,.218),blue,.074)
def bistro_two_seat():
    before=set(S.objects);bistro_table()
    bpy.context.view_layer.update()
    for x,y,a in [(-.72,-.031,math.pi/2),(.71,-.017,-math.pi/2)]:
        old=set(S.objects);chair_parts()
        bpy.context.view_layer.update()
        from mathutils import Matrix
        tra=Matrix.Translation((x,y,0))@Matrix.Rotation(a,4,'Z')
        poses={ob:ob.matrix_world.copy() for ob in set(S.objects)-old}
        for ob,orig in poses.items():ob.matrix_world=tra@orig
def desk():
    # No laptop baked in: placement socket on top is available in metadata.
    for x in [-.623,.623]:
        box('Standing frame ground rail',(x,0,.065),(.103,.708,.13),dark,.031)
        box('Sprung rectangular telescoping leg',(x,.024,.540),(.103,.108,.93),slate,.023)
        box('Sheltered frame beneath desktop',(x,.012,.995),(.123,.661,.087),steel,.024)
    box('Desk back tie bar',(0,.106,.838),(1.24,.094,.067),blue,.018)
    box('Solid top slab',(0,0,1.071),(1.58,.767,.093),oak,.064)
    box('Visible motor/heights keypad',(.527,-.328,1.004),(.168,.128,.047),dark,.020)
    for x in [.493,.533,.574]: add('Desk height button',(x,-.394,1.004),(.014,.010,.014),white)
def laptop():
    box('Rounded brushed laptop lower shell',(0,-.037,.018),(.447,.282,.036),steel,.016)
    box('Recessed chiclet board',(0,-.022,.038),(.320,.107,.010),dark,.014)
    for c in range(10):
        for r in range(4):
            box('Tiny raised chiclet',(-.138+c*.03,-.065+r*.026,.045),(.023,.018,.004),blue,.003)
    box('Satin touch pad',(0,-.133,.04),(.120,.060,.006),steel,.009)
    screen=box('Laptop display housing',(0,.117,.167),(.445,.030,.271),dark,.021)
    screen.rotation_euler.x=math.radians(-14)
    glass=box('Dim cool display',(0,.100,.169),(.387,.009,.224),tint,.017)
    glass.rotation_euler.x=math.radians(-14)
    for row,width in [(1,.188),(2,.231),(3,.128)]:
        glass=box('Subtle horizontal read lines',(-.046,.094-(row-1)*.008,.185+(row-1)*.030),(width,.004,.008),steel,.004)
        glass.rotation_euler.x=math.radians(-14)
def rack():
    for x in [-.515,.515]:
        for y in [-.209,.224]:
            box('Powder-coated vertical upright',(x,y,.918),(.074,.071,1.836),blue,.018)
            box('Rubber ground cap',(x,y,.028),(.115,.111,.056),dark,.015)
    for z in [.244,.701,1.159,1.617]:
        box('Independent store shelf',(0,.010,z),(1.105,.494,.070),walnut,.033)
    for z in [.52,1.43]:
        line('Stockroom X diagonal brace',[(-.495,.225,z-.181),(0,.226,z),(.495,.225,z+.181)],.015,steel)
        line('Stockroom X diagonal brace',[(.495,.238,z-.181),(0,.239,z),(-.495,.238,z+.181)],.015,blue)
def parcels():
    for x,y,z,bw,bd,bh in [(-.146,.032,.139,.289,.264,.278),(.181,-.021,.100,.308,.267,.200),(-.138,.036,.367,.241,.225,.178)]:
        box('Sealed cardboard parcel',(x,y,z),(bw,bd,bh),paper,.024)
        box('Creased packing tape top',(x,y,z+bh/2-.001),(bw*.26,bd*.86,.010),strap,.011)
        box('Plain inventory label',(x+bw*.18,y-bd/2-.003,z-.015),(bw*.28,.009,bh*.21),white,.008)
    for x,y,z in [(.196,.051,.309)]:
        box('Folded coffee-bag gusset',(x,y,z),(.205,.145,.217),bag,.044)
        box('Folded coffee bag top',(x,y,z+.113),(.161,.12,.021),steel,.022)
        box('Simple coffee label',(x,y-.078,z),(.089,.009,.069),white,.017)
def lighting():
    light('Wide window key',(-3.6,-4.1,6.2),465,3.5,'FFF6ED')
    light('City blue soft fill',(4.1,-.1,4.1),298,4,'DFEBFF')
    light('Soft window rim',(-.6,3.1,5.2),565,3.1,'FFF4E6')
    S.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.27
slate=blue
spec={
'service-counter':(counter,.503,3.09,[2.09,.839],1.044,'public side -Y; worktop height for espresso machine is 1.044 model metres'),
'espresso-machine':(coffee_machine,.310,1.16,[.674,.457],.62,'Place at counter top and lift render by projected 1.044 model metres'),
'bistro-table':(bistro_table,.356,1.22,[.804,.804],.739,'round table, use separate seating and collision geometry'),
'bistro-chair':(chair_parts,.418,1.23,[.503,.491],.83,'seat front faces -Y; independent single chair'),
'bistro-two-seat':(bistro_two_seat,.418,2.46,[1.91,.85],.83,'two-seat static layout study; do not hardcode gameplay footprints into sprite'),
'standing-work-desk':(desk,.556,2.37,[1.58,.767],1.118,'Desk top height; laptop mounts independently on desk (height 1.118 model metres)'),
'laptop':(laptop,.149,.73,[.447,.37],.326,'separate laptop with geometric screen, use laptop on counter at world Z height'),
'warehouse-rack':(rack,.91,2.73,[1.145,.56],1.836,'four shelves; box groups separate, keep aisle clear'),
'parcel-and-coffee-stock':(parcels,.214,1.126,[.72,.357],.456,'place as shelf stock or a small staged work prop'),
}
meta={}
for k,(fn,center,scale,fp,height,usage) in spec.items():
    clear();lighting();fn();labcamera(center,scale);bpy.context.view_layer.update()
    p=world_to_camera_view(S,S.camera,Vector((0,0,0)))
    o=world_to_camera_view(S,S.camera,Vector((1,0,0)))
    dy=(p.y-o.y)*352;dx=(o.x-p.x)*304
    assert abs(dy/dx-.5)<.00002,(k,dx,dy)
    meta[k]={'width':304,'height':352,'pivotPx':[round(p.x*304,3),round((1-p.y)*352,3)],'camOrthoScale':scale,'modelFootprintM':fp,'modelHeightM':height,'purpose':usage}
    render(k)
(D/'model-reference.json').write_text(json.dumps(meta,indent=2)+'\n')
