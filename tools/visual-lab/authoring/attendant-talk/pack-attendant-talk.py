from pathlib import Path
from PIL import Image,ImageChops,ImageDraw
import hashlib,json
D=Path(__file__).resolve().parent
src=D.parent/'lingo-park-phone-candidate'/'tools/visual-lab/packs/premium/textures/coordination-attendant.webp'
meta=json.loads((D/'attendant-talk-reference.json').read_text())
W,H=meta['cellPx']
ims=[Image.open(D/f'attendant-talk-{i:02}.png').convert('RGBA') for i in range(5)]
live=Image.open(src).convert('RGBA')
assert live.size==(W,H) and all(i.size==(W,H) and i.getbbox() for i in ims)
assert len({hashlib.sha256(i.tobytes()).hexdigest() for i in ims})==5
assert all(b[0]>=2 and b[1]>=2 and b[2]<=W-2 and b[3]<=H-2 for b in (f.getbbox() for f in ims))
sameAlpha=ImageChops.difference(ims[0].getchannel('A'),live.getchannel('A')).getbbox() is None
assert sameAlpha,"rendered neutral alpha must match existing Lab geometry"
assert all(f.getchannel('A').crop((0,228,W,H)).tobytes()==ims[0].getchannel('A').crop((0,228,W,H)).tobytes() for f in ims),"feet region differs"
s=Image.new('RGBA',(W*3,H*2))
for i,im in enumerate(ims):s.paste(im,((i%3)*W,(i//3)*H))
art=D/'attendant-talk.webp'
s.save(art,'WEBP',quality=89,method=6,exact=True)
assert ImageChops.difference(s.getchannel("A"),Image.open(art).getchannel("A")).getbbox() is None
meta['asset']={'file':art.name,'sheetSizePx':s.size,'frameCount':5,'bytes':art.stat().st_size,'sha256':hashlib.sha256(art.read_bytes()).hexdigest()}
meta['neutralAlphaMatchesExistingLab']=sameAlpha
meta['fixedFeetAlphaRegionPx']=[0,228,W,H]
meta['existingLabAssetSha256']=hashlib.sha256(src.read_bytes()).hexdigest()
(D/'attendant-talk-metadata.json').write_text(json.dumps(meta,indent=2)+'\n')
board=Image.new('RGB',(3*W,2*(H+23)),'#28343e')
draw=ImageDraw.Draw(board)
for n,im in enumerate(ims):
 panel=Image.new('RGBA',(W,H),'#c0cac4')
 pen=ImageDraw.Draw(panel)
 pen.ellipse((114,244,159,256),fill='#95a69a'); panel.alpha_composite(im)
 x=(n%3)*W;y=(n//3)*(H+23)
 board.paste(panel,(x,y));draw.text((x+8,y+H+5),meta['frames'][n]['name'],fill='white')
board.save(D/'attendant-talk-contact.jpg',quality=90,optimize=True)
# Face only crop gives legible evidence rather than exaggerated mouth on gameplay.
crop=Image.new("RGB",(5*165,172),'#273640')
draw=ImageDraw.Draw(crop)
for i,im in enumerate(ims):
 comp=Image.new('RGBA',(W,H),'#ccd4cf');comp.alpha_composite(im)
 face=comp.crop((96,48,172,124)).resize((150,150),Image.Resampling.LANCZOS)
 x=i*165;crop.paste(face,(x+6,0));draw.text((x+7,153),meta['frames'][i]['name'],fill='white')
crop.save(D/'attendant-talk-face-detail.jpg',quality=92,optimize=True)
print(meta['asset'],meta['existingLabAssetSha256'])
