"""Original airport fixtures projected onto LingoTrip's 2.5D floor."""
import argparse
import json
import math
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

p = argparse.ArgumentParser()
p.add_argument("--base", type=Path, required=True)
p.add_argument("--out", type=Path, required=True)
a = p.parse_args(sys.argv[sys.argv.index("--") + 1:])
a.out.mkdir(parents=True, exist_ok=True)
helpers = {"__file__": str(a.base)}
exec(compile(a.base.read_text().split("for requested in sys.argv")[0], str(a.base), "exec"), helpers)
helpers["OUT"] = a.out
S, box, add, line, mat = (helpers[k] for k in ("S", "box", "add", "line", "mat"))
N = 560
S.render.resolution_x = S.render.resolution_y = N
S.cycles.samples = 28
marine = mat("Marine blue powder-coat", "344F65", .44)
steel = mat("Brushed bright aluminum", "B7C9C9", .37)
steel.node_tree.nodes.get("Principled BSDF").inputs["Metallic"].default_value = .26
slate = mat("Graphite roller rubber", "344653", .68)
silver = mat("Frosted airport composite", "F1EADB", .43)
ice = mat("Pale blue glass", "ACDEE6", .32)
deep = mat("Blue-black monitor", "133148", .31)
cyan = mat("Teal information panel", "499A9D", .42)
mint = mat("Backlit flight information", "C2EAD9", .36)
coral = mat("Coral luggage", "BB6D65", .49)
green = mat("Seafoam luggage", "5D9D93", .43)
ochre = mat("Ochre hard-shell suitcase", "CA9A49", .47)
walnut = mat("Warm check-in desk fascia", "B58C6B", .55)

def bag(x,y,z,w,d,h,c):
    box("Rounded travel case",(x,y,z+h/2),(w,d,h),c,.036)
    for dx in (-w*.21,0,w*.21):
        box("Raised case rib",(x+dx,y,z+h),(w*.055,d*.72,.020),c,.006)
    line("Distinct carry handle",[(x-w*.20,y,z+h),(x-w*.18,y,z+h+.068),(x+w*.16,y,z+h+.068),(x+w*.19,y,z+h)],.017,slate)
    for sign in (-1,1):
        add("Black caster",(x+sign*w*.32,y-d*.44,z+.026),(.032,.030,.029),slate)

def belt():
    box("Recessed feet and machinery",(0,0,.123),(3.29,1.24,.244),marine,.123)
    box("Rounded brushed-aluminum belt frame",(0,0,.306),(3.50,1.47,.193),steel,.096)
    box("Charcoal moving belt",(0,0,.410),(3.31,1.30,.066),slate,.033)
    for i in range(21):
        x=(i-10)*.152
        box("Visible narrow conveyor panel seam",(x,0,.448),(.017,1.158,.012),marine,.004)
    box("Raised static center island",(0,0,.492),(2.29,.545,.101),deep,.050)
    box("Slim pale trim around island",(0,0,.536),(2.25,.498,.044),steel,.022)
    bag(-1.25,.393,.449,.39,.34,.257,coral)
    bag(-.15,.433,.449,.40,.37,.235,green)
    bag(1.333,-.24,.449,.49,.37,.285,ochre)
    # Low safety stripe inset in the front face, not a separate click target.
    box("Belt safety stripe",(.87,.728,.312),(1.29,.016,.047),ochre,.005)

def trolley():
    for x in (-.265,.265):
        for y in (-.15,.15):
            add("Recessed rubber wheel",(x,y,.075),(.060,.037,.072),slate)
            box("Castor yoke",(x,y,.139),(.047,.043,.089),steel,.007)
    box("Low brushed tubular luggage platform",(0,0,.201),(.715,.43,.065),steel,.026)
    for y in (-.172,.172):
        line("Swept trolley rail",[(-.31,y,.248),(-.30,y,.829),(-.275,y,.938)],.021,steel)
    line("Jade trolley handle",[(-.275,-.18,.939),(-.318,-.14,.99),(-.318,.14,.99),(-.275,.18,.939)],.028,cyan)
    bag(.101,0,.241,.410,.316,.293,green)

