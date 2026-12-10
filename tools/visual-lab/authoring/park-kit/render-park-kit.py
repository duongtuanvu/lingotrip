"""Local original contemporary park props; no external mesh, texture or marks."""
import argparse
import json
import math
import random
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

D=Path(__file__).resolve().parent
p=argparse.ArgumentParser()
p.add_argument("--base",type=Path, default=D.parent/"render-trial.py")
args=p.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
B=args.base.resolve()
env={"__file__":str(B)}
exec(compile(B.read_text().split("for requested in sys.argv")[0],str(B),"exec"),env)
env["OUT"]=D
S=env["S"]
S.cycles.samples=52
S.render.threads=2
S.render.resolution_x=S.render.resolution_y=384
box, add, line, mat, limb=(env[k] for k in ("box","add","line","mat","limb"))
oak=mat("warm oiled ash slat","B1845F",.57)
soft=mat("round powdercoat metal","465D5B",.58)
dark=mat("foot graphite gasket","314A44",.51)
clay=mat("mineral planter terracotta","A76C58",.73)
clayrim=mat("planter lip mist rose","BC806A",.74)
soil=mat("brown mulch","5D4B3B",.9)
bark=mat("smooth warm tree bark","74645D",.82)
barkdetail=mat("bark warm highlight","8A776A",.83)
shade=[mat("leaf canopy "+str(i),c,.75) for i,c in enumerate(["5C8068","72916A","799D77","537A62","91A477"])]
leaves=[mat("perennial foliage "+str(i),c,.75) for i,c in enumerate(["426856","61866B","7B9975"])]
flower=[mat("soft perennial blush "+str(i),c,.62) for i,c in enumerate(["D39483","DBAC91","E6C69F"])]
white=mat("recessed warm-white lamp diffuser","F1DDAA",.36)

def bench():
    for x in [-.68,.68]:
        box("bench mounting foot",(x,.025,.039),(.25,.57,.078),dark,.029)
        for y in [-.173,.193]:
            box("rounded metal leg",(x,y,.257),(.15,.118,.438),soft,.039)
        box("contoured end frame",(x,.01,.435),(.113,.58,.108),soft,.034)
        limb("raked bench back support",(x,.213,.393),(x,.299,.928),.047,.042,soft)
        line("rounded elbow rest",[(x,-.222,.648),(x,-.12,.684),(x,.159,.684),(x,.252,.632)],.029,soft)
    for y in [-.224,-.109,.003,.116,.23]:
        box("separate park seat slat",(0,y,.494),(1.91,.101,.061),oak,.022)
    for z in [.686,.785,.884,.965]:
        box("separate rounded back slat",(0,.248+.10*(z-.62),z),(1.91,.084,.075),oak,.024)
    for x in [-.7,.7]:
        box("bench ground anchor",(x,0,.016),(.19,.443,.032),soft,.012)

def planter():
    box("planter bottom contact",(0,0,.033),(1.386,.68,.066),dark,.051)
    box("mineral planter body",(0,0,.228),(1.48,.76,.414),clay,.098)
    box("thick planter cap",(0,0,.453),(1.527,.81,.102),clayrim,.052)
    box("soil inset",(0,0,.511),(1.393,.669,.034),soil,.036)
    rng=random.Random(2021)
    for n,(x,y) in enumerate([(-.55,-.045),(-.32,.112),(-.10,-.129),(.17,.103),(.39,-.11),(.57,.083)]):
        end=(x+rng.uniform(-.07,.07),y+rng.uniform(-.05,.05),.70+rng.uniform(-.05,.09))
        line("soft stems",[(x,y,.53),(x+.025,y,.63),end],.013,leaves[n%3])
        for a in range(5):
            w=a*math.tau/5 + n*.6
            leaf=(x+.12*math.cos(w),y+.10*math.sin(w),.59+.037*a)
            add("sculpted perennial leaf",leaf,(.064,.035,.091),leaves[(a+n)%3],(.85,.26,w))
        for a in range(5):
            w=a*math.tau/5
            add("original flower petal",(end[0]+.034*math.cos(w),end[1]+.034*math.sin(w),end[2]),(.032,.024,.023),flower[(a+n)%3],(.18,.14,w))
        add("flower center",(end[0],end[1],end[2]+.014),(.023,.023,.012),flower[(n+2)%3])

