# Premium sofa Phaser study — isolated #223 base

Preview flag: `/?sofa-study=1`, then select Premium and Căn hộ. In **Quanh đây**, choose **Thử ngồi trên ghế sofa** and later **Đứng dậy khỏi ghế sofa**. The ordinary **Đến gần: Ghế sofa** lesson remains independent. Flag is not a production or other room change; Cozy and Urban keep their existing sofa/footprints.

- Normal navigation uses the real Lab route and collision, ending at an exterior legal dock (2.725,1.30) in the calibrated footprint. During authored frames this stays the authoritative player/camera/minimap coordinate; nobody walks through furniture. After reverse, the pose is held at frame 0 until walking actually succeeds, so no reset/facing pop when standing ends. Initial swipe/walk-to-turn art uses sampled sprites and does not physically prove a continuous foot-contact match.
- The sofa and actor cells share world scale 122.6406px at 45°/30°. Props use existing room layers, and pose sprite draws immediately in front of the sofa. Ground shadow uses the sampled planted heel(s), not art bounds. The render-only contact poses do not alter collision geometry.
- Reduced-motion users starting with this preference get an explicit explained no-op for the Sit action and retain the full learning interaction; there is no jump to seated pose. Mid-action OS toggle has not been validated.
- Old packs and asset paths are unchanged by default; Vite can still build/copy the three files. The 114,462 bytes are in a separate 120,000-byte study pack; the existing Premium pack budget and files are unchanged.
- No shared app edits, Github write, deployment or gate. The model and pixels are original local Blender authored, not MiniMax.

## Minimal selected staged file list
- `main.ts`, `sofa-motion.ts`
- `packs/sofa-study/{manifest.json,validated.json}`
- `packs/sofa-study/textures/{apartment-sofa-calibrated.webp,actor-sofa-sit-stand.webp,sofa-dock-atlas.webp}`
- `authoring/sofa/sofa-dock-metadata.json` (runtime uses authored contact coordinates)
- `sofa-study.spec.ts`, `playwright.sofa.config.ts`, optionally this report and authoring evidence, not generated source rasters

## Verified locally
- Build and `tsc --noEmit -p tsconfig.json` pass.
- Asset pack validator + targeted geometry/asset unit tests: 9 passed.
- `CHROMIUM_BIN=/tmp/chromium playwright test --config playwright.sofa.config.ts`: 6/6 passed in 28s. Both Desktop 1024 and emulated touch 375 inspect all 13 dock + 5 sit frames in order, stable world anchor, stable reverse-entry pose, resumed navigation, learning panel, reduced-motion no-op, and original pack behavior for default Premium, Cozy and Urban. Main mobile interaction uses `.tap()`.
- `browser-sofa-comparison.jpg`: actual Chromium screenshots (baseline, opt-in seated, after standing, 2 viewport sizes; mobile crops whitespace to compare). Raw images are in `test-results/sofa-study`. Both seated screenshots manually inspected. Not a physical device or a scene video.
