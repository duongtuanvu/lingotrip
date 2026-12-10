from pathlib import Path
import hashlib,json
from PIL import Image,ImageDraw,ImageFont
D=Path(__file__).resolve().parent
info=json.loads((D/'door-motion-reference.json').read_text())
W,H=info['framePx'];source=[]
atlas=Image.new('RGBA',(3*W,2*H))
sheet=Image.new('RGB',(1047,816),'#edf1ee')
pen=ImageDraw.Draw(sheet)
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
f=lambda size,b=False:ImageFont.truetype(bold if b else font,size)
pen.text((22,13),'LINGOTRIP / CHUYỂN ĐỘNG CỬA GỖ',font=f(28,True),fill='#29464D')
pen.text((24,53),'Bản thử Blender · cùng khung, ngưỡng cửa và bản lề · không phải gameplay',font=f(16),fill='#4B6568')
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
clips=[]
for frame in info['poses']:
    i=frame['index'];path=D/f'wood-door-open-{i:02}.png'
    source.append(sha(path))
    q=Image.open(path).convert('RGBA');assert q.size==(W,H)
    bounds=q.getchannel('A').getbbox()
    assert bounds and min(bounds[0],bounds[1],W-bounds[2],H-bounds[3])>=2,(i,bounds)
    pp=(i%3*W,i//3*H)
    atlas.alpha_composite(q,pp)
    frame.update(atlasFramePx=[*pp,W,H],alphaBoundsPx=bounds,renderSha256=source[-1])
    px,py=22+i%3*343,90+i//3*355
    pen.rounded_rectangle((px,py,px+321,py+332),radius=14,fill='#F8F9F4')
    th=q.copy();th.thumbnail((250,276),Image.Resampling.LANCZOS)
    sheet.paste(th,(px+(321-th.width)//2,py+10),th)
    pen.text((px+13,py+298),f'{i+1} / {len(info["poses"])}   ·   {frame["degrees"]}°',font=f(18,True),fill='#41585C')
    clip=Image.new('RGB',(304,352),'#edf1ee');clip.paste(q,(0,0),q)
    v=ImageDraw.Draw(clip)
    v.text((9,12),f'{frame["degrees"]}°  ·  Blender render',font=f(14),fill='#49636B')
    clips.append(clip)
assert len(source)==len(set(source))==6
name=D/'apartment-wood-door-open.webp'
atlas.save(name,'WEBP',quality=89,method=6,exact=True)
assert atlas.getchannel('A').tobytes()==Image.open(name).convert('RGBA').getchannel('A').tobytes()
sheet.save(D/'door-motion-contact.jpg',quality=89,optimize=True)
loop=clips+clips[-2:0:-1]
timings=[frame['durationMs'] for frame in info['poses']]
clips[0].save(D/'door-motion-render-loop.gif',save_all=True,append_images=loop[1:],duration=timings+timings[-2:0:-1],loop=0,optimize=True)
info['atlas']={'name':name.name,'px':atlas.size,'bytes':name.stat().st_size,'sha256':sha(name)}
info['runtime']='UNVERIFIED; no physical traversal, collision or door state authored.'
(D/'door-motion-metadata.json').write_text(json.dumps(info,indent=2)+'\n')
print(info['atlas'])
