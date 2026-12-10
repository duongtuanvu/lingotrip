"""Render original, unflattened market fixtures against the shared 2.5D basis.
Usage: blender -b -t 3 -P render.py -- --base path/to/render-trial.py --out /tmp/market-render
"""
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
a = p.parse_args(sys.argv[sys.argv.index("--") + 1:])
a.out.mkdir(parents=True, exist_ok=True)
env = {"__file__": str(a.base)}
exec(compile(a.base.read_text().split("for requested in sys.argv")[0], str(a.base), "exec"), env)
env["OUT"] = a.out
box, add, line, mat, S = [env[k] for k in ("box", "add", "line", "mat", "S")]
N = 512
S.render.resolution_x = S.render.resolution_y = N
S.cycles.samples = 24
oak = mat("Warm oak", "BD8558", .62)
ink = mat("Marine enamel", "32546A", .48)
jade = mat("Muted jade", "599984", .45)
steel = mat("Pale stainless steel", "C1D4D3", .31)
dark = mat("Dark screen", "193841", .38)
light = mat("Ivory ceramic", "FFF2D4", .40)
clay = mat("Terracotta", "B75845", .49)
paper = mat("Folded kraft", "DAAE74", .72)
leaf = mat("Leaf green", "628643", .53)
red = mat("Apple red", "CE5151", .39)
pear = mat("Pear gold", "E5B64F", .51)
screen = mat("Display readout", "A2E4CE", .34)

def feet(w, d, z, finish):
    for x in [-w*.40, w*.40]:
        for y in [-d*.36, d*.36]:
            box("Floor-contact leg", (x,y,z/2), (.045,.045,z), finish,.009)

def disk(name,x,y,z,r,h,finish):
    bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=r,depth=h,location=(x,y,z))
    ob=bpy.context.object
    ob.name=name
    ob.data.materials.append(finish)
    bevel=ob.modifiers.new("Rounded lip","BEVEL")
    bevel.width=min(.012,h*.23)
    bevel.segments=3
    ob.modifiers.new("Weighted normals","WEIGHTED_NORMAL")

def scale():
    feet(.65,.54,.44,ink)
    box("Low stand", (0,0,.437), (.66,.57,.066), oak,.022)
    box("Deep teal scale housing",(0,-.002,.51),(.56,.48,.10),jade,.027)
    box("Recessed weighing tray",(0,.054,.577),(.51,.32,.039),steel,.017)
    box("Recessed display glass",(0,-.246,.514),(.25,.015,.050),dark,.006)
    for j in range(4):
        box("Display weight segments",(-.084+j*.052,-.255,.513),(.032,.003,.014),screen,.002)
    for x in (-.199,.194):
        box("Tare button",(x,-.238,.538),(.041,.033,.017),light,.005)

def packing():
    feet(.85,.65,.48,ink)
    box("Blue workstation apron",(0,-.292,.456),(.83,.061,.16),ink,.019)
    box("Oak counter",(0,0,.49),(.86,.68,.069),oak,.023)
    box("Open lower shelf",(0,0,.146),(.79,.6,.041),jade,.015)
    for x,z in [(-.25,.596),(.06,.616)]:
        box("Stacked recyclable carton",(x,.092,z),(.196,.244,.151),paper,.014)
        line("Carton fold",[(x-.094,.087,z+.079),(x+.095,.087,z+.079)],.009,oak)
    for x in (.27,.33):
        box("Folded paper sleeve",(x,-.088,.539),(.142,.23,.019),light,.007)
    disk("Paper twine reel",.264,.073,.573,.063,.092,clay)
    disk("Reel inner core",.264,.073,.622,.023,.007,oak)

def tasting():
    feet(.61,.52,.38,clay)
    box("Terracotta tasting counter",(0,0,.385),(.66,.59,.067),clay,.024)
    for x,fruit in [(-.155,red),(.155,pear)]:
        disk("Porcelain tasting plate",x,.01,.433,.135,.037,light)
        for dx,dy in [(-.050,-.041),(.052,-.029),(.014,.063)]:
            add("Quartered fruit sample",(x+dx,dy,.476),(.038,.041,.031),fruit)
            line("Sample cocktail pick",[(x+dx,dy,.489),(x+dx-.014,dy+.01,.563)],.004,paper)
    add("Fresh garnish",(0,.202,.455),(.044,.061,.014),leaf)

def camera(center, span):
    t=Vector((0,0,center))
    az,el=math.pi/4, math.asin(22/31)
    data=bpy.data.cameras.new("Market orthographic")
    obj=bpy.data.objects.new(data.name,data)
    S.collection.objects.link(obj)
    obj.location=t+7*Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
    obj.rotation_euler=(t-obj.location).to_track_quat("-Z","Y").to_euler()
    data.type="ORTHO"
    data.ortho_scale=span
    S.camera=obj
    bpy.context.view_layer.update()
    pivot=world_to_camera_view(S,obj,Vector((0,0,0)))
    return [pivot.x*N,(1-pivot.y)*N]

meta={}
for name,make,center,span in [
    ("market-scale",scale,.26,1.28),
    ("packing-station",packing,.30,1.48),
    ("fruit-sample",tasting,.26,1.22),
]:
    env["clear"]()
    env["light"]("Warm window",(-3.5,-4.2,6.8),760,3.7,"FFF0D9")
    env["light"]("Cool sky",(4.5,-.3,4.5),275,4.5,"DFEEFF")
    env["light"]("Cream rim",(-.6,3.1,5.4),410,3.7,"FFF4DD")
    make()
    meta[name]={"pivot":camera(center,span),"width":span*31*math.sqrt(2)}
    env["render"](name)
(a.out/"projection.json").write_text(json.dumps(meta,indent=2)+"\n")
