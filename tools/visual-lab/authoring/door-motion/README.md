# D04 · Apartment wood door opening atlas

Original standalone Blender poses using the exact apartment-kit walnut slab,
lever, threshold and frame. The four frame pieces stay rigidly fixed. The
slab, lever, lock, seams and visible hinge leaves rotate as one rigid group
about the real vertical hinge axis on the left, xy=(-0.487, -0.090) model
metres; positive swing opens into model +Y (front public face −Y). The
lever follows its physical arc and is correctly occluded by the jamb around
several mid-swing views. No horizontal translation, mirroring or fade is
used to fake a hinge.

The new Lab orthographic camera is **45° azimuth/30° elevation** through the
entire animation. The original apartment static wood-door raster was
28°/39°, so swap to frame 0 for the closed state rather than mixing both
sets at run time. Use the projected ground pivot from the JSON. Match model
world scale to the room and hold the floor boundary, threshold and jamb
anchor fixed. The door slab's height and bottom clearance above the
threshold do not change as it rotates.

Six unique 304×352 RGBA renders (0°, 12°, 29°, 48°, 66°, 81°) packed
row-major into one 912×704 WebP atlas. Source alpha is identical after
packing. The 735 ms sample timing is suggested art metadata, not a game
interaction. Closed/open art can be played in reverse where appropriate.
No collision/portal state, wall cutout, passable width, opening scheduler
or ownership rules are implemented. Add collision and safety checks to the
Lab explicitly if integrating. No production or existing art files changed.

The local Blender evidence is a contact sheet and an in-place GIF; neither
is gameplay. Original geometry only with Blender 4.3.2 CPU Cycles, 42
samples, no denoising, no downloads or external generators.

```sh
BLENDER_USER_CONFIG=/tmp/lingo-blender-user BLENDER_USER_RESOURCES=/tmp/lingo-blender-user \
  blender -b -t 2 --python render-door-motion.py
python pack-door-motion.py
```
