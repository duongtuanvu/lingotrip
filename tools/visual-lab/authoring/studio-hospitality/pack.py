"""Lossless-alpha packaging for the original hospitality portrait."""
from hashlib import sha256
import json
from pathlib import Path
import sys
from PIL import Image, ImageChops

here = Path(__file__).resolve().parent
renders = Path(sys.argv[1]) if len(sys.argv) > 1 else here / "renders"
asset = here.parents[1] / "character-studio" / "assets" / "female-hospitality.webp"
im = Image.open(renders / "female-hospitality.png").convert("RGBA")
assert im.size == (272,304)
asset.parent.mkdir(exist_ok=True,parents=True)
im.save(asset, "WEBP", quality=91, method=6, exact=True)
packed = Image.open(asset).convert("RGBA")
assert packed.getchannel("A").tobytes() == im.getchannel("A").tobytes()
reference = Image.open(asset.parent / "female-tied-office.webp").convert("RGBA")
assert (diff := ImageChops.difference(reference.getchannel("A"),packed.getchannel("A"))).getbbox()
metadata = json.loads((renders / "hospitality-projection.json").read_text())
metadata.update(bytes=asset.stat().st_size, alphaBoundsPx=packed.getchannel("A").getbbox(),
                silhouetteDeltaBoundsPx=diff.getbbox(), sha256=sha256(asset.read_bytes()).hexdigest())
assert 0 < metadata["alphaBoundsPx"][0] < metadata["alphaBoundsPx"][2] < 272
assert 0 < metadata["alphaBoundsPx"][1] < metadata["alphaBoundsPx"][3] < 304
(renders / "hospitality-pack-evidence.json").write_text(json.dumps(metadata,indent=2)+"\n")
print(metadata)
