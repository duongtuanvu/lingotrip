# E3 · Hotel lobby Cartoon

This batch updates the Beijing **hotel lobby** only. Preview locally by opening the existing hotel through the Dongcheng entrance with `?visual-style=cartoon`. No query uses the existing layered artwork; `?hotel=legacy&visual-style=cartoon` explicitly keeps the pre-layered perspective fallback. The adjacent guest room is a distinct map and is not restyled in this batch.

Warm limestone, pale sage wall panels and daylight glazing replace the colder lobby finishes in Cartoon mode. The recognizable props are five independent Blender renders: check-in desk with quartz worktop and fluted wood, separate two-seat sofa and armchair with brass feet, coffee table with a ceramic planter, and blue open-frame housekeeping cart with folded linens. Their art was authored in 3D; Phaser renders grounded 2.5D textures with the existing projected perspective, stable floor contact and shadows. The five bundled WebP files total 93,450 bytes.

The existing map, approach points, furniture footprints, navigation, interactions, IDs, saves, elevator, room doorway, exterior entrance, and data bindings are untouched. The desk height aligns to the unchanged front desk props. Each missing texture falls back individually to the existing procedural art rather than hiding the object.

## Rebuild art

From the repository root:

```sh
blender -b -t 3 -P tools/visual-lab/authoring/hotel-cartoon/render.py -- \
  --base tools/visual-lab/authoring/render-trial.py --out /tmp/hotel-cartoon-renders
python tools/visual-lab/authoring/hotel-cartoon/pack.py --renders /tmp/hotel-cartoon-renders
```

The packer preserves the projected floor origin when cropping alpha and generates `hotel-cartoon-atlas.ts`. Assets are original project artwork with no runtime generation or AI dependency.

## Local verification

Vite production build (includes TypeScript and published language schema), scoped ESLint and three Node tests passed. A separate Chromium Playwright test passed on desktop and 375px touch emulation: enter through the original Dongcheng door, load all five assets, walk the lobby, tap the lift directory and reception bell, exit/reload, and re-enter with the existing artwork (no Cartoon assets loaded). The local browser run used bundled language fallback; Worker/D1 and physical devices were not tested. Evidence is from the layered lobby during play, not a concept render.
