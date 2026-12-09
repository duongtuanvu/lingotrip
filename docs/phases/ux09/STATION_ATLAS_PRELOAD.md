# UX09-B26 — Dongzhimen preload audit

Baseline: main #176, `9b16d93fa401cc4c789ba14145439419cc4b4aa3`; isolated candidate also contains the unrelated #177 progress-storage fix.

## Why this station can defer atlases

The default layered Dongzhimen platform paints rails and floor with Phaser Graphics. Of the 23 station entities, 22 have generated geometry via `stationFurniture`. That includes all three train segments, the ticket machines and counter, gates, signs, seats and exit frames. Only Hà Bình (`he`, `player-dusk`) needs diorama art from the cast atlas. The player uses the pre-existing character assets; layered station does not render legacy backdrop scenery or invoke the Beijing market dynamic-entity runtime.

The layered station now keeps `city-cast.webp` (95,616 B) for the NPC, and defers `beijing-today.webp` (208,282 B) and `landmarks.webp` (224,588 B): 432,870 B of local asset bodies across two requests before the player leaves the layered station. These are public file sizes, not wire bytes or a measured speedup. An atlas already loaded earlier in the same session isn't evicted. Legacy Dongzhimen, the tutorial station and all other layouts retain existing behavior. The PWA precache list and policy are unchanged.

## Verification

```sh
npm run build
npm run test:e2e -- ux09-station-atlas-preload.spec.ts ux08-dongzhimen.spec.ts
```

The focused cases block service workers and use fresh desktop and emulated 375px Chromium contexts so startup asset requests are observable. After the request assertions, the default scene test physically clicks/taps the real ticket kiosk and inspects the learning dialog. Existing station tests separately exercise the physical exits, the old renderer, and offline restoration of the existing save.

- Baseline (expected red): 2/2 fresh layered visits requested all three atlases, including the two unused files. The renderer and station were asserted before inspecting requests.
- Candidate: 8/8 Chromium headless 158.0.8127.0 cases passed across desktop and 375×812 touch emulation, with cast-only layered startup, all three legacy requests, kiosk learning dialog, airport and Dongcheng exits, and offline restoration of station position/name.
- Typecheck, fresh Vite build, scoped ESLint/Prettier and 17/17 station/model/save Node tests passed. The offline package audit still checks 152 precache URLs and 14 default/legacy pairs.
- The local Worker was not running. Browser verification covers the packaged dialog and gameplay, not live language API responses, Safari, hardware mobile or production timing. No cache manifest change.

