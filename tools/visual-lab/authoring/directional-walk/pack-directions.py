from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json, hashlib,math
P=Path(__file__).resolve().parent
m=json.loads((P/'projection-reference.json').read_text())
width,height=m['framePx']
dims=(3*width,2*height)
m['atlasPx']=list(dims)
qs=(('nw','Tây Bắc'),('ne','Đông Bắc'),('sw','Tây Nam'),('se','Đông Nam'))
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17)
bold=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
heading=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',27)
board=Image.new('RGB',(1070,824),'#ecf0ed'); dr=ImageDraw.Draw(board)
dr.text((24,16),'LINGOTRIP  /  4 HƯỚNG ĐI BỘ',font=heading,fill='#23373D')
dr.text((25,51),'Bốn góc quay thật trong Blender · 45° / 30° · Không lật ảnh · Không phải gameplay',font=font,fill='#4C6269')
allseen={}
for n,(tag,title) in enumerate(qs):
    info=m['directions'][tag]
    atlas=Image.new('RGBA',dims)
    x0=20+(n%2)*530;y0=85+(n//2)*367
    dr.rounded_rectangle((x0,y0,x0+510,y0+350),radius=16,fill='#f8f9f6')
    dr.text((x0+13,y0+12),f'{tag.upper()}  {title}',font=bold,fill='#2f494e')
    gp=info['groundPivotPx']
    dx,dy=info['labGroundDeltaPx']
    for k in range(m['framesPerDirection']):
        frame=P/f'{tag}-{k:02}.png'
        filehash=hashlib.sha256(frame.read_bytes()).hexdigest()
        assert filehash not in allseen,(tag,k,allseen[filehash])
        allseen[filehash]=(tag,k)
        im=Image.open(frame).convert('RGBA')
        alpha=im.getchannel('A')
        assert im.size==(width,height)
        b=alpha.getbbox()
        assert b and b[0]>=2 and b[1]>=2 and b[2]<=width-2 and b[3]<=height-2,(tag,k,b)
        x,y=k%3*width,k//3*height
        atlas.alpha_composite(im,(x,y))
        px,py=x0+(k%3)*165+8,y0+(k//3)*145+40
        Thumb=(125,139)
        preview=im.resize(Thumb,Image.Resampling.LANCZOS)
        ax,ay=px+gp[0]*Thumb[0]/width,py+gp[1]*Thumb[1]/height
        dr.ellipse((ax-17,ay-6,ax+17,ay+6),fill='#cbd3d0')
        # Real heading vector; coordinates use Lab projected screen delta.
        norm=math.hypot(dx,dy)
        ex,ey=ax+27*dx/norm,ay+27*dy/norm
        dr.line((ax,ay,ex,ey), fill='#507376',width=3)
        theta=math.atan2(ey-ay,ex-ax)
        dr.polygon([(ex,ey),(ex-8*math.cos(theta-.53),ey-8*math.sin(theta-.53)),(ex-8*math.cos(theta+.53),ey-8*math.sin(theta+.53))],fill='#507376')
        board.paste(preview,(px,py),preview)
        dr.text((px+3,py+115),str(k+1),font=font,fill='#527077')
    out=P/f'actor-walk-{tag}.webp'
    atlas.save(out,format='WEBP',quality=89,method=6,exact=True)
    actual=Image.open(out).convert('RGBA')
    assert actual.getchannel('A').tobytes()==atlas.getchannel('A').tobytes()
    info['atlas']=dict(file=out.name,bytes=out.stat().st_size,sha256=hashlib.sha256(out.read_bytes()).hexdigest())
    info['frames']=[{'index':k,'phase':round(k/m['framesPerDirection'],8),'distanceM':round(k*m['strideMetres']/m['framesPerDirection'],8),'atlasRect':[k%3*width,k//3*height,width,height]} for k in range(m['framesPerDirection'])]
board.save(P/'directional-contact-sheet.jpg',quality=89,optimize=True)
m['atlasBytesTotal']=sum(x['atlas']['bytes'] for x in m['directions'].values())
m['frameEvidence']='All 24 unique rendered PNG byte hashes, alpha unchanged after packing, no bounds clipping; shadows shown only in board as separate ellipses.'
m['browserFootSlide']='UNVERIFIED'
(P/'directional-walk-metadata.json').write_text(json.dumps(m,indent=2)+'\n')
print('PASS: four atlases, 24 unique original frames; total bytes:',m['atlasBytesTotal'])
