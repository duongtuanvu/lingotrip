"""Generate labeled contact boards from actual Chromium scene captures, no redraw."""
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

folder = Path(sys.argv[1])
data = json.loads((folder / "results.json").read_text())
assert len(data["samples"]) == 6, "Report only a completed paired comparison."
try:
    font = ImageFont.truetype("DejaVuSans.ttf", 17)
    title = ImageFont.truetype("DejaVuSans-Bold.ttf", 22)
except OSError:
    font = title = ImageFont.load_default()
styles = [("cozy", "A · Soft Cozy"), ("premium", "B · Premium"), ("urban", "C · Urban")]
views = [("park-day", "Công viên · điểm xuất phát"), ("behind-tree", "Đi phía sau cây"), ("front-tree", "Đi phía trước cây"), ("park-evening", "Công viên · buổi tối"), ("street-day", "Phố · trước khi bấm cửa"), ("apartment-day", "Căn hộ · qua cửa sảnh thật"), ("apartment-evening", "Căn hộ · buổi tối")]
for profile in ("desktop", "touch-375"):
    w,h = 312,234 if profile == "desktop" else 492
    board = Image.new("RGB", (3*w+64, 104+len(views)*(h+38)+12), "#172632")
    d=ImageDraw.Draw(board)
    d.text((20,15), f"LingoTrip · {data['label']} · {profile}", font=title, fill="#f5fffc")
    d.text((20,48), "Cùng đường đi và camera · ảnh thật từ Chromium", font=font, fill="#b5dbc9")
    for j,(_,name) in enumerate(styles):
        d.text((20+j*(w+12),76),name,font=font,fill="#f5fffc")
    for i,(key,text) in enumerate(views):
        y=104+i*(h+38)
        d.text((20,y),text,font=font,fill="#f5fffc")
        for j,(style,_) in enumerate(styles):
            image=Image.open(folder/f"{profile}-{style}-{key}.jpg").convert("RGB")
            image.thumbnail((w,h),Image.Resampling.LANCZOS)
            x=20+j*(w+12)
            board.paste(image,(x+(w-image.width)//2,y+27+(h-image.height)//2))
    board.save(folder/f"{profile}-ABC-board.jpg",quality=84,optimize=True)
