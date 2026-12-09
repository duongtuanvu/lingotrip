"""Produce local WebP files and a board with genuine raster face crops."""
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
RENDERS = ROOT / "renders"
ASSETS = RENDERS / "textures"
ASSETS.mkdir(exist_ok=True)
BASELINE = ROOT.parent.parent / "character-studio/assets/female-tied-office.webp"
meta = json.loads((RENDERS / "render-metadata.json").read_text())
board = Image.new("RGB", (990, 478), "#171f2c")
d = ImageDraw.Draw(board)
fonts = "/usr/share/fonts/truetype/dejavu/"
heading = ImageFont.truetype(fonts + "DejaVuSans-Bold.ttf", 22)
label = ImageFont.truetype(fonts + "DejaVuSans.ttf", 17)
d.text((18, 14), "LINGOTRIP / D02 — FIXED VIEWS & REAL EXPRESSIONS", font=heading, fill="#e9f1f7")
d.text((19, 46), "Same adult identity and outfit · 39° elevation · enlarged face crops from local renders", font=label, fill="#bbcad6")
for i, (key, item) in enumerate(meta.items()):
    png = RENDERS / (key + ".png")
    # Keep the original shipped RC portrait as the baseline icon, rather than
    # add a duplicate. Both it and the five new options enter this evidence.
    is_baseline = key.endswith("original-neutral")
    out = BASELINE if is_baseline else ASSETS / (key + ".webp")
    src = Image.open(png).convert("RGBA")
    if not is_baseline:
        src.save(out,"WEBP",quality=91,method=6,exact=True)
    result = Image.open(out).convert("RGBA")
    assert result.size == src.size == (272,304)
    assert src.getchannel("A").tobytes() == result.getchannel("A").tobytes()
    bbox = result.getbbox()
    assert bbox and all(0<x<n for x,n in zip(bbox,(272,304,272,304)))
    item.update(file=out.name, sizePx=[272,304], alphaBoundsPx=bbox, bytes=out.stat().st_size,
        sha256=hashlib.sha256(out.read_bytes()).hexdigest())
    face_x, face_y = item["faceAnchorPx"]
    head = result.crop((face_x-42, face_y-43, face_x+42, face_y+26)).resize((210,173),Image.Resampling.LANCZOS)
    x, y = 12+(i%3)*326, 74+(i//3)*197
    d.rounded_rectangle((x,y,x+312,y+170), radius=12, fill="#35475b")
    board.paste(head,(x+54,y-2),head)
    d.text((x+9,y+172), f'{item["azimuthDegrees"]:+}° · {item["expression"].capitalize()}', font=label, fill="#e9f1f7")
assert len({x["sha256"] for x in meta.values()})==6
assert len({tuple(x["groundPx"]) for x in meta.values()})==1
board.save(RENDERS/"studio-faces-contact.jpg", quality=91, optimize=True)
(RENDERS/"studio-faces-evidence.json").write_text(json.dumps(meta,indent=2)+"\n")
print("Six poses in a 2×3 matrix (five new, one reused). New assets:",sum(item["bytes"] for item in meta.values() if item["file"]!="female-tied-office.webp"),"bytes")
