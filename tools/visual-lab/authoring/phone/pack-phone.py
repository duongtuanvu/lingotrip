from PIL import Image, ImageChops, ImageDraw
from pathlib import Path
import json,hashlib
D=Path(__file__).resolve().parent
m=json.loads((D/'phone-action-reference.json').read_text())
w,h=m['cellPx']
m['assets']=[]
for tag in ('actor','prop','grip'):
 ims=[Image.open(D/f'phone-{tag}-{i:02}.png').convert('RGBA') for i in range(6)]
 assert all(im.size==(w,h) and im.getbbox() for im in ims),tag
 assert all(b[0]>=2 and b[1]>=2 and b[2]<=w-2 and b[3]<=h-2 for b in [im.getbbox() for im in ims]),tag
 cells=Image.new('RGBA',(3*w,2*h))
 for j,im in enumerate(ims):cells.paste(im,((j%3)*w,(j//3)*h))
 p=D/f'study-phone-{tag}.webp'
 cells.save(p,'WEBP',quality=89,method=6,exact=True)
 assert ImageChops.difference(cells.getchannel('A'),Image.open(p).getchannel('A')).getbbox() is None
 m['assets'].append(dict(file=p.name,sizePx=cells.size,bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest(), distinctAlphaSamples=len({hashlib.sha256(im.getchannel('A').tobytes()).hexdigest() for im in ims})))
proofs=Image.new('RGB',(2*w,2*(h+22)),'#293540')
for j,i in enumerate((0,2,3,4)):
 sample=Image.open(D/f'phone-proof-{i:02}.png').convert('RGB')
 x=(j%2)*w; y=(j//2)*(h+22)
 proofs.paste(sample,(x,y))
 ImageDraw.Draw(proofs).text((x+8,y+h+4),m['frames'][i]['stage'],fill='white')
proofs.save(D/'phone-action-contact.jpg',quality=91,optimize=True)
(D/'phone-action-metadata.json').write_text(json.dumps(m,indent=2)+'\n')
print(m['assets'])
