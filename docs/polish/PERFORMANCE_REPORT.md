# Initial performance measurements

Baseline local asset bytes and limits are in [POLISH00](BASELINE_AUDIT.md). No physical-mobile frame-rate claim is supported. Later compare cold and warm load, repeat map entry, frame time percentiles and stalls, texture count and sustained memory with the same browser/device, route, viewport and settings. Report bytes and actual recording conditions; do not infer GPU memory from compressed files.

## Market paving comparison · POLISH08-B01

Local headless Chromium, canvas renderer, device scale factor 1, desktop 1280 × 900 and an emulated touch viewport at 375 × 812. Match the initial camera and travel from world (9, 10.25) to (7.75, 9) and back via real input, verify both persisted arrival points, then collect a 3.6-second requestAnimationFrame window. Three runs per viewport per build; medians below summarize the runs, not hardware throughput. Baseline main `312e9fe2a6059467cc1fa6f6e162eb5e633be2ec`.

| Viewport | Median interval before / after | Median run p95 before / after | Total intervals over 33.4 ms before / after |
| --- | --- | --- | --- |
| Desktop | 16.7 / 16.7 ms | 16.8 / 16.8 ms | 3 / 5 |
| 375px | 16.7 / 16.7 ms | 16.8 / 16.8 ms | 4 / 8 |

The median and p95 were unchanged in this short probe; the after sample had more long intervals. Do not claim a performance gain or a device FPS guarantee. No sustained memory or physical mobile profile was taken.

Reproduce: serve each built `dist` under a local static server (default port 4183), set `LT_PAVING_BASE_URL` and `LT_PAVING_PROBE_OUT` as needed, and run `node scripts/benchmark-market-paving.mjs`. The [before](../phases/polish08/evidence/frame-times-before.jsonl) and [after](../phases/polish08/evidence/frame-times-after.jsonl) logs retain all six samples for each build.
