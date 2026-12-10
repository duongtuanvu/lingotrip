# D06 workplace attendant original art trial

Local Blender render using the project's rounded character rig, no model,
texture, lettering, AI service or other network dependency. The cream canvas
uniform, rust shirt and chestnut asymmetric bun distinguish this operator
from the pilot avatar at game scale. The portrait is a deliberately tighter
128×128 crop of the same geometry.

Reproduce from this authoring directory with:
`blender -b -t 2 --python-exit-code 1 --python render-attendant.py -- --base ../render-trial.py`,
then `python3 pack-attendant.py`. The default --base was chosen for placement
under tools/visual-lab/authoring/attendant/, with the parent render-trial.py.
The Blender scene's two sole ground bounds are 0 m. The transparent 272×304 image
uses the identical 45° azimuth / 30° elevation, orthographic 2.71 scale,
and projected foot pivot (136,247.2053) of the original stand asset. Shoe
tip pixels below the root are natural perspective overhangs. The WebP alpha is
byte-identical to decoded PNG alpha; there is no baked object shadow.
The composite PNG is authoring evidence with an illustrative scene shadow,
not a Phaser screenshot.

## Integration delta

- Append manifest-entry.json to Premium's source asset list and put
  coordination-attendant.webp in the corresponding textures/ directory.
  Regenerate validated.json with the repo validator. Do not delete
  workplace-desk-idle: the work animation still needs it.
- Change only the workplace-attendant.ts visual asset ID to
  workplace-coordination-attendant. Preserve its ground coordinates, approach,
  footprint and artHeight. For pose consistency, do not alter the D04 desk lab.
- Use coordination-attendant-portrait.webp for the dock's image (presentation
  only, not a world sprite). Its bytes are separate from the pack, with the
  aggregate cost supplied below; an awaitable browser verification still
  belongs to the integration batch.
- Sprite 6,202 bytes; portrait 6,234 bytes. Validation of the D04 source pack plus
  sprite: 340,988 of 350,000 bytes; including the separate portrait: 347,222.
  Revalidate on the destination branch, which may have other newly merged assets.
- On the integrated preview, Premium texture bytes are 368,634 / 375,000; the 6,234-byte portrait is lazy and remains outside the Phaser pack.
- No change to character creation, save/progress, existing assets, Gate or
  deployment. The apron-free uniform and pose have not been tested in-app yet;
  there is no separate walk cycle for this stand-only trial.