def info():
    box("Powder-coated information stand foot",(0,0,.065),(.50,.36,.13),marine,.035)
    box("Twin-color aluminum upright",(0,0,.657),(.145,.145,1.187),steel,.026)
    box("Rounded baggage information screen",(0,.006,1.406),(.78,.170,.846),deep,.048)
    box("Inset teal baggage display",(0,.094,1.417),(.696,.014,.746),cyan,.006)
    # Render the suitcase pictogram at the same scale as the lesson sign.
    box("White suitcase pictogram",(0,.105,1.472),(.365,.013,.237),silver,.006)
    line("Pictogram carry handle",[(-.082,.111,1.571),(-.075,.111,1.663),(.075,.111,1.663),(.082,.111,1.571)],.018,silver)
    for x in (-.096,.096):
        box("Pictogram recessed strap",(x,.116,1.470),(.026,.009,.196),cyan,.004)
    for i,w in enumerate((.320,.253,.343)):
        box("Small sign type lines",(0,.104,1.158+i*.04),(w,.014,.012),mint,.004)

def checkin():
    box("Recessed blue service-counter kickplate",(0,0,.084),(2.09,.758,.168),marine,.034)
    box("Rounded check-in counter shell",(0,0,.571),(2.12,.787,.919),silver,.057)
    box("Warm architectural wood inset",(0,.388,.592),(1.946,.039,.633),walnut,.016)
    for i in range(18):
        box("Fine fluted timber rib",((i-8.5)*.099,.413,.592),(.063,.024,.57),walnut,.008)
    box("Cool stone counter worktop",(0,0,1.092),(2.15,.830,.115),steel,.041)
    box("Check-in display stand",(-.617,.115,1.201),(.27,.274,.102),marine,.025)
    box("Angled desktop monitor",(-.617,.114,1.435),(.528,.109,.413),deep,.033)
    box("Front screen glass",(-.617,.171,1.435),(.460,.012,.346),ice,.005)
    for i,w in enumerate((.209,.316,.224)):
        box("Passenger data placeholder",(-.623,.179,1.384+i*.052),(w,.008,.01),marine,.004)
    box("Boarding document printer",(.50,.051,1.253),(.381,.307,.208),marine,.029)
    box("Boarding pass emerging",(.50,.255,1.284),(.21,.235,.024),silver,.006)
    for i in range(5):
        box("Illustrative barcode stripe",(.437+i*.031,.309,1.299),(.010,.083,.004),deep,.001)

def camera(z,span):
    target=Vector((0,0,z))
    az,el=math.pi/4,math.asin(22/31)
    data=bpy.data.cameras.new("PEK fixture orthographic")
    obj=bpy.data.objects.new(data.name,data)
    S.collection.objects.link(obj)
    obj.location=target+8*Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
    obj.rotation_euler=(target-obj.location).to_track_quat("-Z","Y").to_euler()
    data.type="ORTHO"
    data.ortho_scale=span
    S.camera=obj
    bpy.context.view_layer.update()
    pivot=world_to_camera_view(S,obj,Vector((0,0,0)))
    return [pivot.x*N,(1-pivot.y)*N]

records={}
for id,make,z,span in [
    ("reclaim-belt",belt,.30,3.84),
    ("luggage-trolley",trolley,.43,1.51),
    ("baggage-display",info,.92,1.93),
    ("check-in-counter",checkin,.77,2.62),
]:
    helpers["clear"]()
    helpers["light"]("Reflected terminal glazing",(-3.5,-4.2,6.8),785,3.7,"FFF0DE")
    helpers["light"]("Cool reflected sky",(4.5,-.3,4.5),265,4.5,"DFEEFF")
    helpers["light"]("Pale daylight rim",(-.6,3.1,5.4),415,3.7,"FFF4DD")
    before=set(S.objects)
    make()
    bpy.context.view_layer.update()
    reflect=Matrix.Diagonal((1,-1,1,1))
    for o in set(S.objects)-before:
        o.matrix_world=reflect @ o.matrix_world
    records[id]={"pivot":camera(z,span),"world_width":span*31*math.sqrt(2)}
    helpers["render"](id)
(a.out/"projection.json").write_text(json.dumps(records,indent=2)+"\n")
