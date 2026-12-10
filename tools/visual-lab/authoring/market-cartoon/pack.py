"""Crop transparent margins, retaining the ground-point projection. Requires Pillow."""
import json
import sys
from pathlib import Path

from PIL import Image

source, output = map(Path,sys.argv[1:3])
output.mkdir(parents=True,exist_ok=True)
data = {}
for name, entry in json.loads((source/"projection.json").read_text()).items():
    img=Image.open(source/(name+".png")).convert("RGBA")
    left,top,right,bottom=img.getchannel("A").point(lambda a:255 if a>=9 else 0).getbbox()
    margin=7
    crop=(left-margin,top-margin,right+margin,bottom+margin)
    img.crop(crop).save(output/(name+".webp"), quality=88, method=6, exact=True)
    w,h=crop[2]-crop[0],crop[3]-crop[1]
    px,py=entry["pivot"]
    data[name]={"origin":[round((px-crop[0])/w,5),round((py-crop[1])/h,5)],
                "height":round(entry["width"]*h/img.height,3)}
print(json.dumps(data, indent=2))
