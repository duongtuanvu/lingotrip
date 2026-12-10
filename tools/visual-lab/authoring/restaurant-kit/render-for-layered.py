"""Beijing-inspired, original modern dining furniture; no trademarks or menus."""
import argparse
import json
import math
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

D=Path(__file__).resolve().parent
p=argparse.ArgumentParser()
p.add_argument("--base",type=Path,default=D/"tools"/"visual-lab"/"authoring"/"render-trial.py")
args=p.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
B=args.base.resolve()
env={"__file__":str(B)}
exec(compile(B.read_text().split("for requested in sys.argv")[0],str(B),"exec"),env)
env["OUT"]=D
S=env["S"]; S.cycles.samples=32; S.render.threads=2
S.render.resolution_x=S.render.resolution_y=384
box,add,line,mat,limb=(env[n] for n in ("box","add","line","mat","limb"))
oak=mat("oiled ash","B48D69",.57)
task=mat("worktop quartz","DAD9D2",.42)
tile=mat("chalk ceramic","E5DACA",.44)
deep=mat("slate gray hardware","4B5557",.57)
blue=mat("calm deep teal upholstery","5D798E",.63)
blue0=mat("dark cabinet teal","526B7C",.68)
rust=mat("brick warm service trim","AE7060",.64)
red=mat("small red ceramic detail","BE6953",.53)
gold=mat("muted ochre fabric","AD8058",.68)
screen=mat("unbranded blank display","71928C",.45)

def cube_outline(name,x0,x1,y,z,mm):
    line(name,[(x0,y,z),(x1,y,z)],.009,mm)

def dining_table():
    for x in [-.65,.65]:
        for y in [-.36,.36]:
            box("table floor glide",(x,y,.026),(.124,.124,.052),deep,.025)
            limb("splayed oak support",(x,y,.06),(x*.83,y*.86,.665),.064,.067,oak)
    box("concealed tabletop apron",(0,0,.679),(1.59,1.06,.136),oak,.045)
    box("rounded stone communal dining surface",(0,0,.792),(1.86,1.215,.114),task,.055)
    # Form plates with outer and smaller inner ceramic layers; no food records.
    for x in [-.425,.425]:
        for y in [-.367,.366]:
            add("ceramic plate outer",(x,y,.858),(.149,.141,.025),tile)
            add("plate inner imprint",(x,y,.880),(.117,.112,.007),task)
            for offset in [-.021,.024]:
                line("reusable bamboo chopstick",[(x+.173+offset*.2,y-.08,.868),(x+.175+offset*.2,y+.10,.868)],.007,red)
    add("communal serving plate",(0,0,.864),(.22,.16,.028),tile)
    add("tea pot rounded body",(0,.012,.983),(.114,.106,.099),blue)
    add("pot lid",(0,.012,1.067),(.081,.077,.026),blue)
    add("pot lid knob",(0,.018,1.097),(.025,.024,.026),oak)
    line("arched handle",[(-.087,.044,1.017),(-.014,.064,1.132),(.085,.053,1.017)],.015,blue)
    line("tea pot spout",[(.097,-.022,.969),(.147,-.023,1.001),(.172,-.025,1.054)],.023,blue)
    box("folded fabric napkins",(0,.241,.866),(.219,.152,.037),gold,.016)

def dining_chair(angle):
    old=set(S.objects)
    for x in [-.161,.161]:
        for y in [-.144,.146]:
            limb("solid ash chair leg",(x,y,.416),(x*1.22,y*1.17,.074),.028,.027,oak)
            box("chair sole felt",(x*1.22,y*1.17,.014),(.068,.067,.028),deep,.014)
    box("wood chair seat pan",(0,0,.448),(.469,.451,.091),oak,.041)
    box("curved upholstered chair seat",(0,-.022,.518),(.437,.411,.073),blue,.052)
    for x in [-.162,.162]:
        limb("one-piece upper chair frame",(x,.153,.42),(x,.176,.942),.032,.029,oak)
    box("soft green curved backrest",(0,.172,.861),(.485,.115,.202),blue,.058)
    cube_outline("backrest seam",-.187,.187,.232,.872,oak)
    bpy.context.view_layer.update()
    rot=Matrix.Rotation(angle,4,"Z")
    for ob in set(S.objects)-old:
        ob.matrix_world=rot@ob.matrix_world.copy()

