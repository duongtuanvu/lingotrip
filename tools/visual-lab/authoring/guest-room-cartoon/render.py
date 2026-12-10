"""Original 3D objects for the Beijing guest room's existing layered projection."""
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
N = 672
S.render.resolution_x = S.render.resolution_y = N
S.cycles.samples = 32
sage = mat("Sage woven bedspread", "78A494", .86)
teal = mat("Deep teal velvet", "386A69", .84)
moss = mat("Muted dark green piping", "466D61", .8)
cream = mat("Warm ivory linen", "FFF1DD", .84)
white = mat("Pillow cotton", "FFF9ED", .88)
oak = mat("Modern oak laminate", "BE9065", .52)
rust = mat("Warm paprika accent", "BC735C", .72)
walnut = mat("Rich walnut veneer", "81523B", .5)
dark = mat("Recessed black walnut", "523D34", .56)
brass = mat("Brushed warm brass", "C29D64", .32)
metal = brass.node_tree.nodes.get("Principled BSDF").inputs["Metallic"]
metal.default_value = .35
linen = mat("Linen lampshade", "F4D7AB", .8)
light = mat("Soft warm lacquer inside shade", "FFF2D1", .51)
rough = mat("Smoked enamel base", "3B5255", .47)

def tapered(name,x,y,z,r1,r2,h,material):
    bpy.ops.mesh.primitive_cone_add(vertices=48,radius1=r1,radius2=r2,depth=h,location=(x,y,z))
    o=bpy.context.object
    o.name=name
    o.data.materials.append(material)
    bevel=o.modifiers.new("Rounded rim","BEVEL")
    bevel.width=.009
    bevel.segments=3
    o.modifiers.new("Weighted normals","WEIGHTED_NORMAL")
    return o

def bed():
    for x in (-.91,.91):
        for y in (-1.22,1.22):
            box("Dark recessed floor foot",(x,y,.060),(.14,.14,.120),dark,.018)
    box("Rounded solid walnut bed platform",(0,.042,.231),(2.34,2.92,.270),walnut,.075)
    box("Pale mattress with a piped border",(0,.065,.437),(2.24,2.74,.231),cream,.107)
    box("Wall-facing walnut headboard",(0,-1.438,.746),(2.45,.207,1.475),walnut,.061)
    box("Padded upholstered headboard inset",(0,-1.308,1.016),(2.20,.101,.81),teal,.046)
    for i in range(6):
        x=(i-2.5)*.354
        box("Soft upholstered channel",(x,-1.240,1.02),(.315,.071,.72),teal,.032)
    for x in (-.527,.527):
        p=box("Separate plump white pillow",(x,-.940,.623),(.93,.69,.161),white,.073)
        p.rotation_euler.z=x*.035
        box("Pillow fold line",(x,-.905,.702),(.72,.014,.010),cream,.004)
    box("Rounded sage duvet",(0,.502,.610),(2.244,1.824,.174),sage,.076)
    for x in (-.965,-.643,-.322,0,.322,.643,.965):
        line("Quilt stitch",[(x,-.262,.698),(x,.55,.699),(x,1.080,.699)],.007,moss)
    box("Paprika woven foot runner",(0,1.091,.710),(2.267,.395,.051),rust,.023)
    for x in [-1.03,-.69,-.34,0,.34,.69,1.03]:
        line("Runner woven detail",[(x,.925,.736),(x,1.237,.736)],.006,cream)

def wardrobe():
    box("Recessed graphite plinth",(0,0,.070),(1.94,1.98,.140),rough,.025)
    box("Soft plaster-lacquered carcass",(0,0,1.084),(2.04,2.04,1.965),oak,.048)
    box("Warm walnut crown",(0,0,2.091),(2.05,2.075,.098),walnut,.024)
    box("Left pale matte door",(-.474,1.012,1.080),(.911,.085,1.84),oak,.034)
    box("Right warm walnut door",(.470,1.012,1.080),(.908,.085,1.84),walnut,.034)
    for i in range(8):
        x=-.83+i*.083
        box("Quiet vertical fluting",(x,1.057,1.022),(.039,.017,1.589),oak,.007)
    for x in (-.101,.108):
        line("Satin brass long pull",[(x,1.041,.944),(x,1.097,.948),(x,1.103,1.308),(x,1.043,1.321)],.022,brass)
    line("Door split shadow",[(0,1.055,.145),(0,1.055,2.014)],.009,dark)

def lamp():
    tapered("Bronze circular floor base",0,0,.042,.148,.132,.083,rough)
    tapered("Soft champagne stem",0,0,.67,.029,.029,1.231,brass)
    tapered("Brass shade holder",0,0,1.29,.074,.052,.113,brass)
    tapered("Low warm diffuser",0,0,1.362,.248,.242,.036,light)
    tapered("Conical ivory linen lampshade",0,0,1.581,.282,.176,.416,linen)
    tapered("Atelier piping at bottom rim",0,0,1.370,.284,.282,.019,cream)
    tapered("Atelier piping at top rim",0,0,1.789,.178,.176,.017,white)
    tapered("Small brass shade cap",0,0,1.809,.040,.039,.034,brass)

def camera(z, span):
    target=Vector((0,0,z))
    az,el=math.pi/4,math.asin(22/31)
    data=bpy.data.cameras.new("Room orthographic")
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

data={}
for id,make,z,span in [
    ("guest-room-bed",bed,.52,4.6),
    ("guest-room-wardrobe",wardrobe,.94,3.95),
    ("guest-room-lamp",lamp,.88,1.96),
]:
    helpers["clear"]()
    helpers["light"]("Soft daylight through glazing",(-3.5,-4.2,6.8),785,3.7,"FFF0DE")
    helpers["light"]("Cool reflected sky",(4.5,-.3,4.5),250,4.5,"DFEEFF")
    helpers["light"]("Cream bounce",(-.6,3.1,5.4),400,3.7,"FFF4DD")
    before=set(S.objects)
    make()
    # Blender's camera faces +Y; Phaser's floor uses the opposite model Y.
    # Mirror complete model matrices, retaining local angle and dimensions.
    reflect=Matrix.Diagonal((1,-1,1,1))
    bpy.context.view_layer.update()
    for ob in set(S.objects)-before:
        ob.matrix_world = reflect @ ob.matrix_world
    data[id]={"pivot":camera(z,span),"world_width":span*31*math.sqrt(2)}
    helpers["render"](id)
(a.out/"projection.json").write_text(json.dumps(data,indent=2)+"\n")
