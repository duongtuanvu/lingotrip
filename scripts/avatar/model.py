"""Run blender -b -t 4 -P model.py to regenerate the LingoTrip miniature assets.
Model in metres. Local character front faces +Z after Blender to glTF conversion."""
import bpy, math, os
from math import pi, sin,cos
from mathutils import Vector
b=bpy.ops
b.wm.read_factory_settings(use_empty=True)
parts={}
def group(name,*pivot):
 global current
 current=name
 parts[name]=(pivot or (0,0,0),[])
def point(x,y,z):return (x,-z,y)
def finish(color,rot=(0,0,0)):
 obj=bpy.context.object
 obj.rotation_euler=point(*rot)
 parts[current][1].append((obj,color))
 return obj
def ball(c,x,y,z,w,h=None,d=None,rot=(0,0,0),n=16):
 b.mesh.primitive_uv_sphere_add(segments=n,ring_count=n//2,radius=1,location=point(x,y,z))
 o=finish(c,rot)
 o.scale=(w,d or w,h or w)
 for p in o.data.polygons:p.use_smooth=True
def box(c,x,y,z,w,h,d,v=0,rot=(0,0,0)):
 b.mesh.primitive_cube_add(size=1,location=point(x,y,z))
 o=bpy.context.object
 for a in o.data.vertices:a.co=Vector((a.co.x*w,a.co.y*d,a.co.z*h))
 if v:
  m=o.modifiers.new('Round','BEVEL');m.width=v;m.segments=6;m.harden_normals=True
  b.object.modifier_apply(modifier=m.name)
  for p in o.data.polygons:p.use_smooth=True
  m=o.modifiers.new('Normals','WEIGHTED_NORMAL');m.keep_sharp=True
  b.object.modifier_apply(modifier=m.name)
 finish(c,rot)
def ring(c,x,y,z,r,v,rot=(0,0,0)):
 b.mesh.primitive_torus_add(major_radius=r,minor_radius=v,major_segments=56,minor_segments=10,location=point(x,y,z))
 o=finish(c,rot)
 for p in o.data.polygons:p.use_smooth=True
def flower(x,y,z,r,reverse=1):
 for i in range(6):
  a=i*pi/3
  ball('fff5d9',x+r*sin(a),y+r*cos(a),z,r*.59,r*.85,r*.44,(0,0,-a),12)
 ball('ffc045',x,y,z+reverse*r*.45,r*.74,r*.74,r*.46)
# Tapered elliptical sweeps along a cubic path, for flowing locks and ribbons.
def curl(c,A,B,C,D,width,depth,tilt=0,gloss=False):
 verts=[]; faces=[]
 N=24; K=18
 for j in range(N+1):
  t=j/N; u=1-t
  q=Vector(A)*u**3+Vector(B)*(3*t*u*u)+Vector(C)*(3*t*t*u)+Vector(D)*t**3
  tangent=((Vector(B)-Vector(A))*u*u+(Vector(C)-Vector(B))*2*u*t+(Vector(D)-Vector(C))*t*t).normalized()
  cross=Vector((sin(tilt),0,cos(tilt))).cross(tangent).normalized()
  out=tangent.cross(cross)
  r=max(.009,sin(pi*t)**.58*(1.4-.86*t))
  for k in range(K):
   a=k*2*pi/K
   pos=q+(cross*width*cos(a)+out*depth*sin(a))*r
   verts.append(point(*pos))
   l=j*K+k;m=j*K+(k+1)%K
   if j:faces.append((l-K,m-K,m,l))
 mesh=bpy.data.meshes.new('Tuft')
 mesh.from_pydata(verts,[],faces)
 mesh.update()
 obj=bpy.data.objects.new('Tuft',mesh)
 bpy.context.collection.objects.link(obj)
 for poly in mesh.polygons:poly.use_smooth=True
 parts[current][1].append((obj,c))
 if gloss:obj['gloss']=True
# Smooth custom surfaces. A horizontal section is (height, half width, front, back).
def surface(c,rows,closed=True):
 verts=[];faces=[]; count=len(rows[0])
 for j,row in enumerate(rows):
  for k,pos in enumerate(row):
   verts.append(point(*pos))
   l=j*count+k;m=j*count+(k+1)%count
   if j and (closed or k<count-1):faces.append((l-count,m-count,m,l))
 mesh=bpy.data.meshes.new('Profile')
 mesh.from_pydata(verts,[],faces);mesh.update()
 obj=bpy.data.objects.new('Profile',mesh);bpy.context.collection.objects.link(obj)
 for poly in mesh.polygons:poly.use_smooth=True
 parts[current][1].append((obj,c))
 return obj
def interp(rows,n=4):
 for j in range(len(rows)-1):
  for k in range(n):
   t=k/n
   yield tuple(b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a))) for a,b,c,d in zip(rows[max(0,j-1)],rows[j],rows[j+1],rows[min(len(rows)-1,j+2)]))
 yield rows[-1]
def lathe(c,contour,off=0,shape=None,N=32):
 rows=[]
 for y,w,f,r in interp(contour):
  row=[]
  for k in range(N):
   a=2*pi*k/N
   x=w*sin(a);z=(f+r+(f-r)*cos(a))*.5
   row.append(shape(x,y,z,a) if shape else (x+off,y,z))
  rows.append(row)
 return surface(c,rows)
def tube(c,points,r,axis=(0,0,1),N=10,smooth=3):
 rows=[]
 ps=list(interp([(*p,r if type(r)!=list else r[j]) for j,p in enumerate(points)],smooth))
 for j,(x,y,z,radius) in enumerate(ps):
  tan=(Vector(ps[min(len(ps)-1,j+1)][:3])-Vector(ps[max(0,j-1)][:3])).normalized()
  u=Vector(axis).cross(tan).normalized();v=tan.cross(u)
  rows.append([Vector((x,y,z))+max(.00015,radius)*(u*cos(k*2*pi/N)+v*sin(k*2*pi/N)) for k in range(N)])
 return surface(c,rows)
