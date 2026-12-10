"""Original London café fixtures projected onto LingoTrip's 2.5D floor."""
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
green=mat("Deep bottle-green glazed ceramic","4D7463",.45)
green2=mat("Sage tile variant","678B73",.46)
oak=mat("Honed honey oak countertop","C6A27D",.52)
dark=mat("Matte charcoal machine","354446",.42)
steel=mat("Brushed stainless coffee machine","CAD1C9",.36)
brass=mat("Warm satin brass","BF9D70",.36)
cream=mat("Cream glazed porcelain","FFF1D8",.36)
kraft=mat("Recycled kraft packaging","C89C65",.76)
coffee=mat("Espresso and pastries","765437",.70)
pastry=mat("Baked laminated pastry","C98335",.58)
gold=mat("Golden pastry ridges","DAA148",.62)
blue=mat("Reflected daylight in glass","B1D5D0",.36)
dark_green=mat("Opaque emerald paper cup","668678",.63)

def cone(name,p,r1,r2,h,m):
    bpy.ops.mesh.primitive_cone_add(vertices=40,radius1=r1,radius2=r2,depth=h,location=p)
    ob=bpy.context.object
    ob.name=name
    ob.data.materials.append(m)
    mod=ob.modifiers.new("Soft rim","BEVEL")
    mod.width=min(.009,h*.13)
    mod.segments=3
    ob.modifiers.new("Face normals","WEIGHTED_NORMAL")
    return ob

def base(w,d,h,finish=green):
    box("Recessed frame based on original floor footprint",(0,0,.095),(w-.08,d-.08,.19),dark,.022)
    box("Rounded café cabinet",(0,0,h*.48),(w-.03,d-.025,h*.90),finish,.031)
    for i in range(round(w/.13)-1):
        x=(i-(round(w/.13)-2)/2)*.13
        for j in range(4):
            box("Separate hand-glazed tile",(x,d*.489,.24+j*.137),(.118,.024,.121),finish if (i+j)%3 else green2,.009)
    box("Honed wood counter worktop",(0,0,h),(w,d,.112),oak,.032)
    box("Slim brass edge strip",(0,d/2-.002,h-.08),(w-.072,.022,.027),brass,.008)
    return h+.058

def mug(x,y,z,s=.10):
    cone("Mug body",(x,y,z+.07),s*.84,s,.14,cream)
    cone("Visible dark espresso",(x,y,z+.143),s*.79,s*.84,.018,coffee)
    line("Cup handle",[(x+s*.74,y,z+.124),(x+s*1.45,y,z+.13),(x+s*1.49,y,z+.060),(x+s*.78,y,z+.044)],.017,cream)

def espresso():
    z=base(2.8,1.0,.81)
    box("Rubber coffee bar mat",(-.40,0,z+.015),(1.48,.71,.03),dark,.013)
    box("Brushed retro three-group machine",(-.43,-.064,z+.294),(1.405,.54,.534),steel,.058)
    box("Graphite brew face",(-.43,.208,z+.272),(1.262,.037,.31),dark,.013)
    box("Mirror-finish detail band",(-.43,.235,z+.397),(1.215,.022,.038),brass,.007)
    box("Slotted drip deck",(-.43,.249,z+.058),(1.282,.318,.034),steel,.011)
    for i in range(11):
        box("Drip tray narrow slot",(-.997+i*.112,.248,z+.078),(.029,.26,.004),dark,.001)
    for x in (-.78,-.32):
        cone("Brew group brass ring",(x,.257,z+.178),.062,.067,.061,brass)
        line("Steam arm",[(x+.09,.233,z+.355),(x+.144,.284,z+.254),(x+.154,.31,z+.161)],.019,steel)
        mug(x,.264,z+.077,.058)
    box("Dark bean grinder",(.62,-.02,z+.172),(.29,.38,.344),dark,.031)
    cone("Clear-looking hopper",(.62,-.02,z+.484),.095,.165,.262,blue)
    cone("Roasted beans visible under grinder cap",(.62,-.02,z+.59),.136,.14,.031,coffee)
    cone("Grinder round lid",(.62,-.02,z+.619),.165,.163,.021,dark)
    for x in (.86,1.15):
        mug(x,-.086,z,.080)

