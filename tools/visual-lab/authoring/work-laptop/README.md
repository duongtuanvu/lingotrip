# Workplace laptop · screen facing the operator

Original standalone Blender re-render of the laptop used in the standing-desk
proof. A real 180° rotation about its local desk attachment orients the
screen toward the attendant (+Y relative to laptop). Geometry is unchanged;
shader and camera are not mirrored. At the existing Lab viewing angle,
players looking from the front of the attendant see the back of the screen,
which is expected. The screen is visible from over the attendant’s shoulder
in the separate work-action proof.

Place at model coordinates x=0, y=−0.601, z=1.118 relative to the work actor's
floor root. Use projected attachment **(152,238.2211)** from the 304×352
image, not the alpha bounds. Camera is orthographic at 45° azimuth, 30°
elevation, scale .73; use the same Lab projection and world scale as the
parent desk/actor. Registration metadata supplies two key top positions in
3D and image space. This component is visual staging, not a work or
movement system.

The operator-facing WebP preserves exact source alpha, is 5,410 bytes and
has a different SHA-256 from the unrotated laptop. Measured bounds, hashes
and coordinates are in operator-facing-metadata.json. The inspected local
laptop-operator-facing-proof.jpg is not a gameplay capture. Only this folder
changed. Blender 4.3.2 CPU Cycles 40 samples, Pillow WebP packing, no
provider/network or production.

```sh
BLENDER_USER_CONFIG=/tmp/lingo-blender-user BLENDER_USER_RESOURCES=/tmp/lingo-blender-user \
  blender -b -t 2 --python render-operator-laptop.py
python pack-operator-laptop.py
```
