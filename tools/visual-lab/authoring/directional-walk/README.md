# D04 · Original four-direction walk atlas

Four true geometric rotations of the same male avatar and the same
distance-driven six-frame gait used in the preceding contact experiment.
No mirror/flip, crop flip, texture re-color or external generator. Blender
renders in place without a baked shadow or floor. No changes to Lab,
prototype scenes, main gameplay or production.

## Which directions

The labels are **screen diagonals after Lab projection**, not map cardinal
names or physical compass coordinates. The reference game transform is
`(x,y)→((x-y)×32,(x+y)×16)`; Blender model world Y points opposite Lab world
y. Thus orthographic azimuth 45° / elevation 30° yields the exact Lab
projection slope on both axes up to a verified scale. The previous 28°/39°
art direction is an artistic reference, not the ground transform used here.

| Atlas | Lab world displacement | Screen direction | Blender yaw around Z from native forward −Y |
| --- | --- | --- | --- |
| `actor-walk-ne.webp` | (0,−1) | Up and right | 180° |
| `actor-walk-nw.webp` | (−1,0) | Up and left | −90° |
| `actor-walk-se.webp` | (1,0) | Down and right | +90° |
| `actor-walk-sw.webp` | (0,1) | Down and left | 0° |

Six 272×304 cells per 816×608 WebP atlas, left-to-right then top-to-bottom.
All share the orthographic projected floor origin in the metadata; use it as
sprite origin, not the bottom alpha row. Compute `phase=(distance/stride)%1`
from actual movement; no phase advancement from zero world displacement.
Reference stride is 0.8 model metres, not a mandate to alter gameplay speed
or world-unit scale. Use a separately anchored shadow under the actor.
Transition/blend when heading changes, keeping phase through movement. Stop
on idle with existing renderer rules. Intercardinal screen directions only:
other headings and interpolation are not implementations in this pack.

Renderer asserts expected projected ground unit vectors on both axes and
opposite headings. The continuous gait compensates model translation in each
direction; a stance shoe stays at Z=0 and measured projected model drift is
below 0.001 px for the check interval. This test **does not verify browser
planted-foot motion**: six nearest frames, zoom, CSS/device rasterization and
movement integration may show discrete drift, particularly at frame switches.
Do not market it as no-foot-slide or use it as runtime fidelity/acceptance
evidence. Alternate female/NPC animation is not included.

`directional-contact-sheet.jpg` shows original Blender images with diagnostic
ground arrows; not gameplay. `directional-walk-metadata.json` records ground
origins, map, projection scale, source hashes, exact atlas bounds, frame phases,
size and alpha validation. All 24 raw poses must be unique and not touch the
cell border; WebP must preserve the entire alpha channel.

## Reproduce

Requires adjacent contact-prep source and local Blender 4.3.2 CPU Cycles
(30 samples, no OpenImageDenoise); Pillow for pack/evidence. No network:

```sh
BLENDER_USER_CONFIG=/tmp/lingo-blender-user BLENDER_USER_RESOURCES=/tmp/lingo-blender-user \
  blender -b -t 2 --python render-directional-walk.py
python pack-directions.py
```

If one Lab tile represents one model metre, set the sprite scale to the
inverse of the metadata asset-to-Lab pixel ratio before zoom. If actor scale
changes, scale the stride in world units together with the sprite; otherwise
the plant calibration is invalid. Rigid rotations run only after syncing
Blender’s transform graph; any object scale change rejects the frame.
