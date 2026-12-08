from pathlib import Path
from xml.sax.saxutils import escape
P=Path('apps/web/public/art');P.mkdir(parents=True,exist_ok=True)
def svg(key,w,h,contents):
 (P/(key+'.svg')).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'+contents+'</svg>\n')
def p(d, fill, stroke='none', sw=1):
 return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>'
def oval(cx,cy,rx,ry,c,o=1):
 return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{c}" opacity="{o}"/>'
def rect(x,y,w,h,c,rx=0):
 return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{c}"/>'
def cap(x,y,value,color='#f8e9c9',fs=11):
 return f'<text x="{x}" y="{y}" font-family="sans-serif" font-size="{fs}" font-weight="bold" fill="{color}">{escape(value)}</text>'
shape=oval(103,135,90,12,'#233d36',.24)
def glass(x,y):
 return p(f'M{x} {y}l24-10v26l-24 10z','#9bb9ac','#577d76',2)+p(f'M{x+3} {y+4}l12-5v2l-12 5z','#d9e7bc')
svg('terminal',210,153,shape+
 p('M13 62l111-48 72 35v68l-105 29-78-41z','#b8caca','#557477',2)+
 p('M91 88l105-39v68l-105 29z','#849e9f')+
 p('M7 58l116-47 80 33-110 48z','#dde6d5','#779696',3)+
 p('M27 64l93-38 56 24-92 36z','#97c3bf','#729894',2)+
 ''.join(glass(105+i*27,98-i*9) for i in range(3))+
 p('M18 68l55 29v20l-55-26z','#4e7471')+cap(27,87,'PEK','#ffdfad',12))
svg('train',216,118,oval(106,102,99,13,'#243e37',.23)+
 p('M11 69l133-58 58 26v43L67 116 11 98z','#89aaa7','#486b67',2)+
 p('M10 68l136-56 57 24-137 56z','#e5ebd3')+
 p('M67 92l135-56v44L67 116z','#dce4d0')+
 p('M66 107l136-42v5L66 112z','#b85b52')+
 ''.join(glass(73+i*25,91-i*10) for i in range(4))+
 p('M15 72l43 17v17L15 92z','#3d686b')+cap(22,85,'EXP', '#f8dfab',8))
svg('streetfront',193,128,oval(93,113,83,12,'#263e35',.19)+
 p('M21 53l73-37 77 35v55l-77 19-73-21z','#d0bfa2')+
 p('M94 78l77-27v55l-77 19z','#b58f79')+p('M14 49l80-37 84 34-84 41z','#6e8e86')+
 ''.join(glass(99+i*25,80-i*7) for i in range(3))+
 p('M26 66l54 24v14l-54-24z','#477b70')+cap(35,83,'DONGCHENG','#f5daad',8))
base=(P/'building.svg').read_text()
svg('siheyuan',218,162,base.split('>',1)[1].rsplit('</svg>',1)[0].replace('#567a65','#6b7779').replace('#416453','#51656a').replace('#e9d9a9','#d1bca6').replace('#cba57c','#918476').replace('#d79068','#b54b40'))
svg('redgate',218,162,base.split('>',1)[1].rsplit('</svg>',1)[0].replace('#567a65','#deaa58').replace('#416453','#ad7443').replace('#455b4f','#6d5945').replace('#f4dec0','#b55641').replace('#e3b785','#9d4536').replace('#e9d9a9','#e4c2a2'))
svg('counter',161,107,oval(81,97,70,9,'#243b36',.21)+
 p('M15 46l69-28 58 27v30l-70 22-57-24z','#926f59')+
 p('M15 46l69-28 58 27-70 27z','#eee2bb','#b28d6d',2)+
 p('M72 72l70-27v30L72 97z','#bd8c6b')+
 p('M68 37l26-10 16 7-27 11z','#677e77')+p('M86 22v17l15-5V17z','#50645f')+
 p('M35 39l18-7 10 6-18 7z','#e8b879')+cap(82,77,'CHECK-IN','#f7dfad',9))
svg('dining',149,102,oval(78,87,67,12,'#233c32',.2)+
 p('M32 53h7v35h-7zm78 0h7v33h-7z','#76514a')+
 oval(76,54,52,23,'#7f5f50')+oval(76,50,52,23,'#d6a779')+
 oval(53,50,13,8,'#eee5bd')+oval(92,44,14,8,'#eee5bd')+oval(66,60,11,7,'#edd3a5')+
 oval(53,48,8,4,'#a46a56')+oval(93,43,8,4,'#7d9a67')+
 p('m92 57 24 7m-22-4 25 6','none','#5b594a',2))
svg('marketstall',173,130,oval(88,114,72,10,'#233c32',.23)+
 p('M26 64h6v48h-6zm117-7h6v54h-6z','#835a4c')+
 p('M24 77l65-27 60 23v30l-69 20-56-22z','#c2a174')+
 p('M15 49l71-31 77 30-76 25z','#c66b56','#a55e52',2)+
 ''.join(p(f'M{25+i*22} {45+i*4}l58-25 10 4-58 26z','#ecd6a2') for i in range(4))+
 ''.join(oval(43+i*13,82+i*3,7,4,['#db9f55','#b85d52','#85a56e'][i%3]) for i in range(7)))
svg('shelf',156,116,oval(77,101,70,10,'#233d36',.2)+
 p('M18 35l100-22 18 14v67l-100 17-18-14z','#d6b37e','#93775f',2)+
 p('M35 44l101-17v64L35 109z','#eee2b9')+
 ''.join(p(f'M40 {51+j*19} l87-15 v4 l-87 16z','#8f9f86') for j in range(3))+
 ''.join(rect(43+i*11,46+j*19-i*2,6,10,['#b95e60','#719e84','#d1a053','#6d8ca2'][i%4],2) for i in range(7) for j in range(3)))
svg('luggage',176,101,oval(86,91,73,9,'#2b453f',.21)+
 oval(85,54,75,34,'#708d90')+oval(85,47,72,31,'#3f6668')+
 oval(85,47,42,16,'#94b3b0')+
 ''.join(rect(31+i*29,33+(i%2)*22,21,16,['#ce7958','#507a77','#e4b96a','#585f80'][i],4) for i in range(4))+
 ''.join(p(f'M{39+i*29} {33+(i%2)*22}v-4h5v4','none','#ead9b2',2) for i in range(4)))
svg('lake',156,94,oval(77,51,75,40,'#678f7d',.45)+oval(78,41,70,34,'#75a6a4')+
 oval(78,44,60,24,'#8cb9ab')+p('M10 51 Q55 30 146 46','none','#d8dcaf',4)+
 p('M50 33q26-24 54-4v8q-28-17-54 3z','#ead8aa','#8c9d83',2)+
 ''.join(p(f'M{x} {y}l19-4','none','#d5e6c7',2) for x,y in [(18,64),(55,63),(91,66),(114,52)]))
svg('pagoda',116,138,oval(55,117,49,12,'#27483a',.2)+
 p('M21 105l62-16 22 15-57 25z','#a99c70')+
 p('M50 20h13v30c28 28 25 54-4 62-30-7-34-38-9-62z','#f5e8c6','#c8c1a5',2)+
 p('M51 20l5-19 8 19z','#c59b5f')+
 p('M46 29h21v5H46m4 4h15v5H50m4 51h12v13H54z','#bf9c6c'))
