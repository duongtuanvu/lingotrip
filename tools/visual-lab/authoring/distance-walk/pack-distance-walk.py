"""Create the preview atlas from six verified alpha PNGs."""

from hashlib import sha256
from pathlib import Path
from PIL import Image, ImageDraw
import runpy
import json

pose = runpy.run_path("walk-cycle.py")["foot_pose"]
images = []
for index in range(6):
    with Image.open(f"walk-{index:02}.png") as original:
        frame = original.convert("RGBA")
    assert frame.size == (272, 304)
    assert frame.getchannel("A").getextrema() == (0, 255)
    images.append(frame)
assert len({sha256(frame.tobytes()).hexdigest() for frame in images}) == 6
atlas = Image.new("RGBA", (816, 608))
board = Image.new("RGB", (816, 664), "#e8eaf0")
for index, frame in enumerate(images):
    x, y = (index % 3) * 272, (index // 3) * 304
    atlas.paste(frame, (x, y))
    board_y = y + (index // 3) * 28
    board.paste(frame, (x, board_y), frame)
    ImageDraw.Draw(board).text((x + 15, board_y + 288), f"Frame {index + 1} / 6", fill="#243541")
atlas.save("distance-walk.webp", "WEBP", lossless=False, quality=92, method=6)
board.save("distance-walk-frames.jpg", quality=84, optimize=True)
with Image.open("distance-walk.webp") as decoded:
    assert decoded.convert("RGBA").getchannel("A").tobytes() == atlas.getchannel("A").tobytes()
report = {
    "strideMetres": 0.8,
    "framePx": [272, 304],
    "atlasPx": [816, 608],
    "cameraElevationDegrees": 39,
    "viewAzimuthDegrees": 64,
    "frames": [
        {"phase": index / 6, "left": pose(index / 6, offset=0), "right": pose(index / 6, offset=0.5)}
        for index in range(6)
    ],
    "browserFootSlide": "UNVERIFIED",
}
for file in ("distance-walk.webp", "distance-walk-frames.jpg"):
    raw = Path(file).read_bytes()
    report[file] = {"bytes": len(raw), "sha256": sha256(raw).hexdigest()}
Path("measurements.json").write_text(json.dumps(report, indent=2) + "\n")
