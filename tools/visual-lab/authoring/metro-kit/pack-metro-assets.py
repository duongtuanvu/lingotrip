"""Validate native framing and package an offline-only metro art trial."""
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parent
metadata = json.loads((root/"metro-render-reference.json").read_text())
pack = root/"pack"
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
    assert opaque.crop((int(ax)-18,int(ay)-10,int(ax)+19,int(ay)+13)).getbbox(),name
    out=pack/"textures"/(name+".webp")
    raw.save(out,"WEBP",quality=90,method=6,exact=True)
    assert Image.open(out).convert("RGBA").getchannel("A").tobytes()==alpha.tobytes(),name
    digest=hashlib.sha256(out.read_bytes()).hexdigest()
    m.update({"boundsAlpha16Px":[l,t,r,b],"bytes":out.stat().st_size,"sha256":digest})
    c=m["collisionWorldM"]
    if c is not None:
        ext=m["shapeAABBWorldM"]
        # Units and sign are authored in game geometry, not a pixel rectangle.
        for low in ["left","top"]: assert c[low] >= ext[low]-.08,(name,low)
        for high in ["right","bottom"]: assert c[high] <= ext[high]+.08,(name,high)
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
            "credit":"Original LingoTrip local Blender station-prop trial",
            "license":"Original project model; Noto Sans CJK SC sign glyphs (SIL OFL 1.1)",
            "source":"Local metro Blender geometry and Noto Sans CJK SC lettering; not operator branding",
            "version":"metro-neutral-v1",
        }
    })
    x,y=(index%2)*card_w,(index//2)*card_h
    pen.rounded_rectangle((x+8,y+8,x+card_w-8,y+card_h-8),radius=12,fill="#d9e4df")
    pen.text((x+19,y+17),name,fill="#24363d",font=ImageFont.load_default(size=16))
    preview = raw.resize((354,354),Image.Resampling.LANCZOS)
    board.paste(preview,(x+27,y+42),preview)

assert len(entries)==4
(pack/"manifest.json").write_text(json.dumps({"schemaVersion":1,"packId":"metro-station-trial-v1",
    "budgetBytes":65000,"assets":entries},indent=2)+"\n")
(root/"metro-art-metadata.json").write_text(json.dumps(metadata,indent=2)+"\n")
board.save(root/"metro-review-board.png")
