"""Validate native framing and package an offline-only metro art trial."""
import hashlib
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parent
metadata = json.loads((root/"restaurant-render-reference.json").read_text())
pack = root/"tools"/"visual-lab"/"packs"/"restaurant"
(pack/"textures").mkdir(exist_ok=True,parents=True)
entries=[]
card_w, card_h = 408, 420
board = Image.new("RGB",(card_w*2,card_h*2),"#233742")
pen = ImageDraw.Draw(board)

for index,(name,m) in enumerate(metadata.items()):
    raw = Image.open(root/(name+".png")).convert("RGBA")
    alpha=raw.getchannel("A")
    opaque=alpha.point(lambda a:255 if a>=16 else 0)
    l,t,r,b = opaque.getbbox()
    assert raw.size == (384,384)
    assert min(l,t,384-r,384-b) >= 6,(name,(l,t,r,b))
    ax,ay=m["anchorPx"]
    assert l < ax < r and t < ay < b,(name,(l,t,r,b),(ax,ay))
    assert abs(m["minGroundZM"]) < 1e-5, name
    # Check each actual floor guide rather than the intentionally empty center.
    contacts = [(0,0)]
    if name=="dining-stone-table":
        contacts=[(x,y) for x in (-.65,.65) for y in (-.36,.36)]
    if name=="dining-service-counter":
        contacts=[(x,y) for x in (-1.11,1.11) for y in (-.243,.235)]
    if "chair" in name:
        contacts=[(x,y) for x in (-.196,.196) for y in (-.168,.168)]
    factor = 384 / m["orthoScaleM"]
    for x,y in contacts:
        px = int(ax + (x+y)*factor/math.sqrt(2))
        py = int(ay + (x-y)*factor/(2*math.sqrt(2)))
        assert opaque.crop((px-14,py-9,px+15,py+12)).getbbox(), (name,px,py)
    m["validatedContactCount"] = len(contacts)
    out=pack/"textures"/(name+".webp")
    raw.save(out,"WEBP",quality=90,method=6,exact=True)
    assert Image.open(out).convert("RGBA").getchannel("A").tobytes()==alpha.tobytes(),name
    digest=hashlib.sha256(out.read_bytes()).hexdigest()
    m.update({"boundsAlpha16Px":[l,t,r,b],"bytes":out.stat().st_size,"sha256":digest})
    c=m["collisionWorldM"]
    if c is not None:
        assert c["left"] < c["right"] and c["top"] < c["bottom"], name
        footprint={"x":c["left"],"y":c["top"],"width":round(c["right"]-c["left"],4),"depth":round(c["bottom"]-c["top"],4)}
    else:
        footprint=None
    p=m["preferredApproachWorldM"]
    if p is not None:
        assert c and p["y"]>c["bottom"]
        interaction={"x":p["x"]-.36,"y":p["y"]-.15,"width":.72,"depth":.35}
    else:
        interaction=None
    entries.append({
        "id":name,"texture":"textures/"+out.name,"bytes":out.stat().st_size,"sha256":digest,
        "frame":{"width":384,"height":384},"anchor":{"x":ax,"y":ay},
        "collisionFootprint":footprint,"interactionFootprint":interaction,
        "provenance":{
            "kind":"original",
            "credit":"Original LingoTrip local Blender modern Beijing dining trial",
            "license":"Original project asset; internal preview scope",
            "source":"Local Blender; no external operator branding, textures or font",
            "version":"restaurant-local-v1",
        }
    })
    x,y=(index%2)*card_w,(index//2)*card_h
    pen.rounded_rectangle((x+8,y+8,x+card_w-8,y+card_h-8),radius=12,fill="#d9e4df")
    pen.text((x+19,y+17),name,fill="#24363d",font=ImageFont.load_default(size=16))
    preview = raw.resize((354,354),Image.Resampling.LANCZOS)
    board.paste(preview,(x+27,y+42),preview)

assert len(entries)==4
(pack/"manifest.json").write_text(json.dumps({"schemaVersion":1,"packId":"restaurant-dining-trial-v1",
    "budgetBytes":65000,"assets":entries},indent=2)+"\n")
(root/"restaurant-art-metadata.json").write_text(json.dumps(metadata,indent=2)+"\n")
board.save(root/"restaurant-review-board.png")