skin='ffc295'; umber='492523'; hair='3b2728'; ink='251a21'; white='fff7eb'; cloth='f9efd8'; trim='d3bfaa'; ochre='ffac21'; blue='2d405d'; pants='38445a'
group('Head',0,1.748,0)
# Sculpt on a continuous face surface. Keep brows, lips and eyelids registered
# to that same curved surface at every angle.
profile=list(interp([(1.719,.002,.099,.094),(1.726,.053,.148,.041),(1.75,.093,.169,-.018),(1.776,.125,.178,-.092),(1.827,.161,.185,-.142),(1.88,.184,.184,-.171),(1.95,.197,.18,-.186),(2.014,.19,.176,-.19),(2.074,.163,.156,-.166),(2.124,.095,.093,-.105),(2.14,.002,-.012,-.015)],8))
def sculpt(x,y,z,c=1):
 def g(w,h,k,d):return math.exp(-((abs(x)-w)/h)**2-((y-k)/d)**2)
 return z+max(0,c)**1.4*(.009*g(.108,.048,1.86,.042)-.010*g(.08,.047,1.912,.036)+.006*g(.065,.068,1.962,.03)+.005*g(.0,.066,1.811,.038)+.031*g(0,.027,1.864,.019)+.022*g(0,.019,1.894,.053)+.011*g(.021,.012,1.856,.012)+.002*g(0,.047,1.753,.026)-.001*g(0,.033,1.787,.012)-.003*g(.06,.009,1.813,.009))
def depth(x,y):
 for a,b in zip(profile,profile[1:]):
  if b[0]>=y:
   t=(y-a[0])/(b[0]-a[0])
   w,f,r=[a[j]+t*(b[j]-a[j]) for j in range(1,4)]
   cs=math.sqrt(max(0,1-(x/w)**2))
   return sculpt(x,y,(f+r+(f-r)*cs)/2,cs)
def at(x,y,d=.001):return (x,y,depth(x,y)+d)
rows=[]
for y,w,f,r in profile:
 row=[]
 for k in range(112):
  a=k*2*pi/112
  x=w*sin(a);cs=cos(a)
  row.append((x,y,sculpt(x,y,(f+r+(f-r)*cs)/2,cs)))
 rows.append(row)
face=surface(skin,rows);face['cheeks']=True
# Helix and concha share one rounded, tilted ear surface.
for i in [-1,1]:
 rows=[]
 for j in range(22):
  a=j*pi/21; r=max(.001,sin(a))
  row=[]
  for k in range(32):
   b0=k*pi/16
   x=r*cos(b0);y=r*sin(b0)
   inset=.022*math.exp(-((x-.06)**2+(y-.1)**2)/.29)*max(0,cos(a))
   z=.032*cos(a)-inset
   row.append((i*(.194+.036*x+.01*y+.51*z),1.876+.052*y,-.007+z-.017*x))
  rows.append(row[::-i])
 o=surface('ffb38c',rows);o['ear']=1
 tube('f39676',[(i*.194,1.859,.012),(i*.207,1.876,.009),(i*.205,1.896,.013),(i*.193,1.898,.023)],[.001,.004,.0035,.001])
 # Soft underside of the nose.
 tube('ac5341',[at(i*x,y,.0008) for x,y in [(.011,1.850),(.016,1.852),(.021,1.852),(.025,1.85)]],[.0001,.0018,.0015,.0001],N=8)
 # A flattened tapered brow hugs the forehead.
 rows=[]
 for j in range(9):
  row=[]
  for k in range(28):
   t=k/27
   x=.032+.107*t
   y=1.97+.012*sin(pi*t)+.005*(1-t)*i-.007*t*t
   thick=.0087*sin(pi*(t**.62))**.72
   row.append(at(i*x,y+(j/4-1)*thick+.001*sin(6*t),.001+.005*sin(j*pi/8)*sin(pi*t)**.5))
  rows.append(row[::i])
 surface('382127',rows,False)
# Lip volumes roll into the cheeks. A short recessed line forms the smile.
def smile(t):return 1.802+.013*t*t+.004*t-.001*sin(2*pi*t)
def lip(col,start,end,z,bulge):
 rows=[]
 for j in range(7):
  row=[]
  for k in range(41):
   t=k/20-1; h=(1-t*t)**.74
   row.append(at(.061*t,smile(t)+h*(start+(end-start)*j/6),.0004+h*(z+bulge*sin(pi*j/6))))
  rows.append(row)
 surface(col,rows,False)
lip('f29879',-.009,.001,.0003,.003)
lip('c96556',-.001,.005,.0006,.0013)
lip('7d342e',-.0023,.0018,.003,.00055)
for i in [-1,1]:
 tube('be6656',[at(i*(.056+.009*t),smile(i*(.056+.009*t)/.061),.0005) for t in (0,.4,.75,1)],[.001,.0018,.0009,.0001])
# A continuous bridge and curved temples meet the acetate rims on the actual lens plane.
group('Frames',0,1.748,0)
def lens(i,t,r=.061):
 x=r*cos(t)
 return (i*(.081+x),1.904+.942*r*sin(t)+.024*x,.197-.255*x-.035*r*sin(t))
for i in [-1,1]:
 ts=[j*2*pi/72 for j in range(73)]
 tube('342430',[lens(i,t) for t in ts],[.0031+.00087*sin(t) for t in ts],N=10,smooth=1)
 tube('996440',[lens(i,t,.0618) for t in ts[38:68]],.0014,N=6,smooth=1)
 tube('2c2230',[lens(i,.23),(i*.152,1.920,.177),(i*.163,1.92,.154),(i*.188,1.922,.042),(i*.196,1.921,-.011),(i*.19,1.89,-.049)],[.0038,.0043,.0039,.0037,.0042,.003],(0,1,0))
 ball('d39957',i*.147,1.92,.182,.0075,.0046,.0046,n=12)
 ball('fff1ac',i*.15,1.922,.185,.0016,n=8)
 # Short reflected light in the upper quadrant of the lens.
 tube('ffeace',[lens(i,t,.057) for t in (1.18,1.38,1.59,1.83,1.96)],[.00015,.00087,.0013,.00072,.0001],N=6)
