"""Preserve the ground pivot; crop a separately tuned portrait from the same render."""
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw

D = Path(__file__).resolve().parent
reference = json.loads((D / "render-reference.json").read_text())
source = Image.open(D / "coordination-attendant.png").convert("RGBA")
assert source.size == (272, 304)
alpha = source.getchannel("A")
hard = alpha.point(lambda v: 255 if v >= 16 else 0)
bbox = hard.getbbox()
assert bbox and 38 < bbox[1] < 70 and 250 < bbox[3] < 274, bbox
cx, cy = reference["groundPivotPx"]
assert 4 <= bbox[3] - cy <= 28, (bbox, reference["groundPivotPx"])
assert alpha.crop((0, 0, 272, 5)).getbbox() is None
assert alpha.crop((0, 299, 272, 304)).getbbox() is None
assert alpha.crop((0, 0, 15, 304)).getbbox() is None
assert alpha.crop((257, 0, 272, 304)).getbbox() is None
assert alpha.getpixel((0, 0)) == 0
# Ground-plane soles may visually overhang the projected center. Check opaque
# shoe pixels on each side below the pivot; don't bake a cosmetic shadow into alpha.
sole_y0 = int(cy) + 1
sole_y1 = bbox[3]
foot_left = hard.crop((90, sole_y0, int(cx), sole_y1)).getbbox()
foot_right = hard.crop((int(cx), sole_y0, 183, sole_y1)).getbbox()
assert foot_left and foot_right, (foot_left, foot_right)

sprite = D / "coordination-attendant.webp"
source.save(sprite, "WEBP", quality=90, method=6, exact=True)
sprite_decoded = Image.open(sprite).convert("RGBA").getchannel("A")
assert alpha.tobytes() == sprite_decoded.tobytes(), "WebP changed alpha"
portrait = D / "coordination-attendant-portrait.webp"
# This crop is presentation-only. It does not change the world sprite pivot.
crop = (90, 39, 188, 137)
source.crop(crop).resize((128, 128), Image.Resampling.LANCZOS).save(
    portrait, "WEBP", quality=91, method=6, exact=True
)
board = Image.new("RGB", (450, 320), "#172839")
background = Image.new("RGBA", source.size, "#cbded9")
shadow = Image.new("RGBA", source.size)
ImageDraw.Draw(shadow).ellipse((104, 249, 164, 269), fill=(39, 61, 64, 92))
background.alpha_composite(shadow)
background.alpha_composite(source)
board.paste(background.convert("RGB"), (8, 8))
icon = Image.new("RGBA", (128, 128), "#d4e5db")
icon.alpha_composite(Image.open(portrait).convert("RGBA"))
board.paste(icon.convert("RGB"), (306, 28))
board.save(D / "attendant-review.png")

def file_info(path):
    return {"bytes": path.stat().st_size, "sha256": hashlib.sha256(path.read_bytes()).hexdigest()}

reference.update({
    "boundsAlpha16Px": bbox,
    "portraitCropPx": crop,
    "sprite": file_info(sprite),
    "portrait": file_info(portrait),
    "spriteAlphaMatchesOriginalPNG": True,
    "sceneShadowOnly": True,
})
(D / "attendant-metadata.json").write_text(json.dumps(reference, indent=2) + "\n")
(D / "manifest-entry.json").write_text(json.dumps({
    "id": "workplace-coordination-attendant",
    "texture": "textures/" + sprite.name,
    **file_info(sprite),
    "frame": {"width": 272, "height": 304},
    "anchor": {"x": cx, "y": cy},
    "collisionFootprint": None,
    "interactionFootprint": None,
    "provenance": {
        "kind": "original",
        "credit": "LingoTrip original local Blender D06 trial",
        "license": "Original project asset, internal preview scope",
        "source": "Local Blender / distinct warm-uniform workplace attendant",
        "version": "neutral-trial-v1",
    },
}, indent=2) + "\n")
