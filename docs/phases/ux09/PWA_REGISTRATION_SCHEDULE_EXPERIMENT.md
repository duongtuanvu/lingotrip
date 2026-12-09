# UX09-B30 · PWA registration timing A/B protocol

**PASS: 24/24 local Chromium arms, 12/12 pairs after correcting cache readiness polling.** This batch supplies an experimental harness, deterministic tests and standalone measurements. The app, Service Worker, packaged art, cache revision, precache list and deployment are unchanged.

## Fixed bundle and intervention

The test-only branch starts from `8669e2b34e85179f8437716991b69b332b732428` (#181). The local harness reads the exact frozen artifact copy, digest `924731039cb027fa5c39a1ca2f30bc82c5ad0b6ade0297dff2840adbb1522fa7`, cache `lingotrip-272e8820b77740`, 152 entries; the worker script and bundle hashes are recorded in the plan. This does not mutate the active regression checkout and does not replace B25’s network observations.

A browser init script wraps only the exact same-origin `/sw.js` registration:

- **Baseline:** forward immediately at the normal app call. Both arms run the same marker instrumentation.
- **After draw:** wait for a successful drawing call on the connected, expected, layered Phaser gameplay canvas. Detached graphics/texture canvases, wrong maps and the legacy renderer do not release the gate. If the app requests registration after that draw, forward it directly. A configurable, foreground fallback timer defaults to **2,000 ms after the registration request**. A frozen or closed browser page may not run timers; that timer is not an offline-guarantee deadline.
- No new `skipWaiting`, claims, cache keys, cache entries or deleted files. Calls on other registration URLs retain the native path. The probe records the requested, forwarded and resolved/rejected markers; worker installation and verified cache availability are separate.

## Paired scenarios

Each arm opens a fresh guest context. Tests alternate which mode runs first within each pair and use the same loopback Node server/artifact for desktop and 375 px emulation. Browser and Worker traffic are local only. Keep browser, viewport, server cache headers and condition fixed across paired arms. The normal fresh run and the forced interruption run answer different questions; do not pool them.

1. **Normal startup:** record first actual Phaser draw, registration request/forward and verified cache time from navigation. Cache availability means worker `activated` and the exact package URL set observed in CacheStorage, not a script download or resolution of `register()`. The browser poll period is 25 ms, so this is an observation upper bound. Retest the real airport draw on a fresh tab in the same guest with the browser offline; require a controller and no new loopback origin request.
2. **Forced close/reopen before activation:** serve ordinary artwork but hold the local `/sw.js` response. Confirm the first draw and first held script attempt, then assert no active worker, controller or build cache before closing the tab. Reopen in the same guest context while the hold is still in effect and re-check those facts immediately after document opening. Only then release held script response(s), wait for verified worker/cache availability, and test actual controlled offline airport draw on a third tab. Check recovery time both from reopen navigation and from release. This is a deterministic interrupted-install recovery exercise, not an estimate of how often a user leaves early.

The paired output records whether baseline actually forwarded before draw and whether the other arm genuinely held it until draw, instead of relying on the mode label. Timeout releases and calls made after the first draw must be reported separately as lack of the intended deferral exposure; they cannot demonstrate its speed benefit. Report first draw and full cache-ready timing separately, include ranges/paired deltas and distinguish the intentionally blocked scenario. A local result cannot justify a production deferral unless an independent paired study supports a practical visual benefit without hiding a cache-readiness, reopen or offline regression.

## Verification in this batch

- **PASS: 7/7 deterministic Node tests.** They exercise immediate forwarding with native receiver and args, real-draw eligibility, fallback, registration after an existing draw, unrelated requests/rejection handling, browser function serialization, and the script hold/release gate. Targeted strict TypeScript, ESLint, Prettier and Node syntax checks passed. Package dry plan and five negative option/package preflights ran without opening a socket or starting Chromium.
- **Desktop Chromium and touch-emulated 375 px:** 3 paired arms per viewport and scenario, each verified all 152 entries under the exact cache revision and a controlled offline airport draw. No bundler, dependency install or production request was used.

## Actual local observations

Chromium Headless Shell 140.0.7339.186, Node 24.22.3, fixed bundle above. All 12 pairs showed actual exposure: native baseline registered before first draw and the candidate deferred until the draw, with no timeout fallback. All 12 interrupted arms were verified inactive before close and on reopen, then recovered to the complete cache and drew offline under the Worker controller. Every offline follow-up had zero new loopback requests. Times are paired differences (after-draw minus baseline); the middle number is the median.

| Viewport and condition | First draw range / median (ms) | Cache-ready range / median (ms) | Recovery after forced release range / median (ms) |
| --- | ---: | ---: | ---: |
| Desktop normal startup | −334.5 / **−118.2** / +59.7 | −111.0 / **+48.0** / +200.0 | — |
| 375 px normal startup | −91.7 / **−72.4** / +39.1 | +76.4 / **+164.7** / +228.9 | — |
| Desktop interrupted | −328.9 / **−243.3** / +113.2 | — | −278.8 / **−27.9** / +52.5 |
| 375 px interrupted | −143.6 / **+158.4** / +185.3 | — | −70.3 / **−69.3** / +108.0 |

Normal-startup baseline and after-draw arm medians respectively: desktop first draw 1,211.8 / 1,093.6 ms and cache 1,284.5 / 1,359.1 ms; 375 px first draw 1,185.0 / 1,093.3 ms and cache 1,224.8 / 1,341.7 ms. Interrupted recovery from reopen navigation had paired median −24.9 ms desktop and −144.7 ms on 375 px. Median paired differences need not equal differences between separate arm medians.

The first experimental run was stopped when the candidate's offline navigation failed with `ERR_INTERNET_DISCONNECTED`. The observer allowed transition to offline with an unchecked asynchronous readiness result; late manifest art/audio requests were still reaching the server. The fixed harness awaits each bounded cache poll and asserts exact activated-cache readiness before flipping offline. The original failure log is retained (SHA-256 prefix `98228fb9`); the separate corrected run completed all arms (prefix `73205881`). No app or package bytes changed.

**Decision: do not change runtime registration.** This small local sample suggests possible normal first-draw gains, but results overlap and every 375 px normal pair took longer to reach complete offline readiness. Forced-interruption timing includes an artificial network hold and has mixed results. These are not latency conclusions for production, constrained networks, Safari, or physical devices.

To reproduce in a dedicated local browser slot:

```bash
node --test tests/pwa-registration-schedule.test.ts
LT_PWA_SCHEDULE_BUILD=8669e2b34e85179f8437716991b69b332b732428 \
LT_PWA_SCHEDULE_PAIRS=3 LT_PWA_SCHEDULE_FALLBACK_MS=2000 \
CHROMIUM_BIN=/path/to/chromium \
node scripts/benchmark-pwa-registration-schedule.mjs > pwa-schedule-experiment.jsonl
```

Use `--plan-only` to verify the immutable artifact and scope without any browser/server. The default scenarios are `startup,interrupted`; a one-pair desktop-only smoke validation can use `LT_PWA_SCHEDULE_PAIRS=1 LT_PWA_SCHEDULE_DEVICES=desktop`. Keep browser output, still-open platform limitations and exact hash separate from the baseline B25 report. Do not tune production registration based on this preflight.
