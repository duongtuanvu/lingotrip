# UX09-B18 — Browser cold-load baseline

Measured main #170, `c72ff3b7b2f2a256f5c4f159ef3b5f0a40b28519`, package `lingotrip-3d387b345b5cd8`. This is a startup audit, not a runtime or cache-policy change.

## Reproduce

```sh
npm run build
LT_COLD_BASELINE="$(git rev-parse HEAD)" node scripts/benchmark-cold-load.mjs > cold-load.jsonl
```

Optional: `LT_COLD_PAIRS` (3–12; default 3), `LT_COLD_DIST` (default `dist`), and `CHROMIUM_BIN` for an installed headless Chromium. Use a trusted local build. The script opens a private ephemeral loopback port and shuts it down afterward.

Each pair starts with a fresh browser context and opens the normal Beijing arrivals route without seeding a save or clicking the UI. The repeat is a new page in the same context, not a reload: HTTP cache and app storage may persist across the pair. Service workers are blocked throughout. A shared Chromium process and an already warmed host file cache are deliberate; “cold” means a fresh browser context, not a new OS or browser process. Tests ran serially without artificial CPU/network throttling. The HTTP fixture serves uncompressed assets with `max-age=3600`; the HTML document revalidates using a strong ETag. API calls are served locally as unavailable and no external HTTP request is allowed by the test. These settings do not describe production caching or encoding.

**Shell** is elapsed navigation time to React inserting the gameplay stage. **First draw** is elapsed navigation time to the first real non-clear Canvas 2D draw on a connected canvas marked as the layered airport scene, excluding offscreen texture canvases. On all 12 visits it was `fillRect`. This establishes that Phaser started drawing, not compositor presentation, completion of the full frame, or earliest playable input. Resources are first-party Resource Timing entries whose responses completed by that marker; transfer totals sum their `transferSize` plus the navigation entry. This browser metric includes estimated headers and is not a packet trace, unique requests across the whole session, or a production traffic estimate.

## Results

Chromium headless 158.0.8127.0, Node v24.22.3, Linux 6.18.64 x64, 9 available CPUs. Three cold/repeat pairs per viewport, 12 visits total. Timings are median (minimum–maximum), milliseconds.

| Viewport / visit | Document response start | Shell | First Phaser draw | Completed resources | Zero-transfer resources | Total transfer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop 1280×900 / cold | 4 (2–8) | 651 (612–657) | 1,218 (1,141–1,326) | 44 | 1 | 2,773,905 B |
| Desktop 1280×900 / repeat | 2 (2–4) | 593 (567–1,120) | 1,159 (1,070–1,613) | 44 | 44 | 300 B |
| 375×812 touch emulation / cold | 4 (2–6) | 815 (813–821) | 1,269 (1,259–1,279) | 44 | 1 | 2,773,905 B |
| 375×812 touch emulation / repeat | 1 (1–2) | 592 (584–656) | 1,121 (1,046–1,274) | 44 | 44 | 300 B |

All repeat subresources had zero transfer; only the HTML revalidation was recorded as transferring 300 bytes. The repeated cold-context zero-transfer entry was a second request for `female-front.webp` in the same document, not cross-context cache sharing. Cold samples recorded 1,300,037 B for the scene script and 565,558 B for the entry script, including browser-estimated transfer overhead. Those are priorities for further measurement, not a recommendation to change the current bundle without separate testing. A repeat was slower than its cold pair in two desktop samples; do not infer a predictable speedup from the first-draw medians or equate the 375px viewport with phone hardware.

PASS: fresh build and 12/12 benchmark navigations with a connected, nonzero-sized layered airport canvas, first drawing call, no service-worker controller, no browser page exceptions and no external request. Static script syntax, ESLint, Prettier and invalid pair-count rejection passed. Local uncompressed fixture only: network throttling, physical phone, Safari/WebKit, production and paid infrastructure were not tested.

[Machine-readable summary](evidence/cold-load-baseline-chromium.json). Retained local raw JSONL SHA-256 `811d6cbe6f18f9a13fd4f6cf95acc4d5aa4abd759248ff8e7cd15630a65f2fa9`.

