from PIL import Image, ImageChops, ImageDraw
from pathlib import Path
import json, hashlib
D=Path(__file__).resolve().parent
meta=json.loads((D/'sofa-dock-reference.json').read_text())
frames=[Image.open(D/f'sofa-dock-{f["index"]:02}.png').convert("RGBA") for f in meta['frames']]
w,h=meta['cellPx']
assert len(frames)==13 and all(i.size==(w,h) for i in frames)
assert len({hashlib.sha256(i.tobytes()).hexdigest() for i in frames})==len(frames)
assert all(i.getbbox()[0]>1 and i.getbbox()[1]>1 and i.getbbox()[2]<w-1 and i.getbbox()[3]<h-1 for i in frames)
strip=Image.new('RGBA',(w*4,h*4),(0,0,0,0))
for i,frame in enumerate(frames):
    strip.paste(frame,((i%4)*w,(i//4)*h))
out=D/'sofa-dock-atlas.webp'
strip.save(out,'WEBP',quality=89,method=6,exact=True)
encoded=Image.open(out).convert("RGBA")
assert ImageChops.difference(encoded.getchannel("A"),strip.getchannel("A")).getbbox() is None
meta['asset']={'file':out.name,'bytes':out.stat().st_size,'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'sheetSizePx':strip.size}
S=Image.open(D/'actor-sofa-sit-stand.webp').convert('RGBA').crop((0,0,w,h))
assert ImageChops.difference(S.getchannel('A'),frames[-1].getchannel('A')).getbbox() is None
meta['terminalSitFrameAlphaMatch']=True
(D/'sofa-dock-metadata.json').write_text(json.dumps(meta,indent=2)+'\n')
sofa=Image.open(D/'apartment-sofa-calibrated.webp').convert('RGBA')
def proof(frame):
    panel=Image.new("RGBA",(294,310),"#c4cdcb")
    # Sofa world centre sits +0.34 model Y behind held actor reference.
    panel.alpha_composite(sofa,(38,-13))
    panel.alpha_composite(frame,(11,0))
    return panel.convert('RGB')
proofs=[proof(frame) for frame in frames]
board=Image.new('RGB',(5*146,3*171),'#2b3740')
for i,p in enumerate(proofs):
    x=(i%5)*146;y=(i//5)*171
    board.paste(p.resize((146,153),Image.Resampling.LANCZOS),(x,y))
    ImageDraw.Draw(board).text((x+7,y+154),f'{i:02}  {meta["frames"][i]["yaw"]} deg',fill='white')
board.save(D/'sofa-dock-contact.jpg',quality=90,optimize=True)
proofs[0].save(D/'sofa-dock-loop.gif',save_all=True,append_images=proofs[1:]+proofs[-2:0:-1],loop=0,duration=[f['durationMs'] for f in meta['frames']]+[f['durationMs'] for f in meta['frames'][-2:0:-1]], optimize=True)
print(meta['asset'])
