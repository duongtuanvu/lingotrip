"""Foreground right glove and cuff pass for the original parcel actor."""
from pathlib import Path
import math
D=Path(__file__).resolve().parent
P=D/'render-parcel-action.py'
g={'__file__':str(P)}
exec(compile(P.read_text().split('for i,frame in enumerate(frames):')[0],str(P),'exec'),g)
e,bpy,S=(g[k] for k in ['e','bpy','S'])
e['OUT']=D
for i,frame in enumerate(g['frames']):
 e['clear']();g['g']['rig']();g['g']['camera']()
 g['make_actor'](frame)
 bpy.context.view_layer.update()
 for o in S.objects:
   if o.type not in ('MESH','CURVE'):continue
   o.hide_render=not (o.name.startswith(('curved thumb','gripping palm','fitted cuff')) and o.location.x>0)
 e['render'](f'grip-{i:02}')
