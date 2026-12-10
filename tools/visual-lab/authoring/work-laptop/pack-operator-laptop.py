from pathlib import Path
import json,hashlib
from PIL import Image
D=Path(__file__).resolve().parent
m=json.loads((D/'operator-facing-reference.json').read_text())
png=D/'laptop-operator-facing.png'
im=Image.open(png).convert('RGBA');assert im.size==tuple(m['spritePx'])
bbox=im.getchannel('A').getbbox()
assert bbox and min(bbox[0],bbox[1],im.width-bbox[2],im.height-bbox[3])>=2,(bbox,im.size)
out=D/'laptop-operator-facing.webp'
im.save(out,'WEBP',quality=89,method=6,exact=True)
packed=Image.open(out).convert('RGBA')
assert packed.getchannel('A').tobytes()==im.getchannel('A').tobytes()
assert hashlib.sha256((D.parent/'workplace-kit'/'laptop.webp').read_bytes()).hexdigest()!=hashlib.sha256(out.read_bytes()).hexdigest()
bd=Image.new('RGB',(304,352),'#ECF1EF'); bd.paste(packed,(0,0),packed);bd.save(D/'laptop-operator-facing-proof.jpg',quality=89,optimize=True)
m.update(file=out.name,bytes=out.stat().st_size,sha256=hashlib.sha256(out.read_bytes()).hexdigest(),alphaBoundsPx=bbox,
         limitation='Shows screen back from world SW authoring camera, screen geometry faces operator. This image is not a gameplay capture.')
(D/'operator-facing-metadata.json').write_text(json.dumps(m,indent=2)+'\n')
print(m)
