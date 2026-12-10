# D03 · A/B/C standalone material-swap study

Six matched sprites per variant: resident male, resident female, building
attendant, sofa, hinged wood door and glazed café frontage. Each variant is
a genuine Blender render or, for B, a byte-identical copy of the existing
B runtime-study asset. No use of CSS recoloring. The A/C sources replace
the real shader roughness, material colors, micro-bump where appropriate, and
light size/color/power. Framing, left/right facing, model transforms, mesh
bounds, curve controls and the orthographic 28°/39° cameras are identical for
each asset's A/B/C triplet. These cameras intentionally match the earlier art
batch, not the exact 45°/30° Lab projection of later workplace art.

- A: warm room-tone with broader softer light, neutral-warm skin fill,
  warm cloth and matte woods; muted green upholstery and low-glare glazing.
- B: actual unchanged original versions, not reformulated for comparison.
- C: crisper daylight, cool architectural surfaces, coral and richer cloth
  texture, separate material and highlight behavior on painted surfaces.

Each set is reskinned static asset input; **the rest of the B pack has not
been rendered for A/C**. In particular, no A/C walk atlas, new poses,
counter or workplace props, tower, sidewalks, environment background or
global art rollout. Using this study does not imply the three styles are
implemented throughout the preview, reviewed by the owner, or approved.

`abc-asset-metadata.json` has measured pack sizes, shared origins,
pairwise mean RGB deltas within overlapping opaque areas and actual file
hashes. RGB deltas demonstrate different images, not visual quality,
runtime performance or on-device usability. `matched-assets-contact.jpg`
is a rendered comparison board, not a screen capture. PNG-to-WebP packing
validates unchanged alpha, sensible cell bounds, and no material option
changes the intended frame or ground origin. Layout checks compare authoring
geometry and cameras rather than trusting image similarity.

Regenerate from this directory (Blender 4.3.2 CPU Cycles with same source
sample counts, no denoiser; Pillow for WebP/measurement):

```sh
BLENDER_USER_CONFIG=/tmp/lingo-blender-user BLENDER_USER_RESOURCES=/tmp/lingo-blender-user \
  blender -b -t 2 --python render-abc-assets.py
python pack-study.py
```

Original local art only; no provider key, external assets, runtime AI,
GitHub changes, deploy or approval request.

## Isolated Lab comparison

A, B and C share the same world definition and collision, room dimensions,
props, camera framing, character ground point and panel controls. A/C use
genuinely separately rendered male/sofa/door/café facade and four movement
atlases. Unmatched props share the neutral B SVG/WebP/geometry by design;
not every prop has a materially distinct art pass. A/C setup did not expand
the separate wardrobe/face controls beyond the currently authored variants.
See [desktop comparison](desktop-matched-runtime.jpg) and
[375px emulated touch comparison](touch-375-matched-runtime.jpg) captured
from actual Phaser previews. These boards are technical, not Gate 1 approval.
