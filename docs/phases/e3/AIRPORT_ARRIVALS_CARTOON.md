# E3 · Beijing airport arrivals Cartoon

Only the PEK arrivals map changes. Use `?visual-style=cartoon` for the brighter terminal. The existing layered airport remains default. `?airport=legacy&visual-style=cartoon` explicitly keeps the old perspective airport and requests no Cartoon textures.

Warm stone, sage wayfinding lanes and reflected window light define the floor while retaining the existing cuts and real doors. Four original Blender models replace seven fixture instances: the low baggage reclaim belt with three colored suitcases, tubular luggage trolley, suitcase-pictogram information display, and ticketing counter with a visible printer. The four WebP assets total 77,134 bytes. Opaque hits, projected origin, foot shadow, floor footprints, NPC geography and save format remain the existing Phaser path. If one texture is absent the existing procedural fixture paints instead. Taxi and Airport Express doors and all learning IDs are unchanged.

## Rebuild

```sh
blender -b -t 3 -P tools/visual-lab/authoring/airport-cartoon/render.py -- \
  --base tools/visual-lab/authoring/render-trial.py --out /tmp/airport-cartoon-renders
python tools/visual-lab/authoring/airport-cartoon/pack.py --renders /tmp/airport-cartoon-renders
```

The packer preserves the origination point of the measured 31 × 22 world projection and generates the atlas metadata. All art is original, with no runtime API or AI dependency.

## Local verification

Vite build (including TypeScript, language validation and offline package), Prettier, scoped ESLint and three Node cases passed. Chromium desktop and 375px touch each verified the baggage sign lesson, the real Airport Express door to Dongzhimen, the actual Taxi door to Dongcheng with destination reload, the original layered airport and explicit perspective fallback. The three existing gateway worlds remain unchanged. Both fallback modes request zero Cartoon assets. A first mobile test selected the outer steel framing instead of the visible door badge and moved on the floor; the final test taps the user-visible entrance badge. Worker/D1 and physical devices were not tested; the lesson used the shipped local fallback.
