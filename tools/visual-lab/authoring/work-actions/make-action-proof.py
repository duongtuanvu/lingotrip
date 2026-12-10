"""Loop the authored alpha frames; not a gameplay recording."""
import json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
D=Path(__file__).resolve().parent
r=json.loads((D/'desk-action-metadata.json').read_text())
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)
note=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13)
frames=[]
vi=['Đọc màn hình','Vươn tay','Đặt tay trên bàn phím','Chạm phím trái','Chạm phím phải','Kiểm tra màn hình','Thu tay']
for row in r['frames']:
 i=row['index']
 canvas=Image.new('RGB',(300,325),'#EEF2EF')
 pen=ImageDraw.Draw(canvas);pen.ellipse((129,241,171,255),fill='#CCD8D1')
 im=Image.open(D/f'desk-action-{i:02}.png').convert('RGBA')
 canvas.paste(im,(14,0),im)
 pen.text((12,10),vi[i],font=font,fill='#2E4B4C')
 pen.text((12,300),'Mẫu Blender, không phải gameplay',font=note,fill='#465E63')
 frames.append(canvas)
frames[0].save(D/'desk-action-render-loop.gif',save_all=True,append_images=frames[1:],duration=[row['durationMs'] for row in r['frames']],loop=0,optimize=True)
