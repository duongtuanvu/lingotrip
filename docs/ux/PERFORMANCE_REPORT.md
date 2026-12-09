# UX00 performance baseline (local)
Built Vite preview after #69, Chromium 140.0.7339.186 headless on Dot Cloud Computer, same output assets with two fresh browser contexts, one 3.8 s keyboard movement sample per context. `ready` is from navigation to visible Phaser canvas and interaction control. FPS is a sampled rAF cadence, not renderer throughput, hardware/device acceptance, or production performance.

| Context | Canvas px | Ready | Frames sampled | Approx. rAF cadence | p95 interval |
|---|---:|---:|---:|---:|---:|
| Desktop 1280×900 | 1190×668 | 1,526 ms | 227 | 59.6/s | 16.7 ms |
| Chromium mobile 375×812 (emulated) | 345×428 | 1,238 ms | 228 | 59.7/s | 16.7 ms |

Both contexts changed logical position from (7.40, 8.00) to (6.87, 7.48) while the legacy camera remained tied to the strip. No physical phone, memory stress, CPU profiling or warm/cold comparison in this batch. Compare next renderer with same inputs over multiple runs before setting a release performance claim.