tube('50302c',[lens(-1,pi-.20),(-.014,1.920,.215),(0,1.924,.216),(.014,1.920,.215),lens(1,pi-.20)],.00335)
group('Hair',0,1.748,0)
# Longitudinal sections are parallel transported. The streaks and the tangents
# travel with the surface instead of separate tubes floating above the hair.
def lock(col,points,axis=(0,0,1),shine=True):
 rows=[];ps=list(interp(points,6));N=32 if shine else 20
 for j,p in enumerate(ps):
  centre=Vector(p[:3])
  tangent=(Vector(ps[min(len(ps)-1,j+1)][:3])-Vector(ps[max(0,j-1)][:3])).normalized()
  if j==0:u=Vector(axis).cross(tangent).normalized()
  else:u=(u-tangent*u.dot(tangent)).normalized()
  v=tangent.cross(u)
  w,d=max(.0002,p[3]),max(.0002,p[4])
  t=j/(len(ps)-1)
  row=[]
  for k in range(N):
   a=k*2*pi/N
   b0=a+.09*sin(t*pi)
   ridge=1+(.023*cos(8*b0)+.013*sin(13*b0)) if shine else 1
   row.append(centre+ridge*(u*(cos(a)*w)+v*(sin(a)*d)))
  rows.append(row)
 o=surface(col,rows)
 if shine:
  o['wave']=len(ps)-1
  # Hand-painted narrow silk highlights follow the curve of each front lock.
  if max(p[2] for p in ps)>.145 and max(p[1] for p in ps)>2.06:
   for k in [4,7,11,14]:
    ribbon=[]
    for j,row in enumerate(rows):
     t=j/(len(ps)-1)
     c=Vector(ps[j][:3])
     mid=c+(row[k]-c)*(1.002+.004*sin(pi*t))
     span=(row[k+1]-row[k-1])*.065*sin(pi*t)**.7
     ribbon.append([mid-span,mid+span])
    strand=surface('845038',ribbon,False)
    strand['strand']=len(ps)-1
# Close-fitting back and nape.
hair='31222a'
rows=[]
for j in range(29):
 t=j/28
 row=[]
 for k in range(76):
  a=k*pi/38
  c=cos(a)
  lower=1.797+.225*(.5+.5*math.tanh(3.8*(c-.21)))
  lower-=.031*math.exp(-((c-.31)/.094)**2)
  y=lower+(2.184-lower)*t
  r=math.sqrt(max(.00001,1-((y-1.967)/.217)**2))
  row.append((.204*sin(a)*r,y,-.016+.211*c*r))
 rows.append(row)
surface('33242b',rows)
ball(hair,0,2.054,-.028,.202,.148,.193,n=44)
for i in [-1,1]:
 for j in range(4):
  x=i*(j+.5)*.041
  lock('35232b',[(x,1.809+.014*j,-.117+.009*j,.001,.001),(x,1.869+.009*j,-.194+.011*j,.039,.027),(x,1.981,-.203+.008*j,.052,.037),(x-.017,2.12-.012*j,-.137,.053,.042),(x-.05,2.155-.013*j,-.005,.001,.002)],(0,0,-1))
 lock('37232a',[(i*.172,1.887,.076,.002,.001),(i*.184,1.959,.064,.024,.026),(i*.166,2.01,.079,.042,.049),(i*.142,2.079,.024,.008,.013)],(i,0,0))
 for j in range(4):
  a=1.968+.024*j
  lock(['37232a','3f282a','42262a','482b29'][j],[(i*.166,a+.042,.109,.004,.008),(i*.183,a,.069,.034,.021),(i*.184,a-.002+.008*j,-.022,.032,.028),(i*(.17-.007*j),a+.007+.013*j,-.109,.034,.029),(i*.112,a+.051,-.154,.006,.008)],(i,0,0))
# Swept and lifted fringe with a part above the right brow.
lock('42262a',[(.063,2.01,.119,.015,.025),(.063,2.109,.122,.064,.068),(-.018,2.171,.071,.066,.065),(-.119,2.179,-.014,.05,.056),(-.186,2.134,-.08,.0006,.001)])
lock('462829',[(.073,2.021,.134,.009,.011),(.009,2.082,.186,.046,.056),(-.096,2.114,.155,.071,.069),(-.178,2.086,.104,.057,.06),(-.207,2.105,-.019,.019,.026),(-.215,2.149,-.05,.0004,.0005)])
lock('4a2a29',[(.049,2.017,.147,.005,.006),(-.039,2.058,.182,.041,.042),(-.128,2.045,.158,.051,.047),(-.177,1.991,.106,.03,.026),(-.164,1.953,.077,.001,.001)])
lock('533029',[(.067,2.024,.146,.003,.003),(.021,2.084,.212,.023,.028),(-.072,2.133,.191,.053,.051),(-.157,2.16,.147,.032,.038),(-.208,2.189,.042,.001,.001)])
lock('54302b',[(.049,2.03,.159,.002,.002),(-.002,2.056,.213,.019,.025),(-.076,2.08,.211,.025,.03),(-.147,2.08,.188,.023,.026),(-.212,2.117,.105,.001,.001)])
lock('48282a',[(.012,2.06,.191,.001,.002),(-.067,2.054,.204,.018,.022),(-.126,2.023,.173,.022,.024),(-.131,1.969,.148,.001,.001)])
lock('422328',[(.075,2.008,.11,.006,.006),(.096,2.074,.151,.044,.049),(.147,2.1,.114,.053,.074),(.197,2.081,.036,.047,.059),(.232,2.115,-.086,.001,.001)])
lock('492829',[(.072,2.002,.138,.002,.003),(.113,2.043,.157,.034,.041),(.165,2.031,.107,.043,.043),(.21,2.036,.012,.021,.034),(.229,2.068,-.07,.001,.001)])
lock('522e2a',[(.068,2.038,.139,.001,.001),(.109,2.083,.18,.023,.026),(.157,2.081,.166,.025,.023),(.214,2.097,.008,.001,.001)])
lock('45262a',[(.089,2.067,.102,.001,.001),(.052,2.151,.143,.039,.05),(-.032,2.206,.108,.037,.052),(-.108,2.212,.054,.021,.027),(-.157,2.231,-.005,.001,.001)])
lock('432529',[(.061,2.053,.149,.001,.001),(.019,2.126,.2,.021,.026),(-.065,2.162,.168,.029,.03),(-.125,2.191,.135,.019,.025),(-.142,2.229,.068,.001,.001)])
# Fill the crown and break up the hairline at the part.
lock('41252a',[(.064,2.031,.151,.001,.001),(.049,2.106,.178,.024,.035),(-.032,2.183,.143,.055,.062),(-.098,2.187,.098,.04,.054),(-.173,2.176,.041,.001,.001)])
lock('43272b',[(.135,2.034,.152,.002,.003),(.153,2.085,.104,.037,.048),(.128,2.124,.012,.043,.068),(.07,2.173,-.052,.022,.041),(-.005,2.169,-.083,.001,.001)],(1,0,0))
lock('4c2824',[(.068,2.055,.166,.001,.001),(.082,2.034,.185,.015,.018),(.104,2.017,.174,.019,.022),(.148,1.991,.119,.0004,.001)])
lock('46272a',[(.027,2.085,.194,.001,.001),(-.027,2.06,.215,.023,.026),(-.092,2.039,.196,.023,.022),(-.112,2.004,.171,.014,.011),(-.09,1.991,.152,.001,.001)])
lock('42252a',[(.06,2.039,.153,.012,.017),(.107,2.066,.158,.028,.041),(.155,2.051,.117,.036,.044),(.201,2.071,.04,.026,.032),(.221,2.133,-.028,.001,.001)])
lock('442427',[(.067,2.025,.152,.001,.001),(.048,2.052,.174,.023,.026),(-.007,2.094,.178,.035,.05),(-.081,2.113,.149,.026,.029),(-.139,2.172,.095,.001,.001)])
# A centre part swept into a high ponytail, or a chin-length bob.
group('Fringe',0,1.748,0)
for i in [-1,1]:
 for j in range(3):
  lock(['59302c','62352e','713f32'][j],[(.032,2.032+j*.023,.16-j*.02,.012,.012),(i*.072,2.085+j*.027,.161-j*.024,.054,.046),(i*.152,2.048+j*.029,.113-j*.026,.05,.05),(i*.196,1.988+j*.042,.046-j*.038,.029,.041),(i*.16,1.89+j*.057,-.109,.001,.002)])
 lock('64312c',[(i*.143,2.054,.097,.007,.012),(i*.18,1.985,.102,.025,.021),(i*.18,1.911,.084,.022,.02),(i*.169,1.838,.089,.011,.014),(i*.183,1.806,.084,.0003,.0004)])
 ball('e99a54',i*.212,1.827,.07,.014,.016,.014)
 ball('fff2cf',i*.212,1.806,.07,.017,.019,.017)
 tube('46202c',[(i*.095,1.936,depth(i*.095,1.936)+.006),(i*.12,1.921,depth(i*.12,1.921)+.005),(i*.138,1.929,depth(i*.138,1.929)+.002)],[.001,.004,.0002])
