"""Generate the Studio office look on the original LingoTrip adult male rig."""
import json
from pathlib import Path
import runpy
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

ROOT = Path(__file__).resolve().parent
source = ROOT.parent / "render-trial.py"
# An empty asset selection initializes the original scene and helpers only.
saved_argv = sys.argv
try:
    sys.argv = [str(source), "--"]
    base = runpy.run_path(str(source))
finally:
    sys.argv = saved_argv
scene = base["S"]
add, box, line, mat = (base[key] for key in ("add", "box", "line", "mat"))
base["light"]("Large window key", (-3.6, -4.1, 6.2), 446, 4.1, "FFF4EA")
base["light"]("Ambient fill", (4.1, -.1, 4.1), 268, 4.4, "E3F0FF")
base["light"]("Soft top rim", (-.6, 3.1, 5.2), 490, 3.0, "FFF4E6")
base["actor"]("male")
base["camera"]((0, 0, .98), 28, 2.62)

navy = mat("Smoky navy · wool hopsack", "344A68", .72)
edge = mat("Blue-grey folded wool", "58718B", .62)
shirt = mat("Warm white · poplin", "F6EFE3", .68)
tie = mat("Satin muted pine", "2D666C", .52)
pants = mat("Slate tailored trousers", "3E4658", .76)
leather = mat("Espresso pebbled leather", "49382F", .40)
sole = mat("Dark leather outsole", "26252B", .68)
button = mat("Dark horn polished buttons", "26313E", .32)


def polygon(name, coords, material):
    """Thin rounded fabric panel drawn in the same torso coordinate space."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(coords, [], [tuple(range(len(coords)))])
    ob = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(ob)
    mesh.materials.append(material)
    thick = ob.modifiers.new("Tailored fabric thickness", "SOLIDIFY")
    thick.thickness = .009
    bevel = ob.modifiers.new("Rounded seams", "BEVEL")
    bevel.width = .004
    bevel.segments = 3


for ob in list(scene.objects):
    name = ob.name.split(".")[0]
    if name in {"jacket body", "raised jacket edge", "shirt inset",
                "pocket welt", "lace", "sneaker upper", "toe panel", "cuff"}:
        bpy.data.objects.remove(ob, do_unlink=True)
    elif name in {"sleeve arm", "sleeve forearm"}:
        ob.data.materials[0] = navy
    elif name.startswith("trouser"):
        ob.data.materials[0] = pants
    elif name == "soft sole":
        ob.data.materials[0] = sole

# Separate structured torso, shirt placket, collar, flat notched lapels, pockets,
# cuffs and leather uppers. Head, proportions, pose and footwear footprint stay.
box("Soft tailored blazer body", (0, .015, 1.119), (.453, .302, .515), navy, .113)
box("Off-white shirt panel", (0, -.133, 1.226), (.182, .067, .305), shirt, .055)
polygon("Pine tie", [(-.021,-.17,1.335),(.021,-.17,1.335),(.013,-.18,1.27),(.029,-.19,1.158),(0,-.195,1.133),(-.029,-.19,1.158),(-.013,-.18,1.27)], tie)
for sign in (-1, 1):
    polygon("Folded collar points", [(sign*.035,-.126,1.375),(sign*.096,-.129,1.372),(sign*.065,-.184,1.284),(sign*.018,-.176,1.326)], shirt)
    polygon("Wide soft notched lapel", [(sign*.156,-.121,1.352),(sign*.110,-.169,1.366),(sign*.069,-.183,1.278),(sign*.092,-.186,1.272),(sign*.044,-.202,1.151),(sign*.138,-.175,1.229),(sign*.167,-.133,1.304)], edge)
    polygon("Crossed blazer front", [(sign*.124,-.155,1.243),(sign*.204,-.115,1.189),(sign*.180,-.127,.897),(sign*.032,-.163,.859),(sign*.010,-.185,1.097)], navy)
    line("Low flap welt", [(sign*.130,-.162,1.014),(sign*.201,-.117,1.049)], .010, edge)
    add("Contrast shirt cuff", (sign*.32,-.008,.867), (.074,.075,.022), shirt)
    add("Smooth derby uppers", (sign*.117,-.101,.107), (.087,.155,.065), leather)
    line("Stitched derby vamp", [(sign*.117-.046,-.183,.142),(sign*.117,-.195,.153),(sign*.117+.046,-.183,.142)], .005, sole)
for z in (1.093, 1.003, .94):
    add("Dark horn face", (.023,-.197,z), (.014,.009,.014), button)
line("Breast pocket", [(.113,-.158,1.23),(.174,-.127,1.244)], .008, edge)
polygon("Linen pocket square", [(.13,-.16,1.237),(.147,-.154,1.271),(.165,-.14,1.249)], shirt)

out = Path(saved_argv[-1]).resolve() if "--" in saved_argv else ROOT / "renders"
out.mkdir(parents=True, exist_ok=True)
scene.render.filepath = str(out / "male-office.png")
bpy.ops.render.render(write_still=True)

def pixel(point):
    uv = world_to_camera_view(scene, scene.camera, Vector(point))
    return [round(uv.x * 272, 3), round((1 - uv.y) * 304, 3)]

(out / "male-office-meta.json").write_text(json.dumps({
    "camera": {"azimuth": 28, "elevation": 39, "ortho": 2.62, "center": [0,0,.98]},
    "groundPx": pixel((0,0,0)), "facePx": pixel((0,-.27,1.588)),
    "sizePx": [272,304], "identity": "original adult male neutral Studio",
    "hair": "original sweeping fringe", "variant": "office",
}, indent=2) + "\n")
