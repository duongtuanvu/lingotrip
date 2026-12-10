# D04 · Attendant standing-desk loop, isolated art proof

One original local Blender animation for an adult logistics attendant reading
a standing-workstation laptop, reaching, alternating two key taps, checking
and recovering. Includes one separate upright idle frame. This is **asset
authoring only**, not an implemented NPC activity, life system, game agent
or scene interaction. No animation API, paid tools or runtime calls.

Model roots and actual shoe soles stay at floor Z=0 for every frame. Each
sleeve is attached from shoulder through elbow to wrist, and a separate
small connected fingertip moves toward the key deck in tap poses. Head pitch
and yaw pivot around the neck while the work garment and legs remain in
place. The exact 45° azimuth/30° elevation orthographic Lab camera is the
same scale and crop as the walking pack; cell 272×304, ground pin
(136, 247.2053). This is a single authored heading: SW on screen, front
native −Y. No geometry flip, and no mirrored mixed hand placement.

The desk and laptop are not baked into the motion sheet. The separate
Blender composition uses the actual workplace kit desk and laptop, in model
metres: desk top 1.118, laptop key deck nominally 1.163, desk centre y=-0.79,
laptop y=-0.601, laptop yaw 180° so screen faces the operator, actor origin (0,0,0). Store marker/ordered state separately
if staging later; a sprite alone doesn't have a collision, scheduler,
intention or emitted event. The scale and hand positions should not be
transferred to differently sized desks. Key presses are a stylized
visual gesture, not ergonomic/skeletal motion capture.

- `attendant-desk-work.webp`: seven authored row-major poses in a 4×2
  atlas; frame 7 spare/transparent. Suggested durations are
  360/180/120/145/145/220/230 ms, not a browser FPS benchmark.
- `attendant-upright-idle.webp`: a still frame at exactly the same pivot.
- `desk-action-metadata.json`: phases, durations, projected pivots,
  bounds, approximate marker transform, actual alpha-pack verification,
  sizes and SHA-256 hashes.
- `desk-action-contact.jpg`: seven poses plus upright idle and three local,
  assembled over-the-shoulder scene renders. These are Blender outputs, **not** a screenshot
  from Lab. The tap/hand pose visual fit must still be checked in Phaser,
  with animations, focus, occlusion and accessibility handled by the app.

Source and rendering only; original Beta art materials retained, no shipped
scene/UI changes. Blender 4.3.2, CPU Cycles, 38 samples, no denoiser; Pillow
for PNG-to-WebP validation. Sources re-use the adjacent D04 and café/workplace
definitions without running their exporter or touching their files.

```sh
BLENDER_USER_CONFIG=/tmp/lingo-blender-user BLENDER_USER_RESOURCES=/tmp/lingo-blender-user \
  blender -b -t 2 --python render-desk-action.py -- --proof
python pack-desk-action.py
```
