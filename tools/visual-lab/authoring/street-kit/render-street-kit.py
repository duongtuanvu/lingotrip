"""Standalone procedural street objects; reuse original trial primitives."""
from pathlib import Path
import json
from bpy_extras.object_utils import world_to_camera_view  # executed by Blender
HERE=Path(__file__).resolve().parent
source=(HERE.parent/'render-trial.py').read_text().split('for requested in sys.argv')[0]
exec(compile(source,'render-trial-primitives','exec'))
OUT=HERE
S.cycles.samples=40
S.render.resolution_x=304
S.render.resolution_y=352
stone=mat('Honed limestone','BFC7C7',.64)
concrete=mat('Soft pale paving','BBC3C2',.76)
asphalt=mat('Warm charcoal road','535F64',.77)
paint=mat('Traffic-rated lines','DFE3D7',.76)
blue=mat('Satin glass blue proxy','496A79',.23)
reflected=mat('Muted glazing highlight','7795A1',.28)
slate=mat('Slate anodised mullions','415760',.39)
satin=mat('Brushed socket steel','A0AAB0',.37)
oak=mat('European oak slats','A88367',.55)
deepwood=mat('Matte bench walnut','745B51',.65)
wall=mat('Ivory façade','DFDDD2',.73)
brass=mat('Aged muted brass','A49A80',.33)
terracotta=mat('Ceramic accent','B8816F',.66)
plant1=mat('Sage green foliage','6D8574',.76)
plant2=mat('Moss green foliage','819480',.83)
soil=mat('Hydrated soil','5C5147',.88)

def glass_panel(x,z,w,h,name='Glazing'):
    box(name,(x,-.072,z),(w,.046,h),blue,.017)
    # Purposeful low-glare material marks, not signage or pseudo-text.
    line('Muted vertical glass reflection',[(x-w*.21,-.097,z-h*.32),(x-w*.21,-.097,z-h*.14),(x-w*.20,-.097,z+h*.22)],.010,reflected)

def entry():
    # Portal opening physical width ≈1.56; facade front is -Y.
    for x in [-.86,0,.86]:
        box('Grounded aluminium jamb',(x,0,1.24),(.088,.235,2.48),slate,.024)
    for z in [.055,2.47]:
        box('Long entry sill or head',(0,0,z),(1.80,.29,.088),stone,.024)
    for x in [-.43,.43]:glass_panel(x,1.245,.769,2.34,'Soft blue mullioned door')
    for x in [-.14,.14]:
        line('Entry pull tube',[(x,-.112,.904),(x,-.156,.921),(x,-.156,1.193),(x,-.112,1.21)],.022,satin)
    box('Short anchor stone fascia',(0,.019,2.605),(2.12,.259,.171),wall,.032)
    box('Contemporary rain canopy',(0,-.257,2.556),(2.14,.735,.112),slate,.051)
    # Front threshold is a real floor-contact plinth, not a full ground sheet.
    box('Entry stone threshold',(0,-.114,.035),(1.79,.41,.07),stone,.026)

def cafe():
    # A modular café storefront, not a colored room/background.
    for x in [-1.16,1.16]:box('Rounded storefront edge',(x,.02,1.28),(.147,.242,2.56),wall,.032)
    box('Top storefront beam',(0,.02,2.60),(2.48,.27,.15),wall,.042)
    box('Hanging charcoal café canopy',(0,-.229,2.42),(2.53,.65,.101),slate,.053)
    for x in [-.795,-.227,.55,1.11]:
        box('Deep mullion',(x,.005,1.168),(.070,.16,2.208),slate,.020)
    box('Metal head rail',(0,-.015,2.25),(2.32,.168,.084),slate,.022)
    box('Window oak shelf',(-.513,-.113,.715),(1.19,.296,.096),oak,.033)
    box('Base oak frontage',(-.49,.005,.354),(1.268,.137,.708),oak,.032)
    for x in [-1.05+i*.111 for i in range(11)]:
        line('Refined vertical oak seam',[(x,-.067,.056),(x,-.068,.35),(x,-.068,.653)],.004,deepwood)
    for x in [-.923,-.51,-.096]:glass_panel(x,1.464,.389,1.434,'Cafe glazing panel')
    glass_panel(.568,1.13,1.01,2.14,'Café door')
    line('Rounded café pull',[(.784,-.093,.841),(.786,-.153,.871),(.786,-.152,1.079),(.786,-.095,1.113)],.020,brass)
    box('Low entry sill',(.584,-.064,.028),(1.07,.224,.056),stone,.021)
    # Abstract cafe icon: cup and saucer, no generated text.
    box('Projecting café sign plaque',(-.717,-.34,2.149),(.322,.082,.32),terracotta,.048)
    box('Cup mark',(-.729,-.385,2.14),(.139,.021,.103),wall,.026)
    line('Cup handle',[(-.67,-.403,2.169),(-.642,-.403,2.169),(-.639,-.403,2.13),(-.668,-.403,2.128)],.008,wall)
    line('Cup saucer',[(-.819,-.403,2.066),(-.74,-.404,2.065),(-.646,-.403,2.066)],.008,wall)

