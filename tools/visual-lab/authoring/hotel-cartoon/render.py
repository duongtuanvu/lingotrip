"""Original grounded hotel fixtures for the existing 31 x 22 Phaser projection."""
import argparse
import json
import math
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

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
S.cycles.samples = 30
green = mat("Sea green performance velvet", "4D9587", .78)
mint = mat("Seafoam cushions", "8DBDB0", .76)
ink = mat("Powder coated navy steel", "304F64", .39)
gold = mat("Satin brushed brass", "BF985B", .32)
oak = mat("Warm walnut laminate", "B27C50", .53)
cream = mat("Honed warm quartz", "F6E7D2", .33)
white = mat("Ivory linens", "FFF2DA", .82)
blue = mat("Fog blue linens", "8EAABA", .75)
terracotta = mat("Terracotta accent porcelain", "C0755B", .41)
leaf = mat("Lobby rubber plant leaves", "4D7749", .59)
dark = mat("Deep recessed walnut", "734532", .64)

def sofa(d):
    for x in (-.35,.35):
        for y in (-d/2+.12,d/2-.12):
            box("Exposed brass foot",(x,y,.055),(.082,.082,.109),gold,.014)
    box("Rounded velvet base",(0,0,.22),(.98,d,.29),green,.074)
    box("Low upholstered back",(-.351,0,.545),(.255,d-.04,.52),green,.102)
    for y in (-d/2+.103,d/2-.103):
        box("Soft upholstered armrest",(.008,y,.475),(.90,.206,.35),green,.089)
    split = 2 if d>1.1 else 1
    step=(d-.43)/split
    for i in range(split):
        y=(i-(split-1)/2)*step
        box("Seat cushion with separate seam",(.087,y,.379),(.68,step-.025,.12),mint,.047)
        ob=box("Separate soft back cushion",(-.235,y,.545),(.19,step-.035,.38),mint,.065)
        ob.rotation_euler.y=-.085
    if split==2:
        ob=box("Tonal terracotta throw pillow",(-.20,-.53,.549),(.12,.29,.29),terracotta,.052)
        ob.rotation_euler.x=.30

def coffee():
    for x in (-.25,.25):
        for y in (-.265,.265):
            box("Rounded dark table leg",(x,y,.18),(.059,.059,.36),ink,.009)
    box("Brass table edge",(0,0,.369),(.718,.744,.057),gold,.024)
    box("Smooth rounded pale stone tabletop",(0,0,.407),(.72,.75,.068),cream,.031)
    box("Closed cover of a lobby guide",(.06,.08,.456),(.22,.26,.021),ink,.008)
    line("Printed line on the cover",[(.015,.022,.469),(.114,.022,.469)],.004,blue)
    add("Rounded low ceramic vessel",(-.17,-.13,.480),(.084,.073,.049),terracotta)
    add("Inset vessel mouth",(-.17,-.13,.521),(.037,.030,.010),dark)
    for dx,dy,h in [(.051,0,.107),(-.037,.018,.084),(.009,-.058,.094)]:
        line("Plant stem",[(-.17,-.13,.51),(-.17+dx,-.13+dy,.51+h)],.004,leaf)
        add("Soft oval leaf",(-.17+dx,-.13+dy,.51+h),(.044,.027,.012),leaf)

def reception():
    # Heights match the original fixtures installed on top.
    box("Recessed matte kickplate",(0,0,.073),(4.22,.895,.14),ink,.032)
    box("Rounded dark timber case",(0,0,.367),(4.27,.91,.51),dark,.052)
    for i in range(38):
        x=(i-18.5)*.107
        box("Individual curved oak fluting",(x,.448,.367),(.077,.056,.464),oak,.021)
    box("Brass detail trim",(0,.462,.155),(4.16,.018,.027),gold,.008)
    box("Full length honed quartz worktop",(0,0,.714),(4.30,.95,.095),cream,.036)
    # No tabletop props here: the interactive terminal, form and bell are separate.

def linens():
    for x in (-.35,.35):
        for y in (-.23,.23):
            add("Inset free-rolling rubber caster",(x,y,.073),(.072,.049,.071),ink)
            box("Cart caster fork",(x,y,.138),(.066,.041,.089),gold,.013)
    box("Open dark blue underframe",(0,0,.186),(.93,.62,.068),ink,.018)
    for x in (-.455,.455):
        for y in (-.268,.268):
            box("Slender stainless upright",(x,y,.374),(.043,.043,.392),gold,.007)
    box("Blue top tray",(0,0,.570),(1.03,.69,.068),ink,.019)
    for x,y,c in [(-.25,.032,white),(.19,-.038,blue)]:
        for i in range(3):
            box("Visible folded guest towel",(x,y,.624+i*.036),(.34,.32,.044),c,.015)
    line("Rounded brass cart handle",[(.46,-.247,.53),(.51,-.24,.683),(.51,.24,.683),(.46,.247,.53)],.019,gold)

def place_camera(z, span):
    target=Vector((0,0,z))
    az,el=math.pi/4,math.asin(22/31)
    data=bpy.data.cameras.new("Hotel orthographic")
    cam=bpy.data.objects.new(data.name,data)
    S.collection.objects.link(cam)
    cam.location=target+8*Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
    cam.rotation_euler=(target-cam.location).to_track_quat("-Z","Y").to_euler()
    data.type="ORTHO"
    data.ortho_scale=span
    S.camera=cam
    bpy.context.view_layer.update()
    pivot=world_to_camera_view(S,cam,Vector((0,0,0)))
    return [pivot.x*N,(1-pivot.y)*N]

data={}
for id,make,z,span,height_scale in [
    ("lobby-seats", lambda:sofa(1.88), .48, 2.30, 1.49),
    ("hotel-chair-west", lambda:sofa(.91), .44, 1.76, 1.35),
    ("hotel-coffee-table",coffee,.32,1.52,1.48),
    ("front-desk",reception,.50,4.60,1.445),
    ("linen-cart",linens,.46,1.64,1.39),
]:
    helpers["clear"]()
    helpers["light"]("Warm hotel glazing",(-3.5,-4.2,6.8),760,3.7,"FFF0D9")
    helpers["light"]("Cool sky fill",(4.5,-.3,4.5),275,4.5,"DFEEFF")
    helpers["light"]("Cream rim",(-.6,3.1,5.4),410,3.7,"FFF4DD")
    before=set(S.objects)
    make()
    for ob in set(S.objects)-before:
        ob.location.z *= height_scale
        ob.scale.z *= height_scale
    data[id]={"pivot":place_camera(z,span),"world_width":span*31*math.sqrt(2)}
    helpers["render"](id)
(a.out/"projection.json").write_text(json.dumps(data,indent=2)+"\n")
