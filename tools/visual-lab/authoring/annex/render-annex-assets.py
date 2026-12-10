"""Independent modern Beijing apartment furnishings for the Lab, not baked scenery."""
import argparse
import json
import math
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

home = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument("--base", type=Path, default=home.parent / "render-trial.py")
parser.add_argument("--out", type=Path, default=home)
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
args.out.mkdir(exist_ok=True, parents=True)
env = {"__file__": str(args.base.resolve())}
src = args.base.read_text().split("for requested in sys.argv", maxsplit=1)[0]
exec(compile(src, str(args.base), "exec"), env)
env["OUT"] = args.out
scene = env["S"]
scene.cycles.samples = 48
scene.render.threads = 2
scene.render.resolution_x = 320
scene.render.resolution_y = 320
box, add, line, mat = (env[key] for key in ("box", "add", "line", "mat"))
oak = mat("warm oak", "C49C76", .61)
seal = mat("rubber feet and hardware", "3F4D50", .49)
linen = mat("washed cream linen", "F0E9D8", .78)
moss = mat("green woven fabric", "698682", .74)
clay = mat("rust topstitch detail", "A96655", .73)
porcelain = mat("warm porcelain", "E6E6D9", .30)
water = mat("bath basin inset", "85A7A6", .31)
steel = mat("satin chrome", "A8B6B6", .28)
cabinet = mat("matte sage cabinet", "728882", .64)
glass = mat("dark ceramic glass", "293839", .24)
tile = mat("warm limestone worktop", "D8D9C9", .50)

def bed():
    for x in [-.73, .73]:
        for y in [-.75, .82]:
            box("grounded oak side leg", (x, y, .105), (.16, .15, .21), oak, .036)
    box("bedside oak platform", (0, 0, .272), (1.92, 2.21, .24), oak, .081)
    box("rounded oak headboard", (0, .99, .665), (1.98, .18, 1.06), oak, .078)
    box("upholstered headboard inset", (0, .887, .823), (1.78, .052, .58), moss, .098)
    box("comfortable mattress", (0, -.035, .454), (1.77, 2.04, .20), linen, .082)
    for x in [-.43, .43]:
        add("stuffed sleeping pillow", (x, .596, .625), (.375, .244, .097), linen, (.11, .01, .04*x))
    box("folded bedcover", (0, -.289, .571), (1.75, 1.435, .115), moss, .079)
    box("folded terracotta throw", (0, -.731, .640), (1.745, .455, .051), clay, .027)
    for x in [-.69, .67]:
        line("textile stitching", [(x, -.933, .666), (x+.01, -.775, .669), (x, -.61, .668)], .006, linen)

def kitchen():
    for x in [-1.24, -.39, .39, 1.24]:
        for y in [-.28, .29]:
            box("raised cabinet leg", (x, y, .052), (.115, .10, .104), seal, .018)
    box("bank of floor cabinets", (0, 0, .465), (2.85, .75, .75), cabinet, .047)
    box("stone counter", (0, -.018, .891), (2.92, .81, .112), tile, .045)
    for x in [-.966, 0, .966]:
        box("separate cabinet front", (x, -.383, .39), (.916, .048, .55), cabinet, .031)
        line("oak finger pull", [(x-.22, -.422, .603), (x+.22, -.422, .603)], .023, oak)
    box("flush induction glass", (-.81, -.024, .955), (.84, .48, .024), glass, .039)
    for x in [-1.002, -.63]:
        for r in [.105, .122]:
            line("induction ring", [(x+r*math.cos(a*math.tau/16), -.025+r*math.sin(a*math.tau/16), .97) for a in range(17)], .007, steel)
    box("stainless sink perimeter", (.81, -.044, .956), (.74, .50, .044), steel, .055)
    box("recessed sink bowl read", (.81, -.045, .98), (.609, .39, .015), water, .061)
    line("swan neck kitchen tap", [(.82, .234, .949), (.82,.228,1.222), (.82,.077,1.265), (.82,.024,1.21)], .027, steel)
    box("solid limestone backsplash", (0,.374,1.028),(2.86,.064,.226),tile,.019)
    for y in [.067, .135]:
        line("stone backsplash edge", [(-1.38, .359, 1+y), (1.38, .359, 1+y)], .021, tile)

