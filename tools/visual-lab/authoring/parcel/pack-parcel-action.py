from PIL import Image,ImageChops,ImageDraw
from pathlib import Path
import json,hashlib
D=Path(__file__).resolve().parent
meta=json.loads((D/'parcel-reference.json').read_text())
frames=[Image.open(D/f'actor-parcel-{f["index"]:02}.png').convert("RGBA") for f in meta['frames']]
parcel=Image.open(D/'small-kraft-parcel.png').convert("RGBA")
W,H=meta['cellPx']; cols=4; rows=3
assert len(frames)==11 and all(im.size==(W,H) for im in [*frames,parcel])
assert len({hashlib.sha256(i.tobytes()).hexdigest() for i in frames})==11
assert all(1<im.getbbox()[0] and 1<im.getbbox()[1] and im.getbbox()[2]<W-1 and im.getbbox()[3]<H-1 for im in [*frames,parcel])
sheet=Image.new('RGBA',(W*cols,H*rows))
for i,im in enumerate(frames):sheet.paste(im,((i%cols)*W,(i//cols)*H))
meta['assets']=[]
for im,name in [(sheet,'adult-parcel-pick-carry.webp'),(parcel,'small-kraft-parcel.webp')]:
 p=D/name; im.save(p,'WEBP',quality=89,method=6,exact=True)
 m=Image.open(p)
 assert ImageChops.difference(m.getchannel("A"),im.getchannel("A")).getbbox() is None
 meta['assets'].append(dict(file=name,sizePx=im.size,bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest()))
proofs=[(idx,Image.open(D/f'proof-parcel-{idx:02}.png').convert('RGB')) for idx in (0,3,6,8,10)]
board=Image.new('RGB',(W*3,(H+22)*2),'#2b3641')
for n,(idx,im) in enumerate(proofs):
 x=(n%3)*W; y=(n//3)*(H+22)
 board.paste(im,(x,y))
 ImageDraw.Draw(board).text((x+8,y+H+5),f'{idx:02}  {meta["frames"][idx]["name"]}',fill='white')
board.save(D/'parcel-action-contact.jpg',quality=90,optimize=True)
(D/'parcel-act-metadata.json').write_text(json.dumps(meta,indent=2)+'\n')
print(meta['assets'])
