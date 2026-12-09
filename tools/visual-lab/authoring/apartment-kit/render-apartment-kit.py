"""Reuses the parent trial's original Blender material/camera primitives."""
from pathlib import Path
import json
HERE=Path(__file__).resolve().parent
source=(HERE.parent/'render-trial.py').read_text().split('for requested in sys.argv')[0]
exec(compile(source,'render-trial-primitives','exec'))
OUT=HERE
S.cycles.samples=40
S.render.resolution_x=304
S.render.resolution_y=352
# Most facing walls use inward normal -Y; ground is always Z=0.
# Camera height/zoom can vary by asset to preserve pixels, never orientation.
walnut=mat('Satin smoked-oak','77604F',.46)
wood=mat('Natural oak panel','A68768',.54)
dark=mat('Blue charcoal powder coat','495961',.50)
cream=mat('Warm stone facade','D8D6CB',.73)
canvas=mat('Soft white cotton linen','EEE7D9',.78)
glazing=mat('Satin tinted glazing proxy','587784',.22)
highlight=mat('Window reflection soft','73919B',.29)
metal=mat('Brushed nickel door hardware','BBBFB9',.34)
grout=mat('Panel joint','9CA3A2',.72)

def door():
    # Independent slab and frame in the model; hinge is on the viewer's left.
    box('Actual stone door cap',(0,.024,2.16),(1.17,.19,.122),cream,.023)
    for x in [-.54,.54]: box('Door casing',(x,.024,1.075),(.095,.193,2.15),cream,.026)
    box('Threshold',(0,.01,.036),(1.02,.233,.072),walnut,.025)
    box('Walnut hinged slab',(0,-.022,1.097),(.973,.129,2.048),wood,.021)
    for x in [-.427,.427]:
        line('Recess seam',[(x,-.091,.142),(x,-.091,2.016)],.006,walnut)
    for z in [.48,1.78]: box('Visible hinge leaf',(-.459,-.096,z),(.061,.042,.081),metal,.012)
    box('Handle hardware escutcheon',(.359,-.097,1.005),(.060,.024,.161),dark,.022)
    line('Bent lever between handle and spindle',[(.359,-.121,1.035),(.357,-.17,1.035),(.244,-.172,1.035)],.017,metal)
    add('Privacy lock',(.36,-.123,.978),(.011,.007,.012),metal)
def coffee():
    # Legs capped at Z=0, leg sockets visually touch apron.
    box('Thin dark shadow apron',(0,0,.421),(1.10,.588,.10),walnut,.061)
    box('Rounded contemporary solid top',(0,0,.496),(1.23,.68,.096),wood,.104)
    for x in [-.45,.45]:
        for y in [-.238,.238]:
            a=(x*.96,y*.94,.42);b=(x*1.13,y*1.15,.028)
            limb('Splayed wood leg',a,b,.039,.036,walnut)
            box('Floor-contact glide',(b[0],b[1],.021),(.074,.070,.042),dark,.015)
def window():
    # Sprite includes jamb/sill only. Keep wall and cutaway in their own sprites.
    for x in [-.614,0,.614]:box('Matt charcoal vertical mullion',(x,.0,1.258),(.079,.127,2.14),dark,.021)
    for z in [.204,1.165,2.265]:box('Matt charcoal horizontal traverse',(0,.0,z),(1.31,.126,.071),dark,.020)
    # Four explicit panels; opacity is deliberate for ease of scene integration.
    for x in [-.306,.306]:
        for lo,hi in [(.246,1.127),(1.204,2.227)]:
            box('Recessed glass',(x,.026,(lo+hi)/2),(.546,.047,hi-lo),glazing,.015)
        line('Vertical reflection',[(x-.18,.000,.311),(x-.18,.000,.691),(x-.172,.000,.996)],.011,highlight)
    box('Light stone sill',(0,-.009,.162),(1.44,.250,.073),cream,.020)
    box('Upper casing',(0,.009,2.322),(1.41,.143,.067),cream,.021)
    line('Casement pull',[(.075,-.071,1.055),(.084,-.107,1.055),(.077,-.109,1.136)],.011,metal)