group('Pony',0,1.748,0)
ball('e78b4f',0,2.087,-.218,.103,.092,.059,n=32)
for j in range(-3,4):
 x=j*.024
 lock(['56302e','67362d','53292b'][j%3],[(0,2.067,-.155,.029,.046),(x,2.135-abs(x)*.3,-.256,.037,.066),(x*1.3,2.089,-.333,.049,.075),(x*1.17+.023,1.948,-.373,.045,.061),(x+.045,1.797+abs(x),-.401,.029,.044),(x*.64+.084,1.76+abs(x),-.462,.0001,.0001)],(0,0,-1))
group('Bob',0,1.748,0)
for j in range(-8,9):
 a=j*.22;u=sin(a);v=-cos(a)
 lock(['572b27','6a3428','5f302b'][j%3],[(.096*u,2.121,.096*v,.02,.02),(.171*u,2.068,.171*v,.055,.049),(.207*u,1.968,.211*v,.055,.049),(.208*u,1.82,.21*v,.046,.046),(.196*u,1.719+.019*sin(j*2),.18*v,.036,.041),(.122*u,1.696+.018*sin(j*2),.143*v,.001,.001)],(u,0,v))
group('Eyes',0,1.905,.166)
for i in [-1,1]:
 def eye(u,v,d=0):
  x=i*(.077+.046*u)
  y=1.906+.003*u+v*.0305
  return at(x,y,.0013+.015*max(0,1-u*u-.88*v*v)+d)
 rows=[]
 for j in range(19):
  row=[]
  for k in range(37):
   u=k/18-1
   v=max(0,1-u*u)**.61*(j/18*1.779-.84)
   row.append(eye(u,v))
  rows.append(row[::i])
 o=surface('fff8ec',rows,False);o['sclera']=True
 rows=[]
 for j in range(15):
  row=[]
  for k in range(48):
   a=k*2*pi/48;r=1-j*.999/14
   row.append(eye(-.093+.573*cos(a)*r,.065+.873*sin(a)*r,.0013+.001*(1-r)))
  rows.append(row[::i])
 o=surface('5e3524',rows);o['iris']=True
 for u,v,r in [(-.093-i*.195,.42,.0061),(-.093-i*.041,.54,.0021),(-.093+i*.238,-.338,.0027)]:
  ball('fffffc',*eye(u,v,.004),r,r,.002,n=12)
 for upper in [True,False]:
  pts=[];width=[]
  for j in range(23):
   a=pi*(j/22)
   u=-cos(a)
   v=(.946 if upper else -.845)*sin(a)**1.22
   pts.append(eye(u,v,.0017))
   width.append(.00028+sin(a)**.63*((.0031+.0015*u) if upper else .0008))
  tube('301920' if upper else 'bd7257',pts,width,N=8,smooth=1)
 tube('381d26',[eye(.665,.58,.002),eye(.862,.36,.002),eye(.974,.17,.002),eye(1.095,.19,.002)],[.0016,.003,.002,.0001])
 tube('c77a5e',[eye(u,.2+math.sqrt(1-u*u),-.0003) for u in [-.78,-.44,.05,.52,.81]],[.0001,.001,.0012,.00086,.0001])
group('Torso',0,.96,0)
# One continuous neckline curves down beneath the shirt's V.
lathe('ffb588',[(1.442,.106,.14,-.107),(1.466,.095,.143,-.11),
 (1.50,.098,.143,-.109),(1.55,.102,.124,-.103),
 (1.597,.091,.087,-.086),(1.641,.086,.078,-.081),
 (1.761,.083,.082,-.079),(1.823,.097,.082,-.086)],N=44)
