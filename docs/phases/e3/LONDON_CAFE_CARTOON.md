# E3 · London café Cartoon

Use the shared `?visual-style=cartoon` flag to opt into the London café. The usual layered café stays default; `?londonCafe=legacy&visual-style=cartoon` chooses the original perspective scene and loads no Cartoon assets. The Tube and all other maps retain their current presentation from this batch.

Warm pale floor, cream/bottle-green bay-window joinery and muted reflected daylight sit behind three separate original Blender fixtures: a retro steam-arm espresso bar with cups and grinder, a framed croissant case, and a green-tiled takeaway island with lidded cups, recycled caddies and napkins. The three bracketing fixtures keep different silhouettes, and their projected floor anchors reproduce the original Phaser footprints. The texture variant does not change en-GB, Sam, the menu/cup learning IDs, the real Tube doorway, language/local storage, or collision. Every missing texture visibly falls back to its existing layered prop. The transparent WebP assets total 72,088 bytes.

## Rebuild

```sh
blender -b -t 3 -P tools/visual-lab/authoring/london-cafe-cartoon/render.py -- \
  --base tools/visual-lab/authoring/render-trial.py --out /tmp/london-cafe-renders
python tools/visual-lab/authoring/london-cafe-cartoon/pack.py --renders /tmp/london-cafe-renders
```

The packer preserves the origin in projected floor pixels during crop and generates atlas metadata. All art is original and no AI/network service is required at gameplay runtime.

## Local verification

Vite build (TypeScript, language schema and offline precache), Prettier, scoped ESLint and two Node tests passed. Six Chromium desktop/375px touch cases verified leaving and re-entering through the existing Tube route, independent London/Beijing progress, offline PWA reload and working Sam interaction, explicit legacy priority, and loading three Cartoon textures versus none in the original. Browser captures compare the same seeded player position. No physical-device or Worker/D1 testing.