def tree():
    # Defined guard ring on grade; no broad flat blob or baked ground shadow.
    box("square protective tree pit",(0,0,.031),(1.23,1.23,.062),soft,.061)
    box("flush soil square",(0,0,.066),(1.117,1.117,.043),soil,.063)
    for x in [-.531,.531]:
        for y in [-.52,.52]:
            box("corner fastener",(x,y,.071),(.063,.063,.016),dark,.010)
    line("main curved trunk",[(.008,-.01,.071),(.041,-.017,1.01),(-.041,.063,1.77),(.16,.045,2.86)],.112,bark)
    line("bark relief",[(.051,-.115,.22),(.109,-.116,.93),(.042,-.068,1.819)],.023,barkdetail)
    for i,(x,y,z) in enumerate([(-.59,-.18,2.6),(.55,-.19,2.68),(.31,.51,2.77),(-.43,.39,2.47)]):
        line("forking canopy branch",[(0,.045,1.53+i*.11),(x*.45,y*.41,2.01+i*.1),(x,y,z)],.049,bark)
    for i,(x,y,z,s) in enumerate([
        (-.52,-.20,2.57,.62),(.49,-.17,2.61,.66),(.38,.44,2.74,.60),
        (-.42,.48,2.74,.58),(-.13,-.11,2.98,.71),(.11,.085,3.28,.55),
        (.64,.03,2.91,.46),(-.64,.27,2.92,.45),(.01,-.55,2.8,.42),
        (-.43,-.38,2.86,.40),(.34,-.40,2.93,.42),
    ]):
        add("shaped lobe street tree crown",(x,y,z),(s,s*.90,s*.74),shade[i%len(shade)],(.38*i,.21*i,i*.19))

def lamp():
    box("anchored park light pole shoe",(0,0,.052),(.38,.38,.104),dark,.055)
    box("tapered modern aluminum bollard stem",(0,0,1.106),(.123,.132,2.15),soft,.049)
    line("cantilevered path luminaire",[(0,0,2.12),(0,-.08,2.245),(0,-.31,2.258),(0,-.54,2.258)],.062,soft)
    box("rounded luminaire housing",(0,-.405,2.245),(.195,.49,.107),soft,.054)
    box("recessed diffuser",(0,-.417,2.186),(.147,.384,.026),white,.051)
    box("small maintenance cover",(0,-.066,.392),(.071,.009,.15),dark,.016)

def camera(center,scale):
    o=bpy.data.objects.new("Original Lab park orthographic",bpy.data.cameras.new("Orthographic"))
    S.collection.objects.link(o)
    a,e=math.radians(45),math.radians(30)
    target=Vector((0,0,center))
    o.location=target+7*Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))
    o.rotation_euler=(target-o.location).to_track_quat("-Z","Y").to_euler()
    o.data.type="ORTHO";o.data.ortho_scale=scale;S.camera=o
    bpy.context.view_layer.update()
    v=world_to_camera_view(S,o,Vector((0,0,0)))
    return [round(v.x*384,4),round((1-v.y)*384,4)]

spec={
 "park-slat-bench":(bench,.44,2.30,[-.955,.955,-.32,.336],(0, .98)), 
 "park-flowering-planter":(planter,.38,1.93,[-.77,.77,-.405,.405],None),
 "park-courtyard-tree":(tree,1.95,4.42,[-.615,.615,-.615,.615],None),
 "park-path-light":(lamp,1.08,2.78,[-.19,.19,-.19,.19],None),
}
data={}
for name,(model,center,scale,foot,approach) in spec.items():
    env["clear"]()
    env["light"]("broad overcast sunshine",(-3.6,-4.1,6.2),491,4.1,"FFF4EA")
    env["light"]("cool sky fill",(4.1,-.1,4.1),284,4.4,"E3F0FF")
    env["light"]("soft edge",(-.6,3.1,5.2),430,3.0,"FFF4E6")
    model()
    at=camera(center,scale)
    pts=[o.matrix_world@Vector(b) for o in S.objects if o.type=="MESH" for b in o.bound_box]
    bottom=min(v.z for v in pts)
    assert abs(bottom)<1e-5,(name,bottom)
    env["render"](name)
    data[name]={"framePx":[384,384],"anchorPx":at,"camera":{"azimuth":45,"elevation":30},
      "orthoScaleM":scale,"artHeightLabPx":round(scale*32*math.sqrt(2),4),
      "minGroundZM":bottom,"maxModelZM":round(max(v.z for v in pts),4),
      "collisionWorldM":dict(zip(("left","right","top","bottom"),foot)),
      "preferredApproachWorldM":None if not approach else dict(zip(("x","y"),approach))}
(D/"park-render-reference.json").write_text(json.dumps(data,indent=2)+"\n")