lathe(pants,[(.835,.095,.091,-.089),(.868,.181,.123,-.134),(.995,.171,.109,-.124),(1.083,.137,.095,-.114)])
# Shirt, placket and jacket with tapered lapels.
lathe(ochre,[(.927,.154,.138,-.126),(.945,.197,.144,-.133),(1.12,.167,.139,-.121),(1.34,.192,.147,-.12),(1.494,.202,.14,-.123),(1.56,.115,.106,-.11),(1.583,.086,.08,-.087)])
tube('d87b24',[(0,.936,.141),(0,1.14,.14),(0,1.36,.148),(0,1.462,.145)],.003)
for j in range(5):
 ball('fff1cc',.006,1.003+.089*j,.145+.004*sin(j*1.7),.008,.008,.005,n=12)
# Ribbed jacket hem and contrasting inset tee.
lathe('f7e8cd',[(.889,.176,.123,-.121),(.898,.218,.144,-.142),(.914,.217,.15,-.151),(.943,.191,.147,-.144)])
tube('ffe9c9',[(-.156,1.497,.04),(-.153,1.569,-.029),(-.093,1.59,-.117),(0,1.596,-.145),(.093,1.59,-.117),(.153,1.569,-.029),(.156,1.497,.04)],[.042,.054,.057,.058,.057,.054,.042],(0,1,0),20)
# The pack is a separate rigid prop. Take it off to sit or lie down.
group('Pack',0,.96,0)
box(blue,0,1.21,-.214,.449,.747,.222,.104)
box('435470',0,1.18,-.289,.419,.64,.142,.065)
box('283a53',0,1.048,-.36,.374,.277,.091,.04)
box('bb6736',0,1.303,-.365,.144,.112,.016,.008)
# Embroidered mountain and sun detail on the leather patch.
ball('ffeabd',-.028,1.325,-.378,.012,.012,.004)
tube('ffeabd',[(-.056,1.278,-.377),(-.01,1.312,-.377),(.006,1.294,-.377),(.024,1.322,-.377),(.051,1.278,-.377)],.005)
for i in [-1,1]:
 box('b57147',i*.148,1.14,-.408,.019,.053,.016,.006)
 box('e4a862',i*.148,1.159,-.419,.022,.016,.008,.003)
 tube('698397',[(i*.193,1.176,-.318),(i*.182,1.45,-.312),(i*.161,1.486,-.305),(i*.025,1.502,-.307)],.005)

