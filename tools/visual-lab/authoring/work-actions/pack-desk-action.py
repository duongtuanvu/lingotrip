from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import hashlib,json
D=Path(__file__).resolve().parent
m=json.loads((D/'render-reference.json').read_text()); W,H=m['framePx']; N=len(m['frames'])
title='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'; regular='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
atlas=Image.new('RGBA',(4*W,2*H)); seen=set()
def hash(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def proof_frame(p):
    im=Image.open(p).convert('RGBA');assert im.size==(W,H),(p,im.size)
    box=im.getchannel('A').getbbox()
    assert box and min(box[0],box[1],W-box[2],H-box[3])>=2,(p,box)
    x=hash(p);assert x not in seen;seen.add(x)
    return im,box
cache=[]
for f in m['frames']:
    i=f['index'];p=D/f'desk-action-{i:02}.png'
    im,b=proof_frame(p)
    xy=(i%4*W,i//4*H)
    atlas.alpha_composite(im,xy);f['boundsPx']=b;f['sourceSha256']=hash(p);f['atlasFramePx']=(*xy,W,H)
    cache.append(im)
idle,ib=proof_frame(D/'attendant-idle.png')
def save(img,name):
    out=D/(name+'.webp');img.save(out,'WEBP',quality=89,method=6,exact=True)
    assert img.getchannel('A').tobytes()==Image.open(out).convert('RGBA').getchannel('A').tobytes()
    return {'file':out.name,'bytes':out.stat().st_size,'sha256':hash(out),'px':img.size}
m['workAtlas']=save(atlas,'attendant-desk-work')
m['idle']=save(idle,'attendant-upright-idle')
m['idle']['boundsPx']=ib
m['totalWebpBytes']=sum(x['bytes'] for x in (m['workAtlas'],m['idle']))
m['browserAnimation']='UNVERIFIED'
board=Image.new('RGB',(1197,840),'#E9EFEC'); d=ImageDraw.Draw(board)
f=lambda n,b=False:ImageFont.truetype(title if b else regular,n)
d.text((22,13),'LINGOTRIP  /  NHÂN VIÊN LÀM VIỆC TẠI BÀN ĐỨNG',font=f(26,True),fill='#2D444B')
d.text((23,54),'Clip tư thế Blender gốc · chân trụ bất động · chưa đưa vào gameplay',font=f(16),fill='#4D6366')
names=['Đọc','Vươn tay','Sẵn sàng','Chạm phím trái','Chạm phím phải','Kiểm tra','Thu tay']
for i,im in enumerate(cache+[idle]):
    x=24+(i%4)*295;y=84+(i//4)*171
    d.rounded_rectangle((x,y,x+273,y+155),radius=13,fill='#F7F9F6')
    stamp=im.copy();stamp.thumbnail((178,145),Image.Resampling.LANCZOS)
    board.paste(stamp,(x+64,y+2),stamp)
    d.text((x+12,y+122),names[i] if i<N else 'Đứng tự nhiên',font=f(16,True),fill='#3D555A')
for i,(name,label) in enumerate([('read','Đọc màn hình'),('left-tap','Chạm phím trái'),('right-tap','Chạm phím phải')]):
    source=D/f'desk-proof-{name}.png'
    if not source.exists():continue
    im=Image.open(source).convert('RGB');im.save(D/f'desk-proof-{name}.jpg',quality=90,optimize=True)
    im.thumbnail((351,320),Image.Resampling.LANCZOS)
    x=23+i*390;y=440
    d.rounded_rectangle((x,y,x+367,y+340),radius=12,fill='#F7F9F6')
    board.paste(im,(x+(367-im.width)//2,y+5))
    d.text((x+13,y+305),label,font=f(17,True),fill='#3D555A')
board.save(D/'desk-action-contact.jpg',quality=90,optimize=True)
(D/'desk-action-metadata.json').write_text(json.dumps(m,indent=2)+'\n')
print('PASS distinct 7 action frames + upright idle, intact alpha; bytes',m['totalWebpBytes'])
