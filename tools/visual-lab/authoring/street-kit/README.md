# D03 · Modern Street independent raster kit

Original local procedural Blender assets with Premium Modern Chibi B
materials and lighting. The seven textures were rendered independently with
transparent surroundings, not extracted from an opaque street backdrop.
No MiniMax, provider keys, network or paid resources. No gameplay code,
runtime AI, default asset, save or production change.

| Asset | Reference ground dimensions (metres) | World integration guidance |
| --- | --- | --- |
| Glass lobby entrance | 2.14 × 0.41 | Position at a real facade opening; align threshold and establish a portal separately from the raster. Closed doors are translucent-looking opaque material proxies. |
| Café frontage | 2.53 × 0.29 | Independent portal and facade strip with physical cup sign and wood paneling; signs are unbranded and use no fake lettering. Project the authored approach outside the door. |
| Planter | 0.829 × 0.578 | Place only on furnishing strip. Plants and trough independently modeled. Do not let the greenery occlude adjacent walk axes unfairly. |
| Curb module | 1.53 × 0.205 | Repeating stone curb with physical joints; align to street boundary. Derive elevation and collision from world geometry, not stone pixels. |
| Paving tile | 0.996 × 0.996 | Square tiling input with minimal microtexture. Use geometric floors rather than piling up overlapping opaque projected tiles. |
| Crossing markings | 1.21 × 0.864 | Four thin non-colliding painted lines, alpha in the gaps and outside. Transform onto street geometry; no road rectangle is baked in. |
| Bicycle rack | 0.982 × 0.561 | Three tubular inverted-U mounts with floor plates. Keep a clear walking aisle separate from the rack. |

Cameras match the apartment references: orthographic azimuth 28°, elevation
39°, B shading and soft lights. All source dimensions 304×352. The exact
model-centre ground position is projected by Blender and stored in
`street-kit-metadata.json`. Scale uses `p × camOrthoScale / 352` for target
scene density `p` logical px per orthographic metre. Align the −Y faces to the
authored layout; art with 28°/39° angles is not a one-to-one geometric
projection for a 45°/30° renderer. Keep collision, actual portal behavior,
separate contact shadow and layer occlusion in the scene. These are
preliminary art dimensions, not scene collision constants.

The two tall fronts represent separate architecture; no flattening the
street or overwriting established gameplay. `street-kit-contact.jpg` is an
offline render sheet only, not a browser gameplay capture. No active opening
animation or real-device performance claim.

Reproduce in this directory; renderer reads the original primitive script one
level up:

```sh
BLENDER_USER_CONFIG=/tmp/lingo-blender-user BLENDER_USER_RESOURCES=/tmp/lingo-blender-user \
  blender -b -t 2 --python render-street-kit.py
python pack-street-kit.py
```

Blender 4.3.2, CPU Cycles with 40 samples and no denoiser. Pillow verifies
identical alpha in the optimized WebP, no boundary clipping, precise dimensions
and file-byte/hash evidence. The contact sheet artwork has dark surfaces for
lobby/café identity and easy-to-read floor-level standalone props.
