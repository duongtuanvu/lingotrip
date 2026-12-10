"""Original character study: contemporary café uniform and rounded low bun."""
import json
from pathlib import Path
import runpy
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

here = Path(__file__).resolve().parent
source = here.parent / "render-trial.py"
argv = sys.argv
try:
    sys.argv = [str(source), "--"]  # Original rig and lights only; no base renders.
    base = runpy.run_path(str(source))
finally:
    sys.argv = argv
scene = base["S"]
add, box, line, mat = (base[key] for key in ("add", "box", "line", "mat"))
base["light"]("Large window key", (-3.6, -4.1, 6.2), 446, 4.1, "FFF4EA")
base["light"]("Ambient fill", (4.1, -.1, 4.1), 268, 4.4, "E3F0FF")
base["light"]("Soft top rim", (-.6, 3.1, 5.2), 490, 3.0, "FFF4E6")
base["actor"]("female")
base["camera"]((0,0,.98), 28, 2.62)

ivory = mat("Warm ivory · woven café shirt", "F0DDD2", .72)
shirt_collar = mat("Off-white pressed fold", "FFF4EB", .69)
apron = mat("Apron · slate jade washed canvas", "427371", .81)
apron_trim = mat("Pocket edge · muted green", "5E9291", .8)
stitch = mat("Warm tone stitch", "A4B7A7", .82)
leather = mat("Cognac apron straps", "7C5541", .68)
brass = mat("Apron hardware", "C7A673", .39)
nameplate = mat("Generic bakery badge · nickel", "CDCBCD", .48)
hair = mat("Original chocolate hair", "4D2C29", .42)
ripple = mat("Warm bun highlight", "694037", .44)

remove = {"tied bob", "side-swept tied hair", "braided taper", "small tie",
          "brushed blazer buttons", "raised jacket edge", "blazer lapel", "pocket welt"}
for part in list(scene.objects):
    n = part.name.split(".")[0]
    if n in remove:
        bpy.data.objects.remove(part, do_unlink=True)
    elif n in {"jacket body", "sleeve arm", "sleeve forearm", "toe panel", "sneaker upper"}:
        part.data.materials[0] = ivory
    elif n == "cuff" or n == "shirt inset":
        part.data.materials[0] = shirt_collar

# Tucked, low chignon behind the existing head volume. No face changes.
add("Clean swept-back section", (.17,.13,1.67),(.142,.175,.154),hair,(.17,-.28,-.25))
add("Low twisted bun",(.263,.166,1.565),(.097,.107,.085),hair,(.10,-.22,-.24))
line("Tucked bun twist",[(.237,.095,1.561),(.294,.093,1.605),(.329,.138,1.597),(.322,.177,1.548)],.014,ripple)
line("Pale gold bun pin",[(.323,.092,1.58),(.325,.120,1.603),(.304,.16,1.615)],.0055,brass)

def panel(name, points, material, thick=.016):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], [tuple(range(len(points)))])
    item = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(item)
    mesh.materials.append(material)
    item.modifiers.new("Fabric thickness", "SOLIDIFY").thickness = thick
    soft = item.modifiers.new("Soft bound edge", "BEVEL")
    soft.width = .008
    soft.segments = 3


panel("Work apron bib", [(-.119,-.173,1.316),(.119,-.173,1.316),(.163,-.188,1.125),
    (.170,-.177,.998),(-.170,-.177,.998),(-.163,-.188,1.125)], apron)
panel("Work apron hanging skirt", [(-.176,-.175,1.034),(.176,-.175,1.034),(.195,-.154,.802),
    (.177,-.204,.654),(-.173,-.207,.654),(-.195,-.157,.798)], apron)
box("Apron exterior double pocket",(0,-.212,.80),(.218,.035,.137),apron_trim,.022)
line("Double pocket center stitching",[(.018,-.236,.862),(.017,-.236,.752)],.004,stitch)
line("Hemming stitch",[(-.16,-.217,.678),(-.028,-.218,.676),(.142,-.216,.678)],.004,stitch)
for sign in (-1,1):
    line("Crossback apron strap",[(sign*.076,.114,1.32),(sign*.077,-.003,1.418),
        (sign*.088,-.138,1.354),(sign*.095,-.189,1.267)],.018,leather)
    line("Apron canvas waist binding",[(0,-.192,1.022),(sign*.178,-.160,1.021),
        (sign*.223,-.032,1.02),(sign*.12,.133,1.019)],.015,apron_trim)
    box("Brass apron buckle",(sign*.093,-.204,1.286),(.035,.012,.027),brass,.007)
    panel("Shirt fold", [(sign*.023,-.11,1.381),(sign*.071,-.153,1.375),
           (sign*.05,-.167,1.308),(sign*.018,-.171,1.349)],shirt_collar,.008)
box("Small unbranded service badge",(-.062,-.204,1.202),(.084,.012,.035),nameplate,.010,-.05)

out = Path(argv[-1]).resolve() if "--" in argv else here / "renders"
out.mkdir(parents=True,exist_ok=True)
scene.render.filepath = str(out / "female-hospitality.png")
bpy.ops.render.render(write_still=True)
def pixel(point):
    p=world_to_camera_view(scene,scene.camera,Vector(point))
    return [round(p.x*272,3),round((1-p.y)*304,3)]
(out / "hospitality-projection.json").write_text(json.dumps({
    "size": [272,304],
    "camera":{"azimuth":28,"elevation":39,"scale":2.62,"center":[0,0,.98]},
    "groundPx":pixel((0,0,0)), "facePx":pixel((0,-.27,1.588)),
    "identity":"LingoTrip female adult studio rig", "style":"sage apron and low chignon",
},indent=2)+"\n")