def takeaway():
    z=base(2.4,1.0,.81)
    box("Farewell island black cup tray",(-.53,-.075,z+.023),(1.10,.574,.046),dark,.019)
    for x,y,s,c in [(-.86,.076,.102,cream),(-.55,.067,.122,kraft),(-.24,.087,.148,dark_green),(-.36,-.218,.085,kraft)]:
        height=.25+s*.9
        cone("Tapered takeaway cup",(x,y,z+height/2),s*.71,s,height,c)
        cone("Stacked black takeaway lid",(x,y,z+height+.016),s*1.07,s*1.04,.035,dark)
        if c==cream:
            cone("Textured kraft sleeve",(x,y,z+.16),s*.85,s*.92,.090,kraft)
    box("Two cup carry tray",(.45,-.091,z+.054),(.54,.41,.108),kraft,.042)
    for x in (.33,.58):
        cone("Moulded cup holder", (x,-.09,z+.11),.094,.090,.022,coffee)
    box("Tucked service napkins",(.91,.151,z+.026),(.36,.328,.052),cream,.012)
    for i in range(3):
        box("Individual folded napkin edge",(.907,.259-i*.052,z+.056),(.32,.021,.01),cream,.003)

def crescent(x,y,z):
    for i in range(8):
        a=-1.05+i*.3
        b=add("Rounded croissant lobe",(x+math.sin(a)*.128,y+math.cos(a)*.091,z+.042),(.063,.051,.056),pastry)
        b.rotation_euler.z=-a
        add("Golden laminated ridge",(x+math.sin(a)*.147,y+math.cos(a)*.101,z+.073),(.022,.048,.023),gold)

def pastries():
    box("Low smoked-brass case footing",(0,0,.074),(1.29,.73,.144),dark,.022)
    box("Rounded sage cabinet",(0,0,.438),(1.369,.812,.636),green,.036)
    box("Slim timber worktop",(0,0,.776),(1.38,.82,.09),oak,.023)
    for x in (-.630,.630):
        for y in (-.352,.349):
            box("Slender glass support",(x,y,1.008),(.028,.026,.390),brass,.006)
        box("Pale side glass reflective bartop",(x,0,1.196),(.028,.71,.030),blue,.006)
    for y in (-.35,.350):
        box("Clear display frame shallow rail",(0,y,1.196),(1.288,.027,.026),brass,.006)
    box("Matte display tray",(0,.09,.843),(1.15,.42,.043),dark,.017)
    for x in (-.395,0,.395):
        crescent(x,.066,.868)
    for x in (-.47,.33):
        box("Short angled display card",(x,.30,.871),(.166,.046,.069),cream,.01)

def camera(z,span):
    target=Vector((0,0,z))
    az,el=math.pi/4,math.asin(22/31)
    data=bpy.data.cameras.new("London café fixture orthographic")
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
    ("cafe-espresso-bar",espresso,.74,3.4),
    ("takeaway-cups",takeaway,.62,2.89),
    ("cafe-pastry-case",pastries,.66,2.22),
]:
    helpers["clear"]()
    helpers["light"]("Overcast shop window",(-3.5,-4.2,6.8),780,3.7,"FFF1D9")
    helpers["light"]("Blue London sky fill",(4.5,-.3,4.5),275,4.5,"DFEEFF")
    helpers["light"]("Warm timber bounce",(-.6,3.1,5.4),405,3.7,"FFF4DD")
    before=set(S.objects)
    make()
    bpy.context.view_layer.update()
    reflect=Matrix.Diagonal((1,-1,1,1))
    for o in set(S.objects)-before:
        o.matrix_world=reflect @ o.matrix_world
    records[id]={"pivot":camera(z,span),"world_width":span*31*math.sqrt(2)}
    helpers["render"](id)
(a.out/"projection.json").write_text(json.dumps(records,indent=2)+"\n")
