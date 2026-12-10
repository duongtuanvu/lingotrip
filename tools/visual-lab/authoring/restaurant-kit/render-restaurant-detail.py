"""Original 3D fixtures for the LingoTrip restaurant's fixed 2.5D camera."""
import argparse
import json
import math
import sys
from pathlib import Path
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

p = argparse.ArgumentParser()
p.add_argument("--base", required=True, type=Path)
p.add_argument("--out", required=True, type=Path)
args = p.parse_args(sys.argv[sys.argv.index("--") + 1:])
source = args.base.resolve()
out = args.out.resolve()
out.mkdir(parents=True, exist_ok=True)
env = {"__file__": str(source)}
exec(compile(source.read_text().split("for requested in sys.argv")[0], str(source), "exec"), env)
env["OUT"] = out
S = env["S"]
S.cycles.samples = 40
S.render.threads = 2
N = 576
S.render.resolution_x = S.render.resolution_y = N
box, add, line, mat = (env[n] for n in ("box", "add", "line", "mat"))
oak = mat("oak", "B68960", .52)
light = mat("pale stone", "F0E1CD", .38)
foot = mat("blue steel", "2D4356", .33)
steel = mat("brushed chrome", "B6C7CF", .25)
steel.node_tree.nodes.get("Principled BSDF").inputs["Metallic"].default_value = .55
screen = mat("tinted POS glass", "274863", .22)
display = mat("luminous display green", "83CFC5", .33)
ink = mat("receipt ink", "42566D", .62)
porcelain = mat("ivory glazed ceramic", "FFF0D8", .23)
teal = mat("teapot and tea cart", "217F77", .24)
rust = mat("chili red", "A73E30", .48)
green = mat("bok choy", "477745", .53)
gold = mat("roasted dumplings", "DD9951", .53)

def cylinder(name, p, r, h, material, segments=40):
    bpy.ops.mesh.primitive_cylinder_add(vertices=segments, radius=r, depth=h, location=p)
    ob = bpy.context.object
    ob.name = name
    ob.data.materials.append(material)
    modifier = ob.modifiers.new("soft lip", "BEVEL")
    modifier.width = min(.014, h/5)
    modifier.segments = 3
    ob.modifiers.new("weighted corner normals", "WEIGHTED_NORMAL")
    return ob

def station(w, d, materials, h=.63):
    for x in (-w*.37, w*.37):
        for y in (-d*.32, d*.32):
            box("rubber floor foot", (x,y,.025), (.09,.10,.05), foot,.015)
    box("recessed plinth", (0,0,.082), (w-.15,d-.15,.1), foot,.02)
    box("rounded cabinet shell", (0,0,(h+.10)/2), (w-.035,d-.035,h-.10), materials,.042)
    box("solid worktop", (0,0,h+.025), (w,d,.075), light,.028)
    for x in (-w*.24,w*.24):
        box("flush cabinet door", (x,-d/2+.02,h*.53), (w*.43,.036,h*.65), materials,.02)
        line("brushed cabinet pull", [(x-.077,-d/2-.006,h*.67),(x+.077,-d/2-.006,h*.67)], .011, steel)
    return h+.063

def lid_bowl(x,y,z, tint, r=.12):
    cylinder("ceramic ring foot",(x,y,z+.014),r*.58,.028,tint)
    add("ceramic bowl",(x,y,z+.052),(r,r,.05),tint)
    cylinder("recessed glaze lip",(x,y,z+.089),r*.90,.016,light)

def hot_display():
    w,d=1.65,.92
    z=station(w,d,oak)
    for x in (-.716,.716):
        for y in (-.25,.27):
            box("showcase upright",(x,y,z+.14),(.032,.032,.29),steel,.011)
    # Open ends and clear-front framing keep food legible on a small screen.
    for y in (-.25,.27):
        box("showcase brushed top rail",(0,y,z+.276),(1.46,.036,.037),steel,.012)
    for i,(x,c) in enumerate(((-.49,gold),(0,green),(.49,rust))):
        box("enameled serving tray",(x,.006,z+.025),(.412,.385,.043),porcelain,.029)
        for a in (-.11,0,.11):
            for b in (-.088,.071):
                add("visible cooked food portion",(x+a,b,z+.076),(.047,.062,.053),c)
                if i == 0:
                    line("dumpling crimp", [(x+a-.026,b,z+.115),(x+a,b,z+.130),(x+a+.026,b,z+.116)], .007,light)

