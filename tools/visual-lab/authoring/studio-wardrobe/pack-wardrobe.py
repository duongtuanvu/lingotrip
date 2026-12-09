"""Pack the four actual Blender alpha renders and build a comparison contact sheet."""
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
RENDERS = ROOT / "renders"
ASSETS = RENDERS / "textures"
ASSETS.mkdir(parents=True, exist_ok=True)
meta = json.loads((RENDERS / "render-metadata.json").read_text())
board = Image.new("RGB", (1160, 425), "#171f2c")
d = ImageDraw.Draw(board)
fonts = "/usr/share/fonts/truetype/dejavu/"
heading = ImageFont.truetype(fonts + "DejaVuSans-Bold.ttf", 22)
label = ImageFont.truetype(fonts + "DejaVuSans.ttf", 16)
d.text((18, 14), "LINGOTRIP / D02 — ONE ADULT CHARACTER, FOUR COMBINATIONS", font=heading, fill="#e9f1f7")
d.text((19, 49), "Same camera, face and pose · original Blender renders · not gameplay", font=label, fill="#bbcad6")
for i, (key, item) in enumerate(meta.items()):
    png = RENDERS / (key + ".png")
    out = ASSETS / (key + ".webp")
    src = Image.open(png).convert("RGBA")
    assert src.size == (272, 304)
    src.save(out, "WEBP", quality=91, method=6, exact=True)
    result = Image.open(out).convert("RGBA")
    assert src.getchannel("A").tobytes() == result.getchannel("A").tobytes()
    bounds = result.getbbox()
    assert bounds is not None and all(0 < x < n for x,n in zip(bounds,(272,304,272,304)))
    digest = hashlib.sha256(out.read_bytes()).hexdigest()
    item.update(sizePx=[272,304], alphaBoundsPx=bounds, bytes=out.stat().st_size, sha256=digest)
    x = 12 + i * 287
    d.rounded_rectangle((x, 80, x+274, 382), radius=12, fill="#35475b")
    board.paste(result, (x, 75), result)
    hair, outfit = ("Tied hair" if item["hair"] == "tied" else "Loose bob"), ("office blazer" if item["outfit"] == "office" else "casual bomber")
    d.text((x+8, 394), f"{hair} · {outfit}", font=label, fill="#e9f1f7")
assert len({x["sha256"] for x in meta.values()}) == 4
assert len({tuple(x["groundPx"]) for x in meta.values()}) == 1
assert len({tuple(x["faceAnchorPx"]) for x in meta.values()}) == 1
board.save(RENDERS / "studio-wardrobe-contact.jpg", quality=91, optimize=True)
(RENDERS / "studio-wardrobe-evidence.json").write_text(json.dumps(meta,indent=2)+"\n")
print(f"{len(meta)} alpha WebPs, {sum(x['bytes'] for x in meta.values())} bytes total; unchanged face and ground anchors.")