def vanity():
    for x in [-.38, .38]:
        for y in [-.18, .18]:
            box("vanity foot", (x,y,.072), (.10,.10,.144), oak, .026)
    box("oak vanity cabinet", (0, 0, .455), (1.06, .58, .636), oak, .064)
    for x in [-.247,.247]:
        box("separate bathroom drawer face", (x,-.291,.45), (.477,.056,.47), cabinet, .047)
        line("recessed drawer handle", [(x-.115,-.33,.57),(x+.118,-.33,.57)], .013, seal)
    box("porcelain sink lip", (0,-.017,.822), (1.106,.629,.11), porcelain, .083)
    add("recessed colored wash basin", (0,-.047,.886), (.401,.215,.018), water)
    add("chrome drain", (0,-.073,.902), (.048,.048,.008), steel)
    line("short vanity tap", [(0,.224,.85),(0,.223,1.051),(0,.087,1.081),(0,.034,1.037)], .027, steel)

def toilet():
    box("ground-contact toilet pedestal", (0,-.015,.164), (.45,.605,.328), porcelain,.09)
    add("oval ceramic toilet bowl", (0,-.069,.353), (.302,.398,.176), porcelain)
    add("seat ring shape", (0,-.08,.483), (.303,.39,.048), linen)
    add("seat opening", (0,-.09,.528), (.228,.289,.008), water)
    box("compact flush tank", (0,.306,.666), (.56,.275,.42), porcelain,.083)
    box("dual flush control", (0,.31,.879), (.095,.089,.026), steel, .012)

def camera(center, scale):
    camera = bpy.data.objects.new("Annex Lab 45/30", bpy.data.cameras.new("Orthographic"))
    scene.collection.objects.link(camera)
    a, e = math.radians(45), math.radians(30)
    target = Vector((0,0,center))
    camera.location = target + 7 * Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))
    camera.rotation_euler=(target-camera.location).to_track_quat("-Z","Y").to_euler()
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = scale
    scene.camera = camera
    bpy.context.view_layer.update()
    p = world_to_camera_view(scene, camera, Vector((0,0,0)))
    return [round(p.x*320,4), round((1-p.y)*320,4)]

spec = {
    "annex-bed": (bed,.50,3.35,2.00,2.22,1.20),
    "annex-induction-kitchen": (kitchen,.57,3.18,2.94,.86,1.30),
    "annex-vanity": (vanity,.53,1.80,1.12,.66,1.10),
    "annex-toilet": (toilet,.42,1.48,.62,.94,.91),
}
metadata = {}
for name, (model, center, scale, width, depth, height) in spec.items():
    env["clear"]()
    env["light"]("Window diffusion", (-3.6,-4.1,6.2),446,4.1,"FFF4EA")
    env["light"]("Soft fill",(4.1,-.1,4.1),268,4.4,"E3F0FF")
    env["light"]("Warm edge",(-.6,3.1,5.2),490,3,"FFF4E6")
    model()
    pivot = camera(center, scale)
    objects = [obj for obj in scene.objects if obj.type == "MESH"]
    min_z = min((o.matrix_world @ Vector(c)).z for o in objects for c in o.bound_box)
    assert abs(min_z) < 1e-5, (name,min_z)
    env["render"](name)
    metadata[name] = {
        "framePx":[320,320], "anchorPx":pivot, "projection":{"azimuth":45,"elevation":30},
        "orthographicScale":scale, "widthM":width, "depthM":depth,"heightM":height,"minModelZM":min_z,
        "artHeightLabPx":round(scale*32*math.sqrt(2),4),
    }
(args.out / "annex-render-reference.json").write_text(json.dumps(metadata,indent=2)+"\n")