box('bfc8ce',0,1.133,-.406,.334,.007,.006)
for i,side in [(-1,'L'),(1,'R')]:
 current="Torso"
 # Rounded cross section formed from a fabric panel and its rolled edges.
 rows=[]; seam=[]; inner=[]
 for y,w,edge,front,outerZ in interp([
  (.891,.209,.062,.131,.018),(.905,.239,.059,.156,.024),
  (.939,.252,.057,.17,.026),(.989,.25,.062,.181,.02),
  (1.045,.236,.066,.173,.022),(1.12,.226,.068,.165,.019),
  (1.267,.225,.075,.168,.019),(1.41,.235,.091,.178,.015),
  (1.49,.241,.109,.166,.011),(1.54,.214,.118,.133,.009),
  (1.565,.186,.114,.089,.002),(1.58,.158,.116,.037,-.017)],4):
  row=[]
  for k in range(44):
   a=2*pi*k/44
   x=edge+(w-edge)*(.5+.5*math.copysign(abs(sin(a))**.68,sin(a)))
   q=(x-edge)/(w-edge)
   ripple=(.006*cos(65*y+5*q+i)+.003*sin(105*y+q*3))*math.exp(-((y-1.027)/.11)**2)
   z=outerZ+((front-outerZ)*(1-.3*q*q)+ripple if cos(a)>0 else .163)*math.copysign(abs(cos(a))**.55,cos(a))
   row.append((i*x,y,z))
  seam.append(row[-9]);inner.append(row[-8]);rows.append(row[::i])
 surface('fff2da',rows)
 tube('bb936a',seam,.004,N=8,smooth=1)
 tube('fff7e6',inner,.004,N=8,smooth=1)
 # Rolled lapels and shirt collar.
 lock('f9e9cd',[(i*.136,1.552,-.051,.036,.047),(i*.147,1.563,.06,.055,.046),(i*.133,1.503,.141,.047,.03),(i*.095,1.395,.159,.032,.024),(i*.074,1.263,.147,.001,.001)],shine=False)
 lock('ffad29',[(i*.084,1.592,-.012,.018,.03),(i*.081,1.582,.085,.028,.029),(i*.068,1.539,.133,.032,.023),(i*.082,1.463,.155,.001,.001)],shine=False)
 tube('e78221',[(i*.058,1.546,.124),(i*.032,1.504,.141),(0,1.46,.148)],.0036)
 tube('af9376',[(i*.121,.989,.181),(i*.166,1.071,.166),(i*.19,1.121,.142)],.008)
 tube('ffeed8',[(i*.132,.984,.18),(i*.173,1.064,.167),(i*.197,1.114,.141)],.0085)
 if i>0:
  box('dfae57',.091,1.212,.158,.024,.036,.013,.005)
  box('8c603b',.091,1.213,.166,.011,.019,.004,.002)
 current='Pack'
 strap=[(i*.169,1.152,-.187),(i*.199,1.155,-.012),(i*.195,1.208,.081),(i*.179,1.346,.156),(i*.181,1.516,.151),(i*.181,1.589,.023),(i*.181,1.565,-.104),(i*.166,1.492,-.199)]
 # Flattened canvas straps.
 rows=[]
 samples=list(interp(strap,5))
 for j,p in enumerate(samples):
  x,y,z=p
  rise=samples[min(35,j+1)] if j<35 else strap[-1]
  point0=samples[max(0,j-1)]
  axis=Vector((0,rise[2]-point0[2],point0[1]-rise[1])).normalized()
  row=[Vector(p)+Vector((.037*sin(k*pi/10),0,0))+axis*.024*cos(k*pi/10) for k in range(20)]
  rows.append(row)
 surface('28435c',[row[::-1] for row in rows])
 tube('b87749',[(i*.196,1.207,.11),(i*.181,1.26,.148),(i*.182,1.31,.165)],.019,(1,0,0))
 tube('7c98a1',[(i*.196,1.34,.178),(i*.196,1.415,.186),(i*.197,1.514,.177)],.0025)
 tube('52627a',[(x+i*.013,y,z+.025) for x,y,z in strap[3:6]],.005,(1,0,0))
 box('243149',i*.182,1.303,.154,.081,.057,.051,.012,(-.26,0,-i*.1))
 box('cba060',i*.182,1.307,.177,.062,.009,.01,.004)
 group('Arm'+side,i*.238,1.489,0)
 lathe('fffdf9',[(1.123,.045,.054,-.051),(1.163,.081,.088,-.075),(1.203,.089,.091,-.084),(1.231,.095,.098,-.096),(1.253,.091,.091,-.092),(1.287,.097,.101,-.093),(1.407,.099,.11,-.104),(1.477,.104,.11,-.106),(1.523,.096,.103,-.099),(1.557,.068,.078,-.073),(1.576,.015,.021,-.017)],shape=lambda x,y,z,a:(x+i*(.238+(1.49-y)*.162),y+.008*sin(2*a+34*y)*math.exp(-((y-1.25)/.08)**2),z))
 # Varsity arm stripes and embroidered traveller patch.
 if i>0:
  ball('1c5662',.337,1.403,.018,.012,.061,.057,(0,.197,.115),24)
  ball('ffbd61',.346,1.416,.025,.008,.024,.023)
  tube('fff2d1',[(.348,1.39,-.019),(.351,1.406,.006),(.353,1.383,.031),(.347,1.394,.052)],.005,(1,0,0))
 group('Fore'+side,i*.277,1.177,0)
 lathe(cloth,[(.902,.053,.061,-.051),(.951,.067,.065,-.065),(.974,.093,.089,-.084),(1.011,.089,.085,-.084),(1.031,.081,.081,-.076),(1.054,.093,.094,-.088),(1.079,.087,.084,-.08),(1.112,.096,.098,-.092),(1.147,.09,.092,-.087),(1.186,.082,.081,-.081),(1.216,.06,.057,-.054),(1.235,.012,.016,-.016)],shape=lambda x,y,z,a:(x+i*.277,y+.009*sin(a*2+29*y)*min(1,abs(y-.935)*15),z))
 lathe('f0dbbc',[(.88,.048,.048,-.047),(.89,.059,.057,-.056),(.939,.061,.06,-.057),(.948,.056,.054,-.053)],i*.277)
 for y,col in [(.925,'337379'),(.91,'f19528')]:
  lathe(col,[(y-.005,.062,.061,-.06),(y+.005,.062,.061,-.06)],i*.277)
 lathe(skin,[(.779,.014,.027,-.026),(.798,.034,.047,-.047),(.828,.041,.051,-.052),(.856,.036,.044,-.041),(.899,.034,.039,-.036)],i*.277,N=24)
 for j in range(4):
  z=.0375-.025*j
  tip=[.74,.733,.738,.752][j]
  tube(skin,[(i*.287,.819,z),(i*.289,.788,z),(i*.276,tip+.015,z-.003),(i*.259,tip+.008,z-.003),(i*.252,tip+.011,z-.003)],[.009,.015,.014,.011,.001],(0,0,1),12)
 tube(skin,[(i*.274,.86,.017),(i*.266,.835,.047),(i*.25,.809,.052),(i*.238,.798,.047),(i*.236,.792,.044)],[.019,.023,.018,.012,.001],(0,0,1),14)
 if i>0:
  ball(blue,.277,.869,.002,.055,.024,.055)
  ball('dcb069',.33,.872,.004,.012,.034,.034)
  ball(ink,.339,.872,.004,.007,.03,.03)
 group('Leg'+side,i*.103,.957,0)
 lathe(pants,[(.426,.052,.056,-.049),(.488,.086,.09,-.082),(.544,.088,.095,-.092),(.692,.098,.111,-.105),(.855,.11,.119,-.119),(.944,.106,.126,-.11),(1.001,.072,.071,-.074)],i*.103)
 # Close the knee across the full seated bend.
 ball(pants,i*.103,.49,.006,.079,.084,.081,n=24)
 group('Shin'+side,i*.103,.49,0)
 lathe('323d54',[(.129,.056,.064,-.067),(.17,.068,.069,-.073),(.19,.078,.08,-.076),(.213,.086,.088,-.083),(.237,.082,.082,-.078),(.255,.076,.079,-.078),(.274,.082,.085,-.08),(.31,.081,.078,-.083),(.428,.085,.087,-.085),(.487,.086,.091,-.081),(.527,.061,.063,-.064)],i*.103)
 # Single continuous sneaker upper and a layered gum outsole.
 def shoe(c,rows):
  lathe(c,rows,i*.105)
 shoe('cb8155',[(.006,.066,.187,-.092),(.013,.092,.214,-.109),(.025,.096,.218,-.114)])
 shoe('f1e6cd',[(.021,.094,.217,-.112),(.033,.098,.22,-.115),(.062,.097,.219,-.114),(.069,.093,.212,-.112)])
 shoe('fffaed',[(.065,.094,.214,-.113),(.089,.093,.202,-.109),(.107,.089,.179,-.108),(.137,.084,.114,-.101),(.162,.08,.085,-.093),(.17,.065,.075,-.081)])
 shoe('314862',[(.166,.071,.071,-.081),(.181,.07,.071,-.079),(.204,.074,.074,-.081),(.211,.071,.069,-.075)])
 shoe('edac50',[(.177,.072,.073,-.082),(.187,.073,.073,-.082)])
 for j in range(3):
  y=.116+.011*j;z=.166-.024*j
  tube('fff7e8',[(.105*i-.042,y,z-.019),(.105*i,y+.001,z),(.105*i+.042,y,z-.019)],.006)
 for side in [-1,1]:
  tube('23757b',[(.105*i+side*.064,.115,-.058),(.105*i+side*.089,.086,.018),(.105*i+side*.085,.114,.082)],[.011,.013,.003])
 box('efa749',i*.105,.144,-.097,.064,.048,.024,.011)
# Career tailoring. Each piece follows a joint on the same skeleton.
group('Safety',0,.96,0)
for i in [-1,1]:
 for y in [1.07,1.174]:
  tube('eef6eb',[(x*i,y,z) for x,z in [(.045,.172),(.144,.193),(.228,.128),(.252,0),(.199,-.124),(.089,-.146),(0,-.153)]],.023,(0,1,0),12)
 tube('fff4cc',[(x*i,y,z) for x,y,z in [(.151,1.178,.189),(.161,1.401,.194),(.171,1.53,.149),(.17,1.594,.001),(.16,1.501,-.138),(.14,1.176,-.154)]],.021,(1,0,0))
