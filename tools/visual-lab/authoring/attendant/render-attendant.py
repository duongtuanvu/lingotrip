"""Original modern service character, using the repository's rounded Blender rig."""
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
parser.add_argument("--out", type=Path, default=here)
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
args.out.mkdir(parents=True, exist_ok=True)

# Import only the authored definitions; never run the base batch renderer.
prefix = args.base.read_text().split("for requested in sys.argv", maxsplit=1)[0]
env = {"__file__": str(args.base.resolve())}
exec(compile(prefix, str(args.base), "exec"), env)
scene = env["S"]
env["OUT"] = args.out
env["chardata"]["female"] = [
    "D89771", "382326", "5D3731", "E6C49B", "9C4632", "584247", "B06042"
]
scene.cycles.samples = 64
scene.cycles.use_denoising = False
scene.render.threads = 2
scene.render.resolution_x = 272
scene.render.resolution_y = 304

env["clear"]()
env["light"]("Warm window key", (-3.6, -4.1, 6.2), 446, 4.1, "FFF4EA")
env["light"]("Soft ambient fill", (4.1, -.1, 4.1), 268, 4.4, "E3F0FF")
env["light"]("Soft skimming rim", (-.6, 3.1, 5.2), 490, 3, "FFF4E6")
env["actor"]("female")
mat, add, box, line = (env[name] for name in ("mat", "add", "box", "line"))
rust = mat("Rust leather trim", "AB5637", .72)
name_badge = mat("Pale enamel badge", "F7E5BD", .37)
lanyard = mat("Walnut lanyard", "704229", .60)
linen = mat("Soft cream canvas", "EAD1AD", .77)
dark_hair = mat("Hazelnut bun roots", "3B2425", .45)
warm_hair = mat("Soft chestnut accent", "63392E", .48)

for ob in list(scene.objects):
    if ob.name.startswith(("tied bob", "side-swept tied hair", "braided taper", "small tie", "curved left curtain", "curved right curtain", "curtain bangs")):
        bpy.data.objects.remove(ob, do_unlink=True)

# Clearly different silhouette from the cropped player: an upper-right tied bun
# plus a warm face-framing section. Hands, shoes and body root stay untouched.
add("Distinct hair bun", (.19, .161, 1.898), (.138, .129, .145), dark_hair, (.30, -.18, .13))
add("Rounded bun highlights", (.235, .176, 1.934), (.082, .093, .097), warm_hair, (.20, .24, .32))
add("Amber tie detail", (.142, .115, 1.915), (.047, .058, .070), rust, (.13, .35, -.18))
add("Long asymmetrical side fringe", (.21, -.12, 1.746), (.061, .147, .173), dark_hair, (.30, .17, .28))
for i in range(4):
    add("Soft side-part fringe", (-.19 + i * .09, -.17 + i * .007, 1.89 + .018 * i), (.113, .087, .063), warm_hair if i == 0 else dark_hair, (.12, -.29 + .04 * i, -.15))
# Small, practical clothing detail; no fabricated logos or illegible text.
line("Left lanyard strap", [(-.078, -.101, 1.403), (-.052, -.178, 1.253), (.01, -.184, 1.171)], .009, lanyard)
line("Right lanyard strap", [(.079, -.101, 1.403), (.057, -.183, 1.266), (.01, -.184, 1.171)], .009, lanyard)
box("Enamel identification tag", (.012, -.195, 1.144), (.068, .021, .046), name_badge, .008, -.03)
box("Canvas chest pocket", (.164, -.118, 1.173), (.081, .042, .072), linen, .011, -.14)
line("Rust pocket seam", [(.136, -.144, 1.195), (.188, -.139, 1.199)], .006, rust)

# Match the existing standing workplace assets: a world-ground root, not a
# crop to opaque pixels. The visible shoe tips can overhang the point.
camera = bpy.data.objects.new("Lab 45/30 orthographic", bpy.data.cameras.new("Lab orthographic"))
scene.collection.objects.link(camera)
a, e = math.radians(45), math.radians(30)
target = Vector((0, 0, .98))
camera.location = target + 7 * Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
camera.data.type = "ORTHO"
camera.data.ortho_scale = 2.71
scene.camera = camera

bpy.context.view_layer.update()
root = world_to_camera_view(scene, camera, Vector((0, 0, 0)))
pivot = [round(root.x * 272, 4), round((1 - root.y) * 304, 4)]
assert pivot == [136.0, 247.2053], pivot
soles = [ob for ob in scene.objects if ob.name.startswith("soft sole")]
assert len(soles) == 2
soleZ = [min((ob.matrix_world @ Vector(corner)).z for corner in ob.bound_box) for ob in soles]
assert all(abs(z) < 1e-5 for z in soleZ), soleZ
env["render"]("coordination-attendant")
(args.out / "render-reference.json").write_text(json.dumps(
    {"framePx": [272, 304], "camera": {"azimuth": 45, "elevation": 30, "orthoScale": 2.71},
     "groundPivotPx": pivot, "modelSoleZ": soleZ, "rootWorld": [0, 0, 0]},
    indent=2
) + "\n")