def tea_cart():
    z=station(1.06,.67,teal,h=.61)
    x,y=-.23,.06
    add("bulbous glazed teapot",(x,y,z+.143),(.177,.166,.142),teal)
    cylinder("teapot lid",(x,y,z+.276),.101,.019,teal)
    add("lid knob",(x,y,z+.302),(.037,.035,.029),gold)
    line("raised teapot handle",[(x-.11,y,z+.19),(x-.19,y,z+.27),(x-.32,y,z+.22),(x-.30,y,z+.104),(x-.14,y,z+.083)],.025,teal)
    line("tapered tea spout",[(x+.094,y-.002,z+.113),(x+.163,y,z+.137),(x+.21,y,z+.23),(x+.244,y,z+.264)],.024,teal)
    for x,y in ((.23,-.135),(.36,.12)):
        cylinder("porcelain saucer",(x,y,z+.012),.099,.023,porcelain)
        cylinder("thick porcelain tea cup",(x,y,z+.052),.065,.064,porcelain)
        cylinder("visible tea surface",(x,y,z+.085),.05,.008,gold)
        line("small teacup handle",[(x+.056,y,z+.07),(x+.104,y,z+.072),(x+.114,y,z+.047),(x+.057,y,z+.032)],.014,porcelain)
    line("tea cart end handle",[(.44,.22,z-.09),(.50,.22,z+.035),(.50,-.22,z+.035),(.44,-.22,z-.09)],.024,steel)

def checkout():
    z=station(1.12,.76,foot,h=.60)
    box("terminal pedestal",(.27,.075,z+.027),(.289,.263,.045),steel,.027)
    box("terminal angled post",(.27,.105,z+.112),(.091,.095,.155),foot,.024)
    box("wide POS monitor",(.25,.14,z+.206),(.409,.067,.221),foot,.024)
    box("POS dark screen",(.25,.098,z+.211),(.353,.015,.176),screen,.013)
    for i,w in enumerate((.18,.125,.202)):
        box("POS illuminated UI line",(.25,.088,z+.165+i*.047),(w,.008,.011),display,.004)
    box("receipt printer",(-.241,.025,z+.05),(.232,.210,.095),ink,.022)
    box("receipt paper",(-.24,-.06,z+.103),(.143,.138,.013),porcelain,.005)
    for y in (-.102,-.070,-.044):
        box("receipt printed line",(-.241,y,z+.111),(.098,.009,.003),ink,.001)

def rice_station():
    z=station(1.02,.65,oak,h=.60)
    x,y=-.18,.018
    cylinder("rice cooker base",(x,y,z+.103),.202,.196,steel)
    add("domed rice cooker lid",(x,y,z+.205),(.208,.207,.075),porcelain)
    line("lid grip",[(x-.071,y,z+.252),(x-.044,y,z+.305),(x+.044,y,z+.305),(x+.071,y,z+.252)],.020,foot)
    box("rice cooker status", (x,-.167,z+.095),(.124,.05,.048),screen,.014)
    for x,y in ((.205,.08),(.326,-.139)):
        lid_bowl(x,y,z,porcelain,.105)
        for i in (-.03,0,.034):
            add("white rice atop bowl",(x+i,y,z+.101),(.035,.043,.024),light)
    line("rice serving spoon",[(.02,-.20,z+.027),(.19,-.185,z+.029)],.012,steel)
    add("serving spoon bowl",(.233,-.184,z+.028),(.058,.034,.012),steel)

def camera(center, scale):
    camera_data=bpy.data.cameras.new("Orthographic")
    camera=bpy.data.objects.new("Layered restaurant camera",camera_data)
    S.collection.objects.link(camera)
    az,el=math.pi/4,math.asin(22/31)
    t=Vector((0,0,center))
    camera.location=t+7*Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
    camera.rotation_euler=(t-camera.location).to_track_quat("-Z","Y").to_euler()
    camera_data.type="ORTHO"
    camera_data.ortho_scale=scale
    S.camera=camera
    bpy.context.view_layer.update()
    root=world_to_camera_view(S,camera,Vector((0,0,0)))
    return [round(root.x*N,4),round((1-root.y)*N,4)]

items={
    "hot-food-case":(hot_display,.49,1.99,[1.65,.92]),
    "tea-kettle-cart":(tea_cart,.46,1.64,[1.06,.67]),
    "pos-and-receipt":(checkout,.45,1.62,[1.12,.76]),
    "rice-cooker-station":(rice_station,.47,1.58,[1.02,.65]),
}
manifest={}
for name,(model,center,scale,footprint) in items.items():
    env["clear"]()
    env["light"]("soft neutral key",(-3.5,-4.2,6.8),610,4.4,"FFF5EA")
    env["light"]("cool soft fill",(4.5,-.3,4.5),370,4.5,"E8F2FF")
    env["light"]("cream rim",(-.6,3.1,5.4),325,3.7,"FFF6E4")
    model()
    pivot=camera(center,scale)
    env["render"](name)
    manifest[name]={"framePx":N,"anchorPx":pivot,"displaySizePx":round(scale*31*math.sqrt(2),4),
                    "footprint":footprint,"cameraAzimuth":45,"cameraElevation":round(math.degrees(math.asin(22/31)),6)}
(out/"restaurant-detail-assets.json").write_text(json.dumps(manifest,indent=2)+"\n")
