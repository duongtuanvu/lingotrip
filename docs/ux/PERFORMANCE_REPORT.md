# UX00 performance baseline (local)
Built Vite preview after #69, Chromium 140.0.7339.186 headless on Dot Cloud Computer, same output assets with two fresh browser contexts, one 3.8 s keyboard movement sample per context. `ready` is from navigation to visible Phaser canvas and interaction control. FPS is a sampled rAF cadence, not renderer throughput, hardware/device acceptance, or production performance.

| Context | Canvas px | Ready | Frames sampled | Approx. rAF cadence | p95 interval |
|---|---:|---:|---:|---:|---:|
| Desktop 1280×900 | 1190×668 | 1,526 ms | 227 | 59.6/s | 16.7 ms |
| Chromium mobile 375×812 (emulated) | 345×428 | 1,238 ms | 228 | 59.7/s | 16.7 ms |

Both contexts changed logical position from (7.40, 8.00) to (6.87, 7.48) while the legacy camera remained tied to the strip. No physical phone, memory stress, CPU profiling or warm/cold comparison in this batch. Compare next renderer with same inputs over multiple runs before setting a release performance claim.

## UX05 layered market sample

Vite preview of the current visual pilot (main PR #83), Chromium 140 headless. Desktop 1280×900 and a 375×812 emulated mobile context, a fresh context for each. The character moved using the same 3.8-second left-arrow input; another local test process was running. Readiness measures opening the page to the first visible layered canvas with camera state. These are smoke-test observations, not a hardware or regression benchmark.

| Context | Canvas ready | Frames sampled | Approx. rAF cadence | p95 interval |
|---|---:|---:|---:|---:|
| Desktop | 1,800 ms | 226 | 59.2/s | 16.8 ms |
| Emulated mobile | 1,900 ms | 229 | 60.0/s | 16.7 ms |

In both contexts the position moved from (7.40, 8.00) to (0.43, 11.59), still inside the authored boundary. This is browser callback cadence, not measured rendered FPS. Hardware mobile, repeatability, isolated comparison against legacy and long-running memory remain UX09 checks.

## UX09-B01 · Market default versus legacy (local baseline)

Three fresh browser contexts per viewport/renderer on the built #149 baseline, four real pointer legs per run, plus five return cycles per setup. Headless Chromium 158 desktop and touch-emulated 375px, DPR 1, reduced motion on and service workers blocked. Each metric is from the browser, not a declared device FPS target.

| Context | Median ready | Median of per-run p95 rAF | Slow intervals (>33 ms / sampled) |
|---|---:|---:|---:|
| Desktop · default layered | 1629 ms | 16.70 ms | 0 / 324 |
| Desktop · legacy | 1579 ms | 16.80 ms | 3 / 325 |
| 375px touch · default layered | 1524 ms | 16.70 ms | 2 / 322 |
| 375px touch · legacy | 1354 ms | 16.70 ms | 6 / 323 |

40 completed Market ↔ Hutong transitions had a single canvas each. Forced-GC JS heap samples are recorded separately; they cover neither WebGL textures nor long-session leak behaviour. Real-device 60/30 FPS, Safari/WebKit, and production remain **UNVERIFIED**.

[Method, retention table, commands and raw capture](../phases/ux09/MARKET_RUNTIME_BASELINE.md).
