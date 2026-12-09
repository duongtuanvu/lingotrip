# D03 · Apartment art kit / Premium Modern Chibi material trial

Seven **independent** original Blender assets. This is a raster kit for the
Design Lab, not production art, a complete build or actual player interaction.
No store assets, MiniMax work, external generative service or paid dependency.
The existing cast, styles comparison and main game are unchanged.

Blender 4.3.2 CPU Cycles (two threads, 40 samples, no denoiser), same soft
window key/cool fill/higher soft rim as B, orthographic 39° elevation and 28°
azimuth. Each 304×352 source is framed at an appropriate ortho scale.
Pillow WebP protocol preserves every source alpha pixel, verifies no image
touches the frame and records the actual dimensions, bytes and SHA-256.

| Asset | Model footprint (m) | Height (m) | Ground origin on 304×352 canvas |
| --- | --- | --- | --- |
| Wood door | 1.17 × 0.24 | 2.22 | 152, 283.85 |
| Coffee table | 1.23 × 0.68 | 0.544 | 152, 217.67 |
| Tall window | 1.44 × 0.25 | 2.356 | 152, 282.73 |
| Floor lamp | 0.373 × 0.373 | 1.62 | 152, 281.06 |
| Shoe cabinet | 1.19 × 0.54 | 1.036 | 152, 254.92 |
| Back wall | 2.02 × 0.17 | 2.15 | 152, 267.46 |
| Cutaway wall | 2.02 × 0.17 | 0.66 | 152, 207.60 |

The origins are Blender projections of model (0,0,0), not inferred from
bitmap bounds. Put each origin at its world geometry anchor, not at image
center or alpha-bottom. At desired scene density `p` logical pixels per
orthographic world metre, a sprite with metadata `camOrthoScale=s` should be
drawn at image scale `p × s / 352`; this preserves a shared model size despite
different crops. Compute navigation and approach separately from the model's
reference dimensions. These are style/size candidates, not current map units.

- Wall-facing fronts look toward local −Y. Place cabinets, window panels and
  walls along consistent world axes; re-render alternate orientations rather
  than mirroring door hinges by default. Use the full and cutaway wall with
  the same footprint and different visibility, not two obstacles.
- Wood door is the closed raster. Its slab, hinge, lever and frame are separate
  geometry in source. The visual doorway's clearance, animation and OPEN state
  must be integrated separately; the raster does not perform a transition.
- Window glazing is an opaque stylized proxy, not a baked outdoor illustration.
  Foreground, glass, floor, shadow and occluding physics remain separate.
- Feet, bases and toe kick are modeled; the rasters do not include a baked
  ground shadow. Reuse a separate wall contact strip/ground ellipse when the
  scene geometry calls for it so actors and props stay anchored.

Reproduce from this directory; renderer reads the original primitive script
one level up (no network):

```sh
BLENDER_USER_CONFIG=/tmp/lingo-blender-user BLENDER_USER_RESOURCES=/tmp/lingo-blender-user \
  blender -b -t 2 --python render-apartment-kit.py
python pack-apartment-kit.py
```

`apartment-kit-contact.jpg` is the inspected render sheet. Total optimized
WebP: **38,446 bytes**; no claim about game transfer cost or performance.