def planter():
    box('Satin concrete lower planter',(0,0,.173),(.79,.545,.346),stone,.059)
    box('Raised bevel lip',(0,0,.359),(.829,.578,.105),stone,.031)
    box('Inset moist soil',(0,0,.418),(.725,.47,.031),soil,.021)
    for i,(x,y,z,sy) in enumerate([(-.24,.091,.55,.145),(-.14,-.095,.54,.12),(.025,.091,.606,.16),(.146,-.08,.561,.137),(.286,.013,.516,.106),(-.303,-.022,.517,.105)]):
        add('Clipped leaf volume',(x,y,z),(.155,sy,.159),plant1 if i%2 else plant2)
    for x,y in [(-.18,-.148),(.16,-.143),(.02,.162),(.22,.083)]:
        for a in (-.32,0,.32):
            add('Individual foliage blade',(x+a*.067,y,.492+abs(a)*.1),(.025,.038,.091),plant2 if a<0 else plant1,(a,a/2,0))

def curb():
    box('Continuous stone curb',(0,0,.078),(1.53,.205,.156),stone,.031)
    for x in [-.386,.385]:
        line('Curb module butt joint',[(x,-.105,.041),(x,-.103,.125),(x,-.049,.157),(x,.097,.157)],.004,slate)

def paver():
    # Dimensioned same-footprint repeating tile; packed independently.
    box('One square paving tile',(0,0,.022),(.996,.996,.044),concrete,.012)
    for x,y in [(-.22,-.313),(.25,.121),(-.386,.358)]:
        add('Fine embedded aggregate',(x,y,.043),(.021,.013,.002),stone)

def crossing():
    # Alpha outside each stripe. This contains no pavement-colored quad.
    for y in [-.37,-.12,.13,.38]:
        box('Broad crosswalk strip',(0,y,.006),(1.21,.114,.012),paint,.008)

def rack():
    for x in [-.425,0,.425]:
        # Inverted-U modern rack; tubular ends at foot plates z=0.
        line('Powder-coated bicycle staple',[(x,-.219,.05),(x,-.219,.61),(x,-.15,.784),(x,0,.829),(x,.151,.784),(x,.221,.61),(x,.221,.05)],.037,slate)
        for y in [-.219,.221]:
            box('Frame floor bolt plate',(x,y,.023),(.132,.121,.046),satin,.021)
            for bx in [-.039,.039]:
                add('Plate bolt',(x+bx,y,.049),(.013,.013,.009),satin)

def lighting():
    light('Wide window key',(-3.6,-4.1,6.2),465,3.5,'FFF6ED')
    light('City blue soft fill',(4.1,-.1,4.1),298,4,'DFEBFF')
    light('Soft window rim',(-.6,3.1,5.2),565,3.1,'FFF4E6')
    S.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.27

spec={
'glass-lobby-entrance':(entry,1.32,3.43,[2.14,.41],2.69,'south-facing facade; frame and closed door layers only, portal logic belongs to the world'),
'cafe-frontage':(cafe,1.295,3.93,[2.53,.29],2.68,'south-facing frontage; no interior opaque ground or full backdrop'),
'planter':(planter,.34,1.31,[.829,.578],.79,'actor obstacle candidate, planted flora layered independently in source'),
'curb-module':(curb,.078,1.77,[1.53,.205],.156,'repeat on sidewalk edge; elevation difference belongs to walkable geometry'),
'paving-tile':(paver,.022,1.64,[.996,.996],.044,'optional square visual tile; use geometric tiles if projection differs'),
'crossing-markings':(crossing,.007,1.90,[1.21,.864],.012,'transparent gaps; overlay only, not an obstacle'),
'bicycle-rack':(rack,.399,1.74,[.982,.561],.866,'integrate at edge of furnishing strip, not across sidewalk'),
}
metadata={}
for name,(fn,center,scale,fp,height,usage) in spec.items():
    clear();lighting();fn();camera((0,0,center),28,scale);bpy.context.view_layer.update()
    p=world_to_camera_view(S,S.camera,Vector((0,0,0)))
    metadata[name]={'width':304,'height':352,'pivotPx':[round(p.x*304,2),round((1-p.y)*352,2)],'camOrthoScale':scale,'modelFootprintM':fp,'modelHeightM':height,'purpose':usage}
    render(name)
(HERE/'model-reference.json').write_text(json.dumps(metadata,indent=2)+'\n')
