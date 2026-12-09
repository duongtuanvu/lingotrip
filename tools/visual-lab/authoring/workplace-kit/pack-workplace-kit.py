from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json, hashlib
D=Path(__file__).resolve().parent
metrics=json.loads((D/'model-reference.json').read_text())
board=Image.new('RGB',(845,1213),'#EEF1EF')
draw=ImageDraw.Draw(board)
regular='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def font(size,heading=False):return ImageFont.truetype(bold if heading else regular,size)
draw.text((24,18),'LINGOTRIP  /  CAFÉ + WORKPLACE ART KIT',font=font(28,True),fill='#24383D')
draw.text((25,56),'Original standalone Blender rasters · Matching camera and height references · Not gameplay',font=font(17),fill='#435E65')
for i,(name,info) in enumerate(metrics.items()):
    im=Image.open(D/(name+'.png')).convert('RGBA')
    assert im.size==(info['width'],info['height'])
    alpha=im.getchannel('A')
    bb=alpha.getbbox()
    assert bb and bb[0]>=2 and bb[1]>=2 and bb[2]<=im.width-2 and bb[3]<=im.height-2,(name,bb)
    out=D/(name+'.webp')
    im.save(out,'WEBP',quality=89,method=6,exact=True)
    exported=Image.open(out).convert('RGBA')
    assert exported.getchannel('A').tobytes()==alpha.tobytes(),name
    info.update(file=out.name,bytes=out.stat().st_size,sha256=hashlib.sha256(out.read_bytes()).hexdigest(),alphaBoundsPx=bb)
    x=20+i%3*274
    y=96+i//3*370
    draw.rounded_rectangle((x,y,x+254,y+348),radius=16,fill='#F8F9F6')
    a=im.resize((237,274),Image.Resampling.LANCZOS)
    board.paste(a,(x+9,y+12),a)
    draw.text((x+13,y+295),name.replace('-',' ').capitalize(),font=font(17,True),fill='#3C5459')
    a,b=info['modelFootprintM']
    draw.text((x+13,y+321),f'{a:g} × {b:g} m · {info["bytes"]/1024:.1f} KiB',font=font(15),fill='#495E65')
board.save(D/'workplace-kit-contact.jpg',quality=89,optimize=True)
(D/'workplace-kit-metadata.json').write_text(json.dumps({'camera':{'type':'orthographic','elevationDegrees':30,'azimuthDegrees':45},'assets':metrics},indent=2)+'\n')
print('PASS: all output files are genuine cropped RGBA renders with unchanged alpha; WebP bytes:',sum(v['bytes'] for v in metrics.values()))
