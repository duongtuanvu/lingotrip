from PIL import Image,ImageDraw,ImageFont,ImageChops,ImageStat
from pathlib import Path
import hashlib,json
D=Path(__file__).resolve().parent
options=[('a','SOFT COZY MODERN','Fabric · sage · matte warm stone','#849C8D'),
         ('b','PREMIUM MODERN CHIBI','Satin · slate · blue glass','#7F9EB0'),
         ('c','STYLIZED URBAN LIFE','Pavers · cool ink · restrained coral','#C28070')]
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def ft(size,b=False):return ImageFont.truetype(bold if b else font,size)
images={}
metrics={}
for tag,name,subtitle,swatch in options:
    source=D/f'comparison-{tag}.png'
    im=Image.open(source).convert('RGB')
    assert im.size==(746,576)
    images[tag]=im
    jpg=D/f'comparison-{tag}.jpg'
    im.save(jpg,quality=91,optimize=True)
    metrics[tag]={
        'name':name,'sourceDimensions':[746,576],
        'sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),
        'sourceBytes':source.stat().st_size,'jpgBytes':jpg.stat().st_size,
        'meanRgb':[round(x,1) for x in ImageStat.Stat(im).mean],
    }
assert len(set(x['sourceSha256'] for x in metrics.values()))==3
pixel_delta={tag1+tag2:[round(n,2) for n in ImageStat.Stat(ImageChops.difference(images[tag1],images[tag2])).mean] for tag1,tag2 in [('a','b'),('a','c'),('b','c')]}
(D/'measurements.json').write_text(json.dumps({'camera':{'projection':'orthographic','elevation':39,'azimuth':28,'orthoScale':4.27,'target':[-.02,.41,.83]},'sampling':'CPU Cycles, 40 samples, Blender 4.3.2, no denoising','files':metrics,'meanCloselyMatchedPixelDifferenceRgb':pixel_delta,'scope':'Offline concept renders, not browser or runtime performance'},indent=2)+'\n')
im=Image.new('RGB',(1564,557),'#EDF0EF')
d=ImageDraw.Draw(im)
d.text((25,20),'LINGOTRIP    /    MODERN SOFT CHIBI',font=ft(30,True),fill='#23363B')
d.text((26,62),'Same lobby, furniture and cast. Same orthographic camera. Original Blender studies, not gameplay.',font=ft(18),fill='#4B6066')
for i,(tag,name,subtitle,swatch) in enumerate(options):
    x=23+i*510
    d.rounded_rectangle((x,104,x+497,532),radius=17,fill='#F7F9F8')
    view=images[tag].resize((477,368),Image.Resampling.LANCZOS)
    im.paste(view,(x+10,114))
    d.rounded_rectangle((x+11,489,x+41,519),radius=8,fill=swatch)
    d.text((x+19,493),tag.upper(),font=ft(17,True),fill='#192B2D')
    d.text((x+50,488),name,font=ft(16,True),fill='#3F535A')
    d.text((x+50,508),subtitle,font=ft(14),fill='#485E64')
im.save(D/'matched-style-comparison.jpg',quality=90,optimize=True)
print(json.dumps(metrics))
print('all pairs absolute RGB mean deltas:',pixel_delta)
