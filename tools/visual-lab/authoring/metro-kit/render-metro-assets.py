"""Original Beijing-inspired station props. No operator branding or live data."""
import argparse
import json
import math
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

here = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument("--base", type=Path, default=here.parent / "render-trial.py")
parser.add_argument("--font", type=Path, required=True)
parser.add_argument("--out", type=Path, default=here)
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
args.out.mkdir(exist_ok=True, parents=True)
base = args.base.resolve()
env = {"__file__": str(base)}
definitions = base.read_text().split("for requested in sys.argv", maxsplit=1)[0]
exec(compile(definitions, str(base), "exec"), env)
env["OUT"] = args.out
scene = env["S"]
scene.render.resolution_x = scene.render.resolution_y = 384
scene.render.threads = 2
scene.cycles.samples = 56
box, add, line, material = (env[n] for n in ("box", "add", "line", "mat"))
graphite = material("fine powder coated navy", "293A43", .59)
steel = material("satin stainless steel", "ACB9BC", .34)
ivory = material("acrylic porcelain white", "E5EBE5", .52)
teal = material("muted transit teal", "146565", .48)
screen = material("softly lit glass display", "B3D6D8", .43)
lamp = material("mint status glass", "7ACEAF", .41)
warning = material("warm tactile warning", "EAB95B", .81)
edge_yellow = material("warm painted safety line", "C99732", .74)
floor = material("non slip limestone", "B5C0C0", .75)
floor2 = material("low contrast gray tactile tile", "A5B3B3", .78)
railface = material("rough concrete edge", "747F86", .78)
gate_panel = material("translucent-looking polycarbonate safety flap", "78ACA6", .50)
cn = bpy.data.fonts.load(str(args.font.resolve()))

def text_at(label, x, y, z, width, height, mat=ivory):
    c = bpy.data.curves.new("sculpted sign lettering", "FONT")
    c.body = label
    c.font = cn
    c.align_x = "CENTER"
    c.align_y = "CENTER"
    c.size = 1
    c.resolution_u = 12
    ob = bpy.data.objects.new(label, c)
    scene.collection.objects.link(ob)
    bpy.context.view_layer.update()
    w, h, _ = ob.dimensions
    assert w > 0 and h > 0, label
    scale = min(width / w, height / h)
    ob.scale = (scale, scale, scale)
    ob.rotation_euler.x = math.pi/2
    ob.location = (x,y,z)
    c.materials.append(mat)

def ticket_kiosk():
    # Passenger side is -Y in authored geometry. All dimensions in metres.
    box("grounded plinth", (0,.026,.063), (.80,.64,.126), graphite,.051)
    box("rear metal shell", (0,.061,.971), (.75,.49,1.76), steel,.110)
    box("rounded service front", (0,-.161,.974), (.68,.245,1.74), ivory,.085)
    box("teal service head", (0,-.270,1.619), (.61,.055,.328), teal,.054)
    text_at("购票",0,-.300,1.672,.43,.134)
    text_at("Tickets",0,-.300,1.543,.38,.061)
    box("black display frame", (0,-.285,1.312), (.558,.047,.320), graphite,.031)
    box("recessed glass touchscreen", (0,-.311,1.316), (.495,.018,.254), screen,.024)
    for index,x in enumerate([-.151,.0,.151]):
        box("large abstract touch tile",(x,-.321,1.316),(.107,.005,.107),teal if index==1 else ivory,.013)
    box("tap reader bezel", (.177,-.303,.991), (.212,.039,.115), graphite,.022)
    box("reader mint strip", (.177,-.325,1.018), (.129,.006,.024), lamp,.010)
    box("ticket collection recess", (-.053,-.314,.744), (.371,.041,.162), graphite,.032)
    box("collection ledge", (-.053,-.297,.680), (.355,.089,.034), steel,.014)
    line("single panel seam",[(-.267,-.282,.443),(.0,-.283,.443),(.267,-.282,.443)],.006,steel)
    box("side indicator reveal",(.376,-.04,1.475),(.021,.194,.037),lamp,.010)

def transit_gate():
    # One gate pedestal with a reader and one visibly closed paddle. Pairing and
    # opening is deliberately left to an independently authored simulation.
    box("anchored metal foot", (0,0,.054), (.49,1.34,.108), graphite,.048)
    box("brushed gate pedestal", (0,.01,.502), (.425,1.24,.846), steel,.122)
    box("soft arched cap", (0,.015,.943), (.46,1.27,.148), graphite,.068)
    box("validation panel", (0,-.387,1.023), (.307,.385,.030), teal,.047)
    box("visible reader", (0,-.433,1.045), (.186,.153,.023), screen,.024)
    line("reader check mark",[(-.047,-.464,1.059),(-.014,-.495,1.059),(.046,-.415,1.059)],.009,teal)
    box("top mint strip", (0,-.607,1.008), (.184,.048,.024), lamp,.012)
    box("passenger direction bezel", (0,-.622,.724), (.224,.041,.176), graphite,.038)
    line("passenger arrow",[(0,-.647,.658),(0,-.651,.777)],.010,lamp)
    line("passenger arrowhead",[(-.038,-.650,.744),(0,-.650,.785),(.039,-.650,.744)],.010,lamp)
    box("paddle mounting hinge",(.228,.095,.579),(.065,.145,.309),graphite,.030)
    box("rounded closed paddle",(.487,.093,.579),(.465,.081,.370),gate_panel,.053)
    box("paddle contrasting edge",(.706,.091,.579),(.026,.082,.317),teal,.019)

