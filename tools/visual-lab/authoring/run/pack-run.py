from PIL import Image,ImageDraw,ImageChops
import json,hashlib,math
from pathlib import Path
D=Path(__file__).resolve().parent
m=json.loads((D/'run-sw-reference.json').read_text())
W,H=m['cellPx']; cols=5; rows=2
ims=[Image.open(D/f'run-sw-{i:02}.png').convert("RGBA") for i in range(10)]
assert len(ims)==len(m['frames'])==10
assert len(set(hashlib.sha256(im.tobytes()).hexdigest() for im in ims))==10
assert all(im.size==(W,H) and im.getbbox()[0]>=2 and im.getbbox()[1]>=2 and im.getbbox()[2]<=W-2 and im.getbbox()[3]<=H-2 for im in ims)
for half in (m['frames'][:5],m['frames'][5:]):
 assert [frame['contactCount'] for frame in half]==[1,1,1,1,0]
 leadShoe=[next(c for c in f['contacts'] if c['side']==f['leadSide']) for f in half[:4]]
 assert len(set(round(c['shoeCentreRelativeYM']-f['rootTravelM'],5) for c,f in zip(leadShoe,half)))==1
 assert all(c['minMeshZM']==0 for c in leadShoe)
 assert min(c['minMeshZM'] for c in half[-1]['contacts'])>.08
atlas=Image.new("RGBA",(W*cols,H*rows))
for i,j in enumerate(ims): atlas.paste(j,((i%cols)*W,i//cols*H))
asset=D/'adult-run-sw.webp'
atlas.save(asset,'WEBP',quality=89,method=6,exact=True)
assert ImageChops.difference(atlas.getchannel('A'),Image.open(asset).getchannel('A')).getbbox() is None
m['asset']=dict(file=asset.name,sizePx=atlas.size,bytes=asset.stat().st_size,sha256=hashlib.sha256(asset.read_bytes()).hexdigest())
(D/'run-sw-metadata.json').write_text(json.dumps(m,indent=2)+'\n')
S=172
board=Image.new('RGB',(S*5,415),'#24303a')
p=ImageDraw.Draw(board)
for i,(image,f) in enumerate(zip(ims,m['frames'])):
 sample=Image.new('RGBA',(W,H),'#bdc9c2')
 pen=ImageDraw.Draw(sample)
 pen.line((8,247,264,247),fill='#6e847c',width=1)
 pen.line((115,247,157,247),fill='#dfe7e1',width=1)
 sample.alpha_composite(image)
 sample=sample.resize((S,192),Image.Resampling.LANCZOS)
 x=(i%5)*S;y=(i//5)*208
 board.paste(sample,(x,y))
 p.text((x+5,y+193),f'{i:02} {f["stage"]} / contacts {f["contactCount"]}',fill='white')
board.save(D/'run-sw-contact.jpg',quality=91,optimize=True)
# Moving floor reference drawn from authored root travel. The transparent
# sprites themselves do not contain this ground, lifecycle or physics.
frames=[]
for i,(im,f) in enumerate(zip(ims,m['frames'])):
 plane=Image.new('RGBA',(465,375),'#b9c9c5')
 pen=ImageDraw.Draw(plane)
 def pp(x,y):
  return (307+79.32*(x-y),246+39.66*(x+y))
 for v in range(-2,4):
  pen.line((*pp(v,-3),*pp(v,5)),fill='#a2b3ad',width=1)
  pen.line((*pp(-3,v),*pp(4,v)),fill='#a2b3ad',width=1)
 xx,yy=pp(0,f['rootTravelM'])
 pen.ellipse((xx-22,yy-6,xx+22,yy+6),fill='#7d938b' if f['contactCount'] else '#99aaa4')
 plane.alpha_composite(im,(round(xx-136),round(yy-247.2053)))
 pen.text((8,7),f'Original pose {i+1:02}/10 | {f["stage"]}',fill='#22302d')
 frames.append(plane.convert('RGB'))
frames[0].save(D/'run-sw-travel-proof.gif',save_all=True,append_images=frames[1:],loop=0,duration=[f['durationMs'] for f in m['frames']],optimize=True)
print(m['asset'], 'total ms',sum(f['durationMs'] for f in m['frames']))
