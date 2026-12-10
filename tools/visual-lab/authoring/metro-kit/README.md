# D03 modern metro art trial

Original four-prop family for an unbranded, modern Beijing-inspired station:
ticket kiosk with screen and collection tray; one closed fare gate with card
reader and a safety paddle; repeatable platform edge with tactile studs; and
a bilingual platform-direction sign. Labels are generic 购票 / Tickets and
站台 / Platforms. There is no transit operator logo, replicated station map,
branding, real fare, traveler data, or external API.

`metro-review-board.png` is the independent Blender authoring review, **not a
gameplay screenshot**. Pack validation passed with **31,590 / 65,000** encoded
texture bytes across four 384×384 transparent WebPs. Each model contacts its
world ground plane at Z=0. Pixel perimeter and root-contact assertions passed;
decoded WebP alpha matches the original 8-bit renderer alpha exactly. Assets
do not include baked shadows. The platform top is intentionally above its base.

## Future Phaser hookup

Scripts and manifest are staging only. Use a distinct lazy Lab pack loaded
only for a dedicated metro art room, if later requested. Use `artHeightLabPx`
and `anchorPx` from `metro-art-metadata.json` to keep one model metre per
world tile, at 45° azimuth / 30° elevation. Game-relative X maps to Blender X;
game-relative Y maps to negative Blender Y.

- Kiosk: local world blocker X −0.40…0.40, Y −0.35…0.34. Approach (0, 0.99)
  from the visible screen side. Small sign text is illustrative and needs a
  real accessible button/label at game scale.
- Fare gate: one **closed** prefab with conservative blocker including the
  visible paddle. Pairing, lane clearance, open-state art, card UI, and portal
  behavior are not part of this asset. Its lit indication is decorative,
  not evidence that a passerby can enter.
- Platform module: join every 2.4 world units along X. Track side is +Y.
  Set the end of the walkable area independently (recommended local Y=0.40,
  before the stripe’s center at Y=0.439). The broad normal walking surface
  is Z=0.1415 m above the raster’s Z=0 root; offset the sprite down by the
  projected height when adjoining a floor layer at Z=0. Do not turn entire
  module sprite alpha into a collider or a walkable rail.
- Direction sign: post base is the only floor obstacle. Plate starts at
  Z=2.223 m; verify model clearance when swapping player styles. Arrow faces
  screen right from this specific camera; do not auto-mirror Chinese text.
  If converting it to player guidance, validate the arrow against actual
  layout and provide a text alternative.

## Reproduce

`render-metro-assets.py` uses only the geometry and material definitions from
the existing `tools/visual-lab/authoring/render-trial.py` without executing the
base renderer's generation loop. Use Blender and the locally installed
Noto Sans CJK SC Regular OTF; for Debian's TTC package extract the SC face with
FontTools from the regular collection (look up family name ending in
`CJK SC`). Run Blender headless with
`--python render-metro-assets.py -- --base <render-trial.py> --font <SC.otf>`,
then `python3 pack-metro-assets.py` and the repository
`validate-visual-assets.mjs pack/manifest.json` validator. Preserve the exact
manifest ID, root and asset hashes in any future integration.

Noto Sans CJK glyphs are rendered from the system Noto CJK font
([upstream source](https://github.com/notofonts/noto-cjk), SIL Open Font
License 1.1, local fonts-noto-cjk package). No font binaries ship in this pack.
Furniture meshes, material palettes, hardware shapes and layouts on the
review board are original to this trial.

No Lab route, gameplay, browser, camera-motion, real transit integration,
production publication or Gate approval was implemented or verified here.
