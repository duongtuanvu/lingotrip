"""Pack and validate the original, transparent Blender Studio portrait."""
from hashlib import sha256
import json
from pathlib import Path
import sys
from PIL import Image

root = Path(__file__).resolve().parents[2]
out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent / "renders"
assets = root / "character-studio" / "assets"
destination = assets / "male-office.webp"
office = Image.open(out / "male-office.png").convert("RGBA")
casual = Image.open(assets / "male.webp").convert("RGBA")
assert office.size == casual.size == (272, 304)
office.save(destination, "WEBP", quality=91, method=6, exact=True)
packed = Image.open(destination).convert("RGBA")
alpha = office.getchannel("A")
assert packed.getchannel("A").tobytes() == alpha.tobytes()
assert len(alpha.getcolors(maxcolors=256)) > 2
occlusion = lambda a: a.getchannel("A").crop((0, 0, 272, 110)).point(lambda v: 255 if v > 127 else 0)
a, b = occlusion(casual).tobytes(), occlusion(packed).tobytes()
iou = sum(x and y != 0 for x, y in zip(a, b)) / sum(bool(x or y) for x, y in zip(a, b))
assert iou > .985, "Head silhouette moved or was clipped."
meta = json.loads((out / "male-office-meta.json").read_text())
meta.update(bytes=destination.stat().st_size, sha256=sha256(destination.read_bytes()).hexdigest(),
            alphaBoundsPx=alpha.getbbox(), headMaskIoU=iou)
assert 0 < meta["alphaBoundsPx"][0] < meta["alphaBoundsPx"][2] < 272
assert 0 < meta["alphaBoundsPx"][1] < meta["alphaBoundsPx"][3] < 304
(out / "male-office-pack-evidence.json").write_text(json.dumps(meta, indent=2) + "\n")
print(meta)
