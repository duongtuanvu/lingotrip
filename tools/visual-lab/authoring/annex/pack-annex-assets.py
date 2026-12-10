"""Pack original web-safe assets while retaining the calibrated floor anchors."""
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw

base = Path(__file__).resolve().parent
meta = json.loads((base / "annex-render-reference.json").read_text())
pack = base / "tools" / "visual-lab" / "packs" / "annex"
(pack / "textures").mkdir(parents=True, exist_ok=True)
entries = []
board = Image.new("RGB", (640, 640), "#cedbd5")
for i, (name, record) in enumerate(meta.items()):
    img = Image.open(base / (name + ".png")).convert("RGBA")
    alpha = img.getchannel("A")
    bbox = alpha.point(lambda v: 255 if v >= 16 else 0).getbbox()
    assert bbox and min(bbox[0], bbox[1], 320-bbox[2], 320-bbox[3]) >= 9, (name, bbox)
    file = pack / "textures" / (name + ".webp")
    img.save(file, "WEBP", quality=87, method=6, exact=True)
    assert Image.open(file).convert("RGBA").getchannel("A").tobytes() == alpha.tobytes()
    record.update({"boundsPx":bbox, "bytes":file.stat().st_size,"sha256":hashlib.sha256(file.read_bytes()).hexdigest()})
    entries.append({
        "id":name, "texture":f"textures/{name}.webp", "bytes":record["bytes"], "sha256":record["sha256"],
        "frame":{"width":320, "height":320}, "anchor":{"x":record["anchorPx"][0],"y":record["anchorPx"][1]},
        "collisionFootprint":None,"interactionFootprint":None,
        "provenance": {
            "kind":"original", "credit":"LingoTrip original local Blender E1 annex trial",
            "license":"Original project asset, internal preview scope",
            "source":f"Local Blender / {name}", "version":"neutral-trial-v1"
        }
    })
    x,y=(i%2)*320,(i//2)*320
    board.paste(img,(x,y),img)
    ImageDraw.Draw(board).text((x+7,y+8),name,fill="#26383c")
board.save(base/"annex-art-board.png")
(pack/"manifest.json").write_text(json.dumps({"schemaVersion":1,"packId":"apartment-annex-art-v1","budgetBytes":65000,"assets":entries},indent=2)+"\n")
(base/"annex-art-metadata.json").write_text(json.dumps(meta,indent=2)+"\n")
