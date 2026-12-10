"""Verify same geometry/camera, and use the authored route arrival tolerance."""
import json
from math import hypot
from pathlib import Path
import sys
p=Path(sys.argv[1]); r=json.loads((p/'results.json').read_text())
assert len(r['samples'])==6
for profile in ('desktop','touch-375'):
    a,b,c=[s['positions'] for s in r['samples'] if s['profile']==profile]
    for other in (b,c):
        assert all(a[k]==other[k] for k in ('parkSpawn','streetSpawn','apartmentSpawn'))
        z=float(a['parkSpawn'][2])
        for point in ('behind','front'):
            aa,bb=(a[point],other[point]) if point=='behind' else (list(map(float,a[point].split(','))),list(map(float,other[point].split(','))))
            dx,dy=(aa[0]-bb[0],aa[1]-bb[1])
            assert hypot((dx-dy)*32*z,(dx+dy)*16*z) <= 1
    for s in (a,b,c):
        x,y=map(float,s['front'].split(','))
        assert hypot(x-4.51,y-5.49)<=.026
print("6 complete matches; exact spawn and fixed camera; authored route endpoint tolerances pass.")