group('Tie',0,.96,0)
lock('b33940',[(0,1.496,.162,.012,.012),(0,1.441,.169,.021,.009),(0,1.193,.168,.034,.009),(0,1.085,.177,.039,.008),(0,1.045,.178,.0001,.0001)],shine=False)
box('9b303e',0,1.465,.171,.068,.068,.044,.02)
group('Bow',0,.96,0)
for i in [-1,1]:
 ball('b72e42',i*.044,1.472,.181,.049,.036,.022,(0,0,i*.19),24)
ball('842233',0,1.471,.191,.026,.024,.02)
group('Apron',0,.96,0)
lathe('60382e',[(.74,.231,.153,-.15),(.761,.245,.162,-.152),(.86,.24,.173,-.154),(.986,.262,.195,-.165),(1.021,.247,.186,-.159)])
box('714436',0,1.194,.186,.325,.387,.034,.016)
for i in [-1,1]:
 tube('693a2a',[(i*.127,1.344,.189),(i*.154,1.509,.179),(i*.168,1.596,.034),(i*.158,1.538,-.146)],.022)
 ball('ffca77',i*.128,1.356,.208,.014,.014,.006)
box('996346',0,.922,.196,.268,.134,.022,.01)
box('f7cd8d',0,.982,.211,.266,.011,.007)
group('Badge',0,.96,0)
box('dfaf56',.158,1.388,.192,.128,.057,.015,.007)
box('fff8d8',.158,1.392,.2,.114,.043,.007)
for y in (1.399,1.384):box('235962',.171,y,.205,.065,.006,.004)
ball('2f8479',.12,1.39,.21,.012,.012,.006)
group('Pass',0,.96,0)
for i in [-1,1]:
 tube('247e83',[(i*.118,1.572,.114),(i*.113,1.49,.205),(i*.072,1.36,.206),(0,1.173,.207)],.01)
box('24616b',0,1.113,.202,.135,.164,.016,.007)
box('fff5e0',0,1.104,.215,.116,.126,.008)
ball('6fb9c4',0,1.12,.221,.028,.029,.004)
box('264769',0,1.068,.224,.067,.009,.006)
group('Helmet',0,1.748,0)
lathe('ffb11b',[(2.008,.222,.215,-.238),(2.046,.231,.223,-.245),(2.132,.209,.19,-.217),(2.197,.15,.138,-.161),(2.235,.058,.051,-.075),(2.239,.001,-.01,-.013)],N=52)
ball('ffbd2f',0,2.016,.064,.25,.019,.253,n=48)
box('fff1d5',0,2.083,.219,.099,.057,.013,.006)
for i in [-1,1]:
 tube('ffbb20',[(i*.06,2.09,.159),(i*.06,2.191,.121),(i*.06,2.234,-.02),(i*.06,2.186,-.158),(i*.06,2.069,-.208)],.018)
group('Pocket',0,.96,0)
for i in [-1,1]:
 box('1a4852',i*.149,1.263,.181,.134,.119,.022,.01)
 box('398683',i*.149,1.312,.197,.141,.035,.015,.007)
 ball('ffdf99',i*.149,1.305,.213,.009,.009,.005)
# soft seating with cushions, piping and carved feet
def plush(c,x,y,z,w,h,d,power=.49,rot=(0,0,0)):
 # Superellipsoids give the cushions a convex surface and a continuous silhouette.
 def sp(v):return math.copysign(abs(v)**power,v)
 rows=[]
 for j in range(29):
  v=(j/28-.5)*(pi-.0001)
  row=[]
  for k in range(56):
   u=k*pi/28
   row.append((w/2*sp(cos(v))*sp(sin(u)),h/2*sp(sin(v)),d/2*sp(cos(v))*sp(cos(u))))
  rows.append(row)
 o=surface(c,rows)
 o.rotation_euler=point(*rot);o.location=point(x,y,z)
group('Sofa')
for i in [-1,1]:
 for j in [-1,1]:box('8e5238',i*1.31,.119,j*.41,.126,.222,.126,.04,(0,0,-i*.1))
plush('c86952',0,.31,0,3.066,.313,1.14,.36)
plush('dd735d',0,.733,-.425,3.056,1.022,.354,.43,(-.11,0,0))
for i in [-1,1]:
 plush('ef9b81',i*.661,.49,.076,1.336,.253,.982,.41)
 plush('e68c74',i*.655,.917,-.285,1.334,.811,.394,.44,(-.17,0,0))
 plush('df7d66',i*1.435,.638,.02,.373,.762,1.129,.49)
plush('3a8b8b',-1.02,.866,.126,.603,.594,.289,.63,(-.23,-.11,.19))
group('Tea')

def disk(c,x,y,z,r,h):
 b.mesh.primitive_cylinder_add(vertices=72,radius=r,depth=h,location=point(x,y,z))
 o=finish(c)
 m=o.modifiers.new('Edge','BEVEL');m.width=min(h*.4,.052);m.segments=6
 b.object.modifier_apply(modifier=m.name)
 for p in o.data.polygons:p.use_smooth=True
disk('c79061',0,.242,0,.404,.48)
disk('bd7141',0,.478,0,.764,.107)
disk('ffcf86',0,.53,0,.772,.084)
disk('fff6cc',.3,.59,.12,.17,.031)
group('Mug',.3,.687,.12)
disk('38a09b',.3,.687,.12,.11,.18)
disk('733720',.3,.781,.12,.093,.009)
ring('38a09b',.407,.701,.12,.063,.018,(pi/2,0,0))
# Partition fabric before joining so a palette never changes skin or hardware.
for name in ['Torso','ForeL','ForeR']:
 pivot,items=parts[name]
 for label,colors in [('Jacket',[cloth,'fff2da','f9e9cd','ffeed8','fff7e6','bb936a','af9376','ffe9c9','f7e8cd','f0dbbc']),('Shirt',[ochre,'ffad29','e78221','d87b24'])]:
  chosen=[(obj,'fffdf9') for obj,c in items if c in colors]
  if chosen:
   parts[label+name]=(pivot,chosen)
   items[:]=[(o,c) for o,c in items if c not in colors]
 if not items:del parts[name]
