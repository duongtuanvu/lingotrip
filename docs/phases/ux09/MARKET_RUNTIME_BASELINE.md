# UX09-B01 · Default market runtime baseline

Source for this measurement: main `fc41a3cebfd2faa04bea003229546b489d93ebe5`, the state after PR #149. Benchmark only; no new gameplay defaults and no production actions.

## Reproduce
1. On Node 24, run `npm ci` and `npm run build`.
2. In one terminal, run `npm exec -- vite preview --host 127.0.0.1`. This scenario needs no login, remote APIs, or production database.
3. In another, run `LT_MARKET_ORIGIN=http://127.0.0.1:4173 node scripts/benchmark-market-runtime.mjs > market-runtime.jsonl`; set `CHROMIUM_BIN` if using a local Chromium executable rather than the Playwright-managed browser. Optional `LT_MARKET_REPEATS` and `LT_MARKET_CYCLES` default to 3 and 5. A shortened run is for harness diagnosis only.

## Method

Captured on 2026-12-09, Chromium 158.0.8127.0, Node v24.22.3, Linux 6.18.64 x64 on the Dot Cloud Computer, guest-reported AMD EPYC 9V74 with 9 logical CPUs available and about 9.7 GiB reported RAM. No CPU/GPU pinning or load isolation. Vite built preview served on localhost:4237; service workers blocked, no remote work or production APIs. Build/typecheck and benchmark-script ESLint passed.

- One headless Chromium browser, sequential runs, DPR 1, 1280 × 900 desktop clicks and 375 × 812 emulated touch taps. Fresh contexts for each device/renderer/readiness run, service workers blocked; alternating which renderer opens first. Host/browser binary may stay warm. All cases have the same reduced-motion setting so adjustment and camera easing do not change the pointer projection.
- Readiness: navigation call to the running named Phaser scene, visible canvas, expected renderer and enabled nearby control, plus camera data for the new floor. Not a network-cold production page/first frame metric.
- Pointer targets cover four verified legs of about 2.7 units per run. The two branches use different walkable geometry, so endpoints differ even though approximate lengths match. Recorded intervals span actual changes to the exposed movement position (SVG minimap transform for layered, stage position attribute for legacy). Movement changes are published periodically, so the first and last short segments may be omitted. No scripted screenshot or idle-only FPS sample. `>33 ms` (literal) and `>33.4 ms` (over two 60 Hz frame periods with rounding) are both captured. The table reports the median and range of per-run percentiles. Slow counts are totals with the interval count as denominator; full rows retain each run and leg.
- Retention: a separate fresh context for each device/renderer makes repeated actual Market ↔ Hutong portal trips using the existing accessibility interaction list. Count canvases at each completed transition, capture forced-GC JS heap and CDP node/document counters before trips and after each return. Small sample does not prove leak freedom; it excludes textures, GPU, native/raster and Worker memory.
- This is a shared Linux cloud host and rAF is callback cadence, not rendered frames or frame delivery on phones. No physical phone, Safari/iPhone, network shaping or production measurements. WebKit 2215 browser launch was blocked on this runner by unavailable GTK4/WPE dependencies; this is not a failing gameplay result.

## Results

| Context | Ready median [min–max], ms | rAF intervals | p50 median [range], ms | p95 median [range], ms | >33 ms / >33.4 ms |
|---|---:|---:|---:|---:|---:|
| Desktop · default layered | 1629 [1596–1651] | 324 | 16.70 [16.70–16.70] | 16.70 [16.70–16.80] | 0 / 0 |
| Desktop · legacy | 1579 [1199–1903] | 325 | 16.70 [16.70–16.70] | 16.80 [16.80–16.80] | 3 / 2 |
| 375px touch · default layered | 1524 [1452–1898] | 322 | 16.70 [16.70–16.70] | 16.70 [16.70–16.80] | 2 / 1 |
| 375px touch · legacy | 1354 [1137–1501] | 323 | 16.70 [16.70–16.70] | 16.70 [16.70–16.80] | 6 / 4 |

All 48 click/tap legs travelled 2.69–2.70 world units. The canvas was 1190 × 668 desktop and 345 × 428 at 375px.

| Context | Forced-GC JS heap, MiB (rounds 0–5) | Round 1 → 5 | DOM nodes, range | CDP documents, range | Canvas count after each transition |
|---|---|---:|---:|---:|---:|
| Desktop · default layered | 8.24 / 9.34 / 9.54 / 9.59 / 9.82 / 9.83 | +0.50 MiB | 961–1054 | 42–43 | 1–1 |
| Desktop · legacy | 7.66 / 8.87 / 9.09 / 9.26 / 9.37 / 9.55 | +0.68 MiB | 799–891 | 33–34 | 1–1 |
| 375px touch · default layered | 8.15 / 9.20 / 9.55 / 9.52 / 9.76 / 9.96 | +0.76 MiB | 961–1054 | 42–43 | 1–1 |
| 375px touch · legacy | 7.81 / 8.90 / 9.12 / 9.28 / 9.39 / 9.57 | +0.67 MiB | 799–891 | 33–34 | 1–1 |

Each round makes two in-game scene transitions, so the four setups observed 40 successful transitions. The initial CDP sample was before the first trip. Compare the post-warmup samples separately from the initial scene; blocked service workers and a forced GC alter the profile versus regular play.

The chosen route exercised sustained movement but did not trigger a quest, dialogue or asset-heavy event. This is an early comparison only. Physical FPS targets, WebKit/iPhone, long-session leak freedom and production remain **UNVERIFIED**.

Raw evidence: [Chromium JSONL](evidence/market-runtime-chromium.jsonl).