def lamp():
    box('Rounded weighted base',(0,0,.041),(.373,.373,.082),dark,.049)
    box('Upright brushed pipe',(0,0,.715),(.050,.050,1.384),metal,.021)
    line('Lamp support',[(0,0,1.363),(0,0,1.503),(-.024,0,1.558)],.019,dark)
    # Truncated soft shade with a copper inset, separately modeled.
    bpy.ops.mesh.primitive_cone_add(vertices=40,radius1=.231,radius2=.184,depth=.249,location=(-.023,0,1.493))
    ob=bpy.context.object;ob.name='Tapered linen shade';ob.data.materials.append(canvas)
    b=ob.modifiers.new('Soft wrapped rim','BEVEL');b.width=.018;b.segments=4
    ob.modifiers.new('Soft normals','WEIGHTED_NORMAL')
    add('Warm inner reflector',(-.023,0,1.368),(.202,.202,.022),cream)
def cabinet():
    for x in [-.47,.47]:
        for y in [-.160,.160]:box('Four separate charcoal feet',(x,y,.062),(.089,.088,.124),dark,.023)
    box('Rounded oak cabinet body',(0,.0,.549),(1.14,.494,.858),wood,.075)
    box('Thin wood cap',(0,.0,1.00),(1.19,.512,.071),walnut,.041)
    for x in [-.270,.270]:
        box('Separate flat recessed cabinet panel',(x,-.248,.547),(.513,.047,.777),wood,.022)
    for x in [-.069,.069]:
        line('Rounded metal pull',[(x,-.277,.643),(x,-.307,.647),(x,-.307,.759),(x,-.277,.766)],.012,metal)
def fullwall():
    box('Reusable contemporary paint panel',(0,.046,1.064),(2.02,.136,2.128),cream,.043)
    box('Floor skirting',(0,-.036,.062),(2.0,.061,.124),walnut,.024)
    box('Soft stone trim',(0,-.001,2.117),(2.0,.128,.045),dark,.017)
def cutwall():
    box('Short independent cutaway face',(0,.046,.323),(2.02,.136,.646),cream,.035)
    box('Floor skirting',(0,-.034,.062),(2.0,.06,.124),walnut,.024)
    box('Rounded cutaway cap',(0,.043,.632),(2.0,.163,.053),cream,.020)
def pose_lights():
    light('Large soft key',(-3.6,-4.1,6.2),465,3.50,'FFF6ED')
    light('Cool ample ambient',(4.1,-.1,4.1),298,4.00,'DFEBFF')
    light('Window spill',(-.6,3.1,5.2),565,3.10,'FFF4E6')
    S.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.27

spec={
  'wood-door':(door,1.10,2.79,[1.17,.24],2.22,'swing-hinge-left -0.46m; art closed, aperture/swing mechanics not implemented'),
  'coffee-table':(coffee,.262,1.72,[1.23,.68],.544,'standalone obstacle, feet and table apron rendered; use navigation footprint based on furniture clearance'),
  'tall-window':(window,1.19,3.05,[1.44,.25],2.356,'wall-mounted glazing proxy is opaque, allocate floor clearance under sill if world model allows'),
  'floor-lamp':(lamp,.795,2.07,[.373,.373],1.62,'lamp shade visible ground footprint and pole; no baked bloom'),
  'shoe-cabinet':(cabinet,.476,1.65,[1.19,.54],1.036,'backs against wall; expose door approach anchor at front'),
  'back-wall':(fullwall,1.10,3.29,[2.02,.17],2.15,'static room boundary with skirting; trim connects on the scene grid'),
  'cutaway-wall':(cutwall,.32,2.77,[2.02,.17],.66,'same footprint as full panel, visibility alternate only'),
}
metadata={}
for name,(fn,center,scale,fp,height,usage) in spec.items():
    clear();pose_lights();fn();camera((0,0,center),28,scale)
    # Derive actual camera projection of source 3D origin; never use PNG bottom.
    from bpy_extras.object_utils import world_to_camera_view
    bpy.context.view_layer.update()
    origin=world_to_camera_view(S,S.camera,Vector((0,0,0)))
    metadata[name]={'width':304,'height':352,'pivotPx':[round(origin.x*304,2),round((1-origin.y)*352,2)],
        'modelFootprintM':fp,'modelHeightM':height,'camOrthoScale':scale,'purpose':usage}
    render(name)
(HERE/'model-reference.json').write_text(json.dumps(metadata,indent=2)+'\n')