def platform_edge():
    # Tile length and pitch are tileable. The platform asset is not itself a
    # collision object; the track-side stop line is measured separately.
    box("platform concrete module", (0,0,.057), (2.40,1.18,.114), railface,.028)
    box("platform interior floor", (0,.086,.119), (2.40,.997,.045), floor,.014)
    box("platform nosing cap", (0,-.488,.129), (2.40,.194,.057), floor2,.019)
    box("glazed warning strip", (0,-.247,.151), (2.40,.303,.023), warning,.008)
    box("thin continuous no-step paint", (0,-.439,.161), (2.40,.045,.019), edge_yellow,.005)
    for i in range(16):
        x=-1.125+i*.15
        for y in [-.333,-.248,-.163]:
            add("rounded tactile blister",(x,y,.168),(.023,.022,.013),warning)
    for x in [-.60,.0,.60]:
        line("expansion joint",[(x,-.086,.142),(x,.574,.142)],.003,railface)

def wayfinding_sign():
    box("grounded post shoe", (0,.008,.048),(.44,.43,.096),graphite,.052)
    box("slender aluminum post", (0,.04,1.271),(.13,.13,2.455),steel,.030)
    box("post end cap", (0,.067,2.489),(.161,.162,.264),graphite,.025)
    box("rounded wayfinding panel", (.474,.035,2.466),(1.578,.136,.486),graphite,.064)
    box("teal passenger face", (.474,-.036,2.467),(1.521,.038,.438),teal,.049)
    text_at("站台",.33,-.057,2.553,.55,.187)
    text_at("Platforms",.33,-.057,2.385,.72,.086)
    line("right direction shaft",[(.815,-.060,2.469),(1.091,-.060,2.469)],.020,ivory)
    line("right direction tip",[(1.014,-.060,2.550),(1.097,-.060,2.469),(1.014,-.060,2.387)],.020,ivory)

def frame(center, scale):
    camera = bpy.data.objects.new("Lab 45/30 orthographic", bpy.data.cameras.new("Orthographic"))
    scene.collection.objects.link(camera)
    a, e = math.radians(45), math.radians(30)
    target = Vector((0,0,center))
    camera.location = target + 7 * Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))
    camera.rotation_euler=(target-camera.location).to_track_quat("-Z","Y").to_euler()
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = scale
    scene.camera = camera
    bpy.context.view_layer.update()
    root = world_to_camera_view(scene,camera,Vector((0,0,0)))
    return [round(root.x*384,4),round((1-root.y)*384,4)]

spec = {
    "metro-ticket-kiosk": (ticket_kiosk,.86,2.18,
        {"left":-.40,"right":.40,"top":-.35,"bottom":.34}, {"x":0,"y":.99}),
    "metro-transit-gate": (transit_gate,.53,1.92,
        {"left":-.245,"right":.72,"top":-.67,"bottom":.67}, {"x":0,"y":1.05}),
    "metro-platform-edge": (platform_edge,.09,2.94,None,None),
    "metro-wayfinding-post": (wayfinding_sign,1.27,3.10,
        {"left":-.22,"right":.22,"top":-.215,"bottom":.215}, None),
}
meta = {}
for name,(model,center,scale,collision,approach) in spec.items():
    env["clear"]()
    env["light"]("Airport daylight key",(-3.6,-4.1,6.2),478,4.1,"FFF4EA")
    env["light"]("Cool station skylight",(4.1,-.1,4.1),284,4.4,"E3F0FF")
    env["light"]("Soft perimeter rim",(-.6,3.1,5.2),430,3.0,"FFF4E6")
    model()
    pivot = frame(center,scale)
    points = [ob.matrix_world @ Vector(c) for ob in scene.objects if ob.type == "MESH" for c in ob.bound_box]
    lo = min(p.z for p in points)
    assert abs(lo)<1e-5,(name,lo)
    env["render"](name)
    meta[name]={"framePx":[384,384],"anchorPx":pivot,"camera":{"azimuth":45,"elevation":30},
        "orthoScaleM":scale,"artHeightLabPx":round(scale*32*math.sqrt(2),4),"minGroundZM":lo,
        "collisionWorldM":collision,"preferredApproachWorldM":approach,
        "shapeAABBWorldM":{"left":round(min(p.x for p in points),4),"right":round(max(p.x for p in points),4),
            "top":round(-max(p.y for p in points),4),"bottom":round(-min(p.y for p in points),4),
            "height":round(max(p.z for p in points),4)}}
meta["metro-wayfinding-post"]["overheadPlateMinClearanceM"] = 2.223
meta["metro-platform-edge"]["platformGeometryWorldM"] = {
    "repeatAlongX": 2.4, "depth": 1.18,
    "trackSide": "+Y", "warningLineY": .439,
    "recommendedNoWalkFromY": .40,
}
(args.out/"metro-render-reference.json").write_text(json.dumps(meta,indent=2)+"\n")
