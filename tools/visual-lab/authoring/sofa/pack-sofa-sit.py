from pathlib import Path
import json,hashlib
from PIL import Image,ImageDraw,ImageFont
D=Path(__file__).resolve().parent
m=json.loads((D/'sofa-action-reference.json').read_text())
W,H=m['cellPx']
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def F(s,b=False):return ImageFont.truetype(bold if b else font,s)
atlas=Image.new('RGBA',(4*W,2*H));board=Image.new('RGB',(1165,843),'#ECF1ED');d=ImageDraw.Draw(board)
d.text((21,12),'LINGOTRIP / NGỒI XUỐNG VÀ ĐỨNG LÊN',font=F(25,True),fill='#284349')
d.text((22,51),'Bản dựng Blender · duy trì điểm neo và vị trí bàn chân · chưa phải gameplay',font=F(16),fill='#456169')
seen=set();frames=[]
labels=['Đứng yên','Chuẩn bị','Hạ người','Chạm đệm','Ngồi trên ghế','Chuẩn bị đứng','Đứng lên','Về tư thế đứng']
for i,s in enumerate(m['poses']):
    p=D/f'actor-sofa-{i:02}.png'
    sig=hashlib.sha256(p.read_bytes()).hexdigest();assert sig not in seen;seen.add(sig)
    im=Image.open(p).convert('RGBA');assert im.size==(W,H)
    b=im.getchannel('A').getbbox()
    assert b and min(b[0],b[1],W-b[2],H-b[3])>=2,(i,b)
    off=(i%4*W,i//4*H)
    atlas.alpha_composite(im,off);s['framePx']=[*off,W,H];s['sha256']=sig;s['alphaBoundsPx']=b
    tile=Image.new('RGB',(W,H+20),'#ECF1ED')
    t=ImageDraw.Draw(tile);t.ellipse((116,240,157,254),fill='#D4DDD7')
    tile.paste(im,(0,0),im);t.text((12,13),labels[i],font=F(16),fill='#38565A')
    t.text((12,H-1),'Khung tư thế Blender',font=F(14),fill='#536C6E');frames.append(tile)
    px,py=22+i%4*287,85+i//4*172
    d.rounded_rectangle((px,py,px+270,py+152),radius=12,fill='#F7F9F6')
    thumb=im.copy();thumb.thumbnail((141,138),Image.Resampling.LANCZOS)
    board.paste(thumb,(px+(270-thumb.width)//2,py+1),thumb)
    d.text((px+12,py+121),labels[i],font=F(16,True),fill='#446063')
for i,(name,label) in enumerate([('standing','Trước khi ngồi'),('seated','Hông chạm đệm'),('about-to-stand','Nghiêng người để đứng lên')]):
    source=D/f'sofa-proof-{name}.png'
    im=Image.open(source).convert('RGB');im.save(D/f'sofa-proof-{name}.jpg',quality=89,optimize=True)
    im.thumbnail((350,306),Image.Resampling.LANCZOS)
    px,py=22+i*381,430
    d.rounded_rectangle((px,py,px+361,py+356),radius=14,fill='#F7F9F6')
    board.paste(im,(px+(361-im.width)//2,py+5))
    d.text((px+14,py+316),label,font=F(16,True),fill='#446063')
board.save(D/'sofa-sit-contact.jpg',quality=90,optimize=True)
out=D/'actor-sofa-sit-stand.webp'
atlas.save(out,'WEBP',quality=89,method=6,exact=True)
assert atlas.getchannel('A').tobytes()==Image.open(out).convert('RGBA').getchannel('A').tobytes()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
m['atlas']={'file':out.name,'dimensionsPx':atlas.size,'bytes':out.stat().st_size,'sha256':sha(out)}
m['browser']='UNVERIFIED';m['posesCount']=len(seen)
t=[p['atMs'] for p in m['poses']]
frames[0].save(D/'sofa-sit-render-loop.gif',save_all=True,append_images=frames[1:],duration=[b-a for a,b in zip(t,t[1:])]+[150],loop=0,optimize=True)
(D/'sofa-action-metadata.json').write_text(json.dumps(m,indent=2)+'\n')
print(m['atlas'])
