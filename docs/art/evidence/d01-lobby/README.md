# D01 · Three matching Modern Soft Chibi concept renders

These studies use original Blender geometry from the local trial, not
MiniMax, another provider, Phaser or game captures. They are **not** a Gate 1
candidate package. This one matching subject does not replace browser gameplay
tests, the comparable outdoor scene, character controls or walking checks.

- Same physical floor and grout lines, wall cutaway and lobby portal. Same
  actual corner lamp, side table and sofa against the wall. Furniture and
  clear path have identical coordinates across all images.
- Same existing trial characters, positions, geometry, clothes and neutral
  poses. Same camera: orthographic 39° above ground, 28° azimuth, camera
  target (-0.02, 0.41, 0.83) and 4.27 orthographic scale, on a 746×576
  canvas. No recrop by style.
- Image colors come from each scene’s actual materials and lamps. The designs
  are not recolor filters on output pixels. All shadows in these renders
  are computed by CPU Cycles against the floor. An independent layout-only run
  verified identical transforms and bounds for 251 mesh/curve/camera objects
  in all three scenes; see `layout-check.json`.

| Study | Controlled differences |
| --- | --- |
| A | Warm ivory broad key (5.0 Blender units), strongest ambient; matte sage upholstery (roughness .81), subtle relief texture and warm ceramic stone. |
| B | Cooler fill against stronger soft rim; slate satin fabric (.58), lowest relief amplitude and most reflective blue glazing (.22). |
| C | More directional key (3.1 Blender units), texture on stone and fabric, medium-rough upholstery (.71), cool paint and restrained coral accents. |

The value steps are study parameters, not physical surface measurements.
`measurements.json` records the actual file dimensions/byte counts, hashes
and RGB statistics of the render exports. Nothing here measures FPS, asset
delivery cost in a browser, or iPhone performance. B is a promising direction
to prototype, not an approved style.

## Reproduce

```sh
BLENDER_USER_CONFIG=/tmp/lingo-blender-user BLENDER_USER_RESOURCES=/tmp/lingo-blender-user \
  blender -b -t 3 --python render-style-comparison.py
python make-board.py
# Optional geometry-only check (does not render again):
blender -b -t 2 --python render-style-comparison.py -- --check-layout
```

Blender 4.3.2 CPU Cycles, 40 samples and no denoiser, PNG source and JPG
review board using Pillow. No network or paid materials. No gameplay code
or defaults are touched.

## Checked-in evidence

The [matched comparison board](matched-style-comparison.jpg) is the deliverable in this directory. Individual PNG/JPGs can be reproduced using the source scripts; they are not included in the app or PWA.