def service_counter():
    for x in [-1.11,1.11]:
        for y in [-.243,.235]:
            box("service counter grounded adjuster",(x,y,.044),(.141,.137,.088),deep,.029)
    box("compact lowered kick plate",(0,0,.098),(2.37,.646,.174),deep,.026)
    box("service cabinet body",(0,.012,.535),(2.63,.728,.797),blue0,.062)
    box("service counterstone",(0,-.033,.981),(2.76,.835,.117),task,.046)
    for x in [-.974,-.492,0,.492,.974]:
        box("flush oak front panel",(x,-.366,.498),(.436,.058,.624),oak,.029)
        cube_outline("separate cut panel handle",x-.094,x+.095,-.397,.688,deep)
    box("service-side card POS foot",(.586,-.054,1.059),(.369,.291,.039),deep,.034)
    box("service counter POS tilted display",(.586,.02,1.227),(.317,.129,.275),deep,.034)
    box("blank muted desk display",(.586,-.053,1.231),(.266,.02,.213),screen,.027)
    box("service tray",(-.719,.042,1.067),(.662,.391,.050),deep,.032)
    for x in [-.898,-.696,-.493]:
        add("stacked serving bowl",(x,.017,1.145),(.091,.087,.064),tile)
        add("inner serving bowl accent",(x,.010,1.198),(.070,.065,.014),task)
    box("upright no-text reserved coaster stack",(-.06,.106,1.074),(.222,.15,.067),rust,.024)

def camera(center,scale):
    c=bpy.data.objects.new("Lab dining orthographic",bpy.data.cameras.new("Orthographic"))
    S.collection.objects.link(c)
    a,e=math.radians(45),math.asin(22/31)
    target=Vector((0,0,center))
    c.location=target+7*Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))
    c.rotation_euler=(target-c.location).to_track_quat("-Z","Y").to_euler()
    c.data.type="ORTHO";c.data.ortho_scale=scale;S.camera=c
    bpy.context.view_layer.update()
    r=world_to_camera_view(S,c,Vector((0,0,0)))
    return [round(r.x*384,4),round((1-r.y)*384,4)]

assets={
 "dining-stone-table":(dining_table,.59,2.33,[-.930,.930,-.6075,.6075]),
 "dining-oak-chair-north":(lambda:dining_chair(math.pi),.50,1.62,[-.243,.243,-.249,.244]),
 "dining-oak-chair-south":(lambda:dining_chair(0),.50,1.62,[-.243,.243,-.244,.249]),
 "dining-service-counter":(service_counter,.52,2.08,[-1.38,1.38,-.405,.451]),
}
data={}
for name,(model,center,scale,f) in assets.items():
    env["clear"]()
    env["light"]("warm daylight glazing",(-3.6,-4.1,6.2),496,4.1,"FFF4EA")
    env["light"]("soft interior fill",(4.1,-.1,4.1),275,4.4,"E3F0FF")
    env["light"]("warm rim",(-.6,3.1,5.2),420,3.0,"FFF4E6")
    model()
    # Resize in world axes before projecting, never stretch a finished sprite.
    factor = (1.358, 1.257, .90) if "chair" in name else ((.4891, 1.028, .82) if "counter" in name else (1, 1, 1))
    resize = Matrix.Diagonal((*factor, 1))
    bpy.context.view_layer.update()
    for ob in S.objects:
        if ob.type == "MESH":
            ob.matrix_world = resize @ ob.matrix_world.copy()
    f = [f[0] * factor[0], f[1] * factor[0], f[2] * factor[1], f[3] * factor[1]]
    pivot=camera(center,scale)
    pts=[o.matrix_world@Vector(corner) for o in S.objects if o.type=="MESH" for corner in o.bound_box]
    root=min(p.z for p in pts)
    assert abs(root)<1e-5,(name,root)
    env["render"](name)
    data[name]={"framePx":[384,384],"anchorPx":pivot,"camera":{"azimuth":45,"elevation":math.degrees(math.asin(22/31))},
      "orthoScaleM":scale,"displaySizePx":round(scale*31*math.sqrt(2),4),"minGroundZM":root,
      "maxModelZM":round(max(p.z for p in pts),4),
      "collisionWorldM":dict(zip(("left","right","top","bottom"),f)),
      "preferredApproachWorldM":None}
(D/"restaurant-render-reference.json").write_text(json.dumps(data,indent=2)+"\n")