# Join rigid pieces around anatomical pivots, vertex paint to limit draw calls.
b.object.select_all(action='DESELECT')
for name,(piv,objects) in parts.items():
 for obj,hx in objects:
  obj.select_set(True)
  col=obj.data.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
  rgb=[int(hx[k:k+2],16)/255 for k in (0,2,4)]
  for j,v in enumerate(col.data):
   t=obj.data.vertices[j].co.z
   if obj.get('cheeks'):
    x,z,y=obj.data.vertices[j].co
    def tint(x0,y0,w,h):return math.exp(-((abs(x)-x0)/w)**2-((y-y0)/h)**2) if z<0 else 0
    cheek=tint(.113,1.862,.053,.028)
    blush=tint(0,1.859,.035,.021)
    lid=tint(.081,1.927,.054,.023)
    lipTone=tint(0,1.8,.054,.011)
    ao=max(0,1-(y-1.718)/.12)
    v.color_srgb=(1-.092*ao-.1*lid,.779-.129*cheek-.135*blush-.089*ao-.068*lipTone-.14*lid,.634-.055*cheek-.087*blush-.076*ao-.047*lipTone-.088*lid,1)
   elif obj.get('ear'):
    q=.85*math.exp(-((j//32)/5.8)**2)
    v.color_srgb=(1-.18*q,.771-.32*q,.604-.215*q,1)
   elif obj.get('strand'):
    t=(j//2)/obj['strand']
    v.color_srgb=(*(q*(.49+.64*math.exp(-((t-.47)*4.6)**2)) for q in rgb),1)
   elif obj.get('wave'):
    t=(j//32)/obj['wave'];a=(j%32)*pi/16+.09*sin(t*pi)
    def band(c,w):return math.exp(-((t-c+.079*cos(a)+.016*sin(4*a))/w)**2)
    light=.88+.16*sin(pi*t)+.108*cos(8*a)+.091*sin(13*a)+.025*cos(3*a)
    gleam=(.214*band(.488,.116)+.065*band(.396,.033)+.066*band(.818,.079))*(.84+.17*cos(8*a)-.08*cos(11*a))
    v.color_srgb=(*(min(1,q*light+gleam*k) for q,k in zip(rgb,[1,.754,.548])),1)
   elif obj.get('sclera'):
    y=j//37/18
    k=1-.24*y**4-.067*((j%37-18)/18)**4
    v.color_srgb=(k,.979*k,.92*k,1)
   elif obj.get('iris'):
    a=(j%48)*pi/24;r=1-(j//48)/14
    if r<.64:v.color_srgb=(.115,.073,.11,1)
    elif r>.94:v.color_srgb=(.218,.107,.11,1)
    else:
     f=(.5-.5*sin(a))**1.35*(1+.131*sin(16*a)+.081*cos(11*a))
     v.color_srgb=(.213+.621*f,.094+.405*f,.09+.109*f,1)
   elif obj.get('gloss'):
    t=j//18/24
    gleam=math.exp(-((t-.444)*27)**2)*.09+math.exp(-((t-.38)*7)**2)*.13
    v.color_srgb=(*(min(1,q*(1.14-.36*t)+gleam*k) for q,k in zip(rgb,[.84,.65,.48])),1)
   elif obj.data.name.startswith('Sphere') and len(obj.data.vertices)>40 and abs(t)<=1.001:
    v.color_srgb=(*(min(1,q*(.978+.065*t)+max(0,t-.5)*.09) for q in rgb),1)
   else:v.color_srgb=(*rgb,1)
 bpy.context.view_layer.objects.active=objects[0][0]
 b.object.join()
 root=bpy.context.object
 root.name=name
 b.object.transform_apply(location=False,rotation=True,scale=True)
 bpy.context.scene.cursor.location=point(*piv)
 b.object.origin_set(type='ORIGIN_CURSOR')
 root.data.color_attributes.active_color_index=0
 b.object.select_all(action='DESELECT')
# Short-range ambient occlusion is baked into the vertex paint, never into
# an image of the character. Ignore neighbouring limbs that move away in play.
from mathutils.bvhtree import BVHTree
def occlusion(root,name):
 if name in ('Eyes','Frames'):return
 geo=root.data
 tree=BVHTree.FromPolygons([v.co for v in geo.vertices],[p.vertices[:] for p in geo.polygons])
 paint=geo.color_attributes.active_color.data
 samples=20
 directions=[]
 for j in range(samples):
  t=(j+.5)/samples
  a=j*2.39996323
  directions.append((t**.5*cos(a),t**.5*sin(a),(1-t)**.5))
 reach={'Head':.041,'Hair':.079,'Torso':.105,'Sofa':.39,'Tea':.24}.get(name,.062)
 ao=[]
 links=[[] for _ in geo.vertices]
 for edge in geo.edges:
  i,k=edge.vertices
  links[i].append(k);links[k].append(i)
 for vertex in geo.vertices:
  n=vertex.normal
  if n.length<.01:ao.append(0.);continue
  u=n.orthogonal().normalized()
  v=n.cross(u)
  start=vertex.co+n*(reach*.009)
  occ=0
  for a,d,e in directions:
   _,_,_,dist=tree.ray_cast(start,u*a+v*d+n*e,reach)
   if dist is not None:occ+=(1-dist/reach)**2
  ao.append(occ/samples)
 # Bilateral smoothing avoids speckle while preserving narrow creases.
 for _ in range(2):
  ao=[(.62*o+.38*sum(ao[k] for k in adj)/len(adj)) if adj else o for o,adj in zip(ao,links)]
 for j,o in enumerate(ao):
  r,g,b,a=paint[j].color
  occ=min(.64,o*(.66 if name=='Head' else .86))
  if name=='Head':
   x,negZ,y=geo.vertices[j].co
   # Warm shadow below the hairline and in the orbital folds.
   occ=max(occ,.22*min(1,max(0,(y-.222)/.058))+.055*math.exp(-((abs(x)-.08)/.058)**2-((y-.18)/.021)**2))
  if name=='Torso':
   x,negZ,y=geo.vertices[j].co
   if y>.598: occ=max(occ,.39*min(1,(y-.598)*6))
  paint[j].color=(r*(1-occ*.87),g*(1-occ),b*(1-occ*.9),a)
for name in parts:occlusion(bpy.data.objects[name],name)

b.export_scene.gltf(filepath=os.path.abspath('scripts/avatar/studio.glb'),export_format='GLB',export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_yup=True)
