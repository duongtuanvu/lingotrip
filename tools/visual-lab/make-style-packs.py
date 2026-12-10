"""Build matched A/B/C preview packs from the staged original renders.

Use B geometry/roles/anchors. Reuse B bytes for assets without a matched
A/C render rather than replacing them with boxes or applying runtime tint.
"""
from copy import deepcopy
from hashlib import sha256
import argparse
import json
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("static_render_dir", type=Path)
parser.add_argument("walk_render_dir", type=Path)
args = parser.parse_args()
pack_root = Path(__file__).resolve().parent / "packs"
premium = pack_root / "premium"
base = json.loads((premium / "manifest.json").read_text())
static = {
    "male.webp": "male.webp",
    "sofa.webp": "sofa.webp",
    "wood-door.webp": "wood-door.webp",
    "cafe-frontage.webp": "cafe-frontage.webp",
}
headings = ("ne", "nw", "se", "sw")

for style, letter in (("cozy", "a"), ("urban", "c")):
    manifest = deepcopy(base)
    manifest["packId"] = "modern-soft-chibi-" + style + "-comparison-v1"
    manifest["budgetBytes"] = 384 * 1024
    destination = pack_root / style
    (destination / "textures").mkdir(parents=True, exist_ok=True)
    authored = 0
    for asset in manifest["assets"]:
        old = premium / asset["texture"]
        name = old.name
        replacement = None
        if name in static:
            replacement = args.static_render_dir / (letter + "-" + static[name])
        if name in [f"actor-walk-{d}.webp" for d in headings]:
            d = name.removeprefix("actor-walk-")
            replacement = args.walk_render_dir / f"actor-walk-{letter}-{d}"
        raw = (replacement or old).read_bytes()
        if replacement:
            asset["provenance"]["source"] = (
                "Original Blender matched A/C render: " + replacement.name
            )
            asset["provenance"]["version"] = "matched-geometry-camera-v1"
            authored += 1
        (destination / asset["texture"]).write_bytes(raw)
        asset["bytes"], asset["sha256"] = len(raw), sha256(raw).hexdigest()
    (destination / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n"
    )
    print(style, "matched originals", authored)
