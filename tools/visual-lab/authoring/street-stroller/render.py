"""Original female chibi: two directional walk sheets and matching idle frames."""
from math import cos, pi, radians, sin, tau
from pathlib import Path
import runpy
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

here = Path(__file__).resolve().parent
argv = sys.argv
source = here.parent / "render-trial.py"
try:
    sys.argv = [str(source), "--"]  # Reuse the authored rig without rendering its driver.
    base = runpy.run_path(str(source))
finally:
    sys.argv = argv
gait = runpy.run_path(str(here.parent / "directional-walk" / "walk-cycle.py"))["foot_pose"]
scene = base["S"]
scene.cycles.samples = 30
add, box, limb, line, mat = (base[n] for n in ("add", "box", "limb", "line", "mat"))
out = Path(argv[-1]).resolve() if "--" in argv else here / "renders"
out.mkdir(parents=True, exist_ok=True)


def camera():
    c = bpy.data.objects.new("Street projected camera", bpy.data.cameras.new("Orthographic"))
    scene.collection.objects.link(c)
    target = Vector((0, 0, .98))
    a, e = radians(45), radians(30)
    c.location = target + 7 * Vector((sin(a) * cos(e), -cos(a) * cos(e), sin(e)))
    c.rotation_euler = (target - c.location).to_track_quat("-Z", "Y").to_euler()
    c.data.type = "ORTHO"
    c.data.ortho_scale = 2.71
    scene.camera = c


def pose(phase):
    base["actor"]("female")
    if phase is None:
        return
    def material(name):
        return bpy.data.materials.get(name)
    # Return the material used in this frame (Blender suffixes duplicates).
    def current(prefix):
        return next(o.data.materials[0] for o in scene.objects if o.name.startswith(prefix))
    trousers, coat, trim, skin = (current(n) for n in ("trouser leg", "sleeve arm", "toe panel", "hand"))
    sole = material("Warm shoe rubber")
    z = .015 * sin(tau * phase) ** 2
    replace = {"trouser upper", "trouser leg", "soft sole", "sneaker upper",
               "toe panel", "lace", "sleeve arm", "sleeve forearm", "cuff", "hand", "thumb"}
    for ob in list(scene.objects):
        if ob.name.split(".")[0] in replace:
            bpy.data.objects.remove(ob, do_unlink=True)
        else:
            ob.location.z += z
    for side in (-1, 1):
        yy, lift, _ = gait(phase, offset=0 if side == -1 else .5, stride=.8)
        x = side * .117
        knee = (side * .115, yy * .50 - .022, .48 + lift * .62)
        shin = (x, yy + .035, .147 + lift)
        limb("trouser upper", (side*.113,.031,.803+z), knee, .105,.11,trousers)
        limb("trouser leg", knee, shin, .092,.092,trousers)
        box("floor-locked sole",(x,yy-.045,.047+lift),(.19,.322,.094),sole,.038)
        add("sneaker upper",(x,yy-.048,.111+lift),(.089,.153,.089),coat)
        add("toe panel",(x,yy-.153,.097+lift),(.074,.057,.048),trim)
        line("laces",[(x-.031,yy-.08,.169+lift),(x+.031,yy-.09,.175+lift)],.006,sole)
        swing = -.105 * side * cos(tau * phase)
        limb("sleeve arm",(side*.214,.02,1.28+z),(side*.277,.023+swing,1.045+z),.087,.094,coat)
        limb("sleeve forearm",(side*.277,.023+swing,1.045+z),(side*.296,-.01+swing,.875+z),.074,.077,coat)
        add("cuff",(side*.296,-.01+swing,.876+z),(.069,.074,.043),trim)
        add("hand",(side*.302,-.014+swing,.824+z),(.055,.058,.070),skin)
        add("thumb",(side*.269,-.048+swing,.824+z),(.024,.032,.036),skin)


def frame(heading, game_x, rotation, index):
    base["clear"]()
    pose(index/6 if index < 6 else None)
    bpy.context.view_layer.update()
    r = Matrix.Rotation(radians(rotation), 4, "Z")
    for ob in scene.objects:
        ob.matrix_world = r @ ob.matrix_world
    assert (r @ Vector((0,-1,0)) - Vector((game_x,0,0))).length < .001
    camera()
    for name, loc, watts, size, color in (
        ("Large window key",(-3.6,-4.1,6.2),446,4.1,"FFF4EA"),
        ("Ambient fill",(4.1,-.1,4.1),268,4.4,"E3F0FF"),
        ("Soft top rim",(-.6,3.1,5.2),490,3.0,"FFF4E6"),
    ):
        base["light"](name,loc,watts,size,color)
    bpy.context.view_layer.update()
    p = world_to_camera_view(scene, scene.camera, Vector((0,0,0)))
    q = world_to_camera_view(scene, scene.camera, Vector((game_x,0,0)))
    screen = Vector(((q.x-p.x)*272,(p.y-q.y)*304))
    assert (screen.normalized()-Vector((game_x*32,game_x*16)).normalized()).length < .001
    assert abs(p.x - .5) < .001 and abs((1-p.y) - .81365) < .001
    scene.render.filepath = str(out / f"{heading}-{index}.png")
    bpy.ops.render.render(write_still=True)


for heading, game_x, rotation in (("se", 1, 90), ("nw", -1, -90)):
    for i in range(7):
        frame(heading, game_x, rotation, i)
