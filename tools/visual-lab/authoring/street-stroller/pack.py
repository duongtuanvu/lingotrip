"""Pack two genuine directional animations with frame 6 as their idle pose."""
import hashlib
import json
from pathlib import Path
import sys

from PIL import Image

here = Path(__file__).resolve().parent
out = Path(sys.argv[1]) if len(sys.argv) > 1 else here / "renders"
pack = here.parents[1] / "packs" / "street-stroller"
texture = pack / "textures"
texture.mkdir(parents=True, exist_ok=True)
assets = []
for direction in ("se", "nw"):
    sheet = Image.new("RGBA", (272 * 4, 304 * 2))
    seen = set()
    for idx in range(7):
        frame = Image.open(out / f"{direction}-{idx}.png").convert("RGBA")
        assert frame.size == (272, 304)
        box = frame.getbbox()
        assert 0 < box[0] < box[2] < 272 and 0 < box[1] < box[3] < 304
        seen.add(hashlib.sha256(frame.tobytes()).hexdigest())
        sheet.paste(frame, ((idx % 4) * 272, (idx // 4) * 304))
    assert len(seen) == 7, "Every authored frame must be a distinct image."
    path = texture / f"pedestrian-{direction}.webp"
    sheet.save(path, "WEBP", quality=90, method=6, exact=True)
    packed = Image.open(path).convert("RGBA")
    assert packed.getchannel("A").tobytes() == sheet.getchannel("A").tobytes()
    data = path.read_bytes()
    assets.append({
        "id": f"lab-street-pedestrian-{direction}", "texture": f"textures/{path.name}",
        "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest(),
        "frame": {"width": 272, "height": 304}, "anchor": {"x": 136, "y": 247.2053},
        "collisionFootprint": None, "interactionFootprint": None,
        "provenance": {"kind": "original", "credit": "LingoTrip internal original art",
                       "license": "Original project asset, internal preview scope",
                       "source": "Blender original authoring/street-stroller",
                       "version": "grounded-sidewalk-nw-se-v1"},
    })
(pack / "manifest.json").write_text(json.dumps({"schemaVersion":1,"packId":"street-stroller-v1","budgetBytes":80000,"assets":assets},indent=2)+"\n")
print(sum(a["bytes"] for a in assets), "bytes, alpha equality and all 14 frames verified")
