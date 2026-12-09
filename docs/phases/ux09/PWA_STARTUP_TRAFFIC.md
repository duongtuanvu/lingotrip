# UX09-B25 · PWA startup traffic at the local origin

**PASS: 6/6 local Chromium pairs, 12/12 measured visits.** All fresh guests activated the packaged Service Worker and all reopened guests were controlled at the first game draw. This is not a production or physical-device result.

## Scope and provenance

Source and built-app checkpoint: `5b447cf7afc21c1b0f29d505c45070b0391c37b3` (#175). The measured artifact contains 157 files. Its generated Service Worker cache is `lingotrip-cf62a117d9dc28` with **152 precache entries / 5,163,640 uncompressed file bytes**. This is an inventory, not a measured network byte count. Ambient audio and the Service Worker script are outside that precache list. B18 and B19 intentionally disabled the Service Worker; B25 complements those page-load measurements and should not be compared as if it were the same experiment.

Benchmark: `scripts/benchmark-pwa-startup-traffic.mjs`. It serves only the existing built artifact on a loopback, ephemeral Node HTTP port; no rebuild or production calls. HTTP asset caching is left enabled with an ETag and one-hour freshness, while the app document and Service Worker script revalidate. Responses are uncompressed; bytes count response bodies whose Node stream finished, not headers, framing or production traffic.

## Measurement and attribution

1. For a fresh guest profile, navigate to the actual default airport gameplay. Mark the first attached, layered Phaser canvas drawing operation (not a clear or a detached asset canvas).
2. Keep the fresh visit open until the real Service Worker reaches activated, not merely until its script downloads. Verify the actual CacheStorage key set equals the packaged manifest.
3. Close the first page and reopen in the same guest context. Verify the second page is Service-Worker-controlled at its real first game draw. This preserves both HTTP and Service Worker CacheStorage across that pair, with fresh profiles between pairs.
4. Use a Node response-ID ledger for requests that reach the HTTP server. For that visit distinguish requests **started by first draw**, responses **finished by first draw**, and all observed traffic until fresh activation or the bounded post-draw repeat window.
5. Separately report page Resource Timing (completed by draw, document separate) and Playwright's observed page/Service Worker-originated requests. Match response IDs from Playwright to the Node ledger only for same-phase direct responses and exact request paths. Use distinct categories for page, Service Worker-owned, Service Worker script, shared ID and unattributed. Cache and browser internals can expose repeated IDs or omit requests; shared/unattributed remain explicitly unknown. An observed worker fetch is not automatically another HTTP server hit. A page response reported through a Service Worker is not by itself proof of a CacheStorage hit.
6. Keep a raw request ledger (path, timestamps, status, finished body bytes, attribution). No third-party destination is allowed. Instrumentation introduces local overhead, and same-millisecond request ordering at the first drawing cutoff is ambiguous.

Local reproduction after preparing the #175 build:

```bash
LT_PWA_TRAFFIC_BUILD=5b447cf7afc21c1b0f29d505c45070b0391c37b3 \
LT_PWA_TRAFFIC_PAIRS=3 CHROMIUM_BIN=/path/to/tested/headless_shell \
node scripts/benchmark-pwa-startup-traffic.mjs > pwa-startup-traffic.jsonl
```

Use `--plan-only` to validate the packaged precache and options without starting a server or browser. Browser evidence must show actual activation, actual controlled repeat, and both game draws. Exact body bytes and request IDs can explain the local network load; they cannot predict speed or usage on a physical phone or CDN.

## Evidence

Actual environment: Chromium Headless Shell **140.0.7339.186**, Node **24.22.3**, desktop **1280×900** and touch-emulated **375×812**, DPR 1, three independent pairs per profile. Artifact digest (sorted path + file ETag labels): `3069988bf68bdd971c8f297044e64e443ac4433010d3f44de82d85d99fcf41f9`. The runner reached the real layered airport draw twice in each pair, matched all 152 CacheStorage paths per activation, and observed no page errors or nonlocal HTTP(S) attempts. Node syntax, ESLint, Prettier and five negative option/package preflights also passed.

The result was identical in all three pairs per profile:

| Measured event | Fresh desktop and 375 | Controlled repeat desktop and 375 |
| --- | ---: | ---: |
| Local HTTP requests started by first game draw | 154 | 0 |
| Local HTTP responses finished by first game draw | 154 | 0 |
| Finished uncompressed response body bytes by first draw | 5,169,793 B | 0 B |
| Total local HTTP requests / body bytes in observed phase | 154 / 5,169,793 B | 0 / 0 B |
| Completed page Resource Timing entries by first draw (excluding document) | 42 | 42 |
| Those page entries with positive Service Worker timing | 0 | 42 |
| Document navigation had Service Worker timing | No | Yes |

Every fresh ledger contained one GET/200 for each of the 152 precache URLs, one for `/` and one for `/sw.js`. Response-ID matching linked **42 responses / 2,328,232 B** to page observations; the worker script was **1 response / 5,438 B**. The other **111 responses / 2,836,123 B** are explicitly unassigned in the raw actor ledger: this Chromium run exposed **zero Service Worker-tagged fetch attempts** through the Playwright listener, which does not mean the installer made no fetches. In all six fresh visits, those 111 paths were exactly the manifest URLs absent from the observed page/non-worker-tagged paths, and all were verified in CacheStorage. That is strong evidence of install/precache traffic, not direct worker actor attribution. The script avoids charging cached response IDs to later visits a second time.

On controlled repeats, Playwright observed **43 Service-Worker-handled page responses** (document + 42 resources), page document/resources had zero transfer sizes by draw, and the Node ledger observed no request through the bounded post-draw observation window. That establishes the local origin was not contacted for those measured repeats; the 43 are not origin requests.

The shared startup/install window thus contains substantially more fresh origin traffic than page Resource Timing alone reveals. A future controlled experiment could stage non-startup precache work and measure under realistic bandwidth while explicitly retaining the verified offline shell/default-map behavior, including interrupted install and worker updates. This batch does not change precache timing, remove assets, claim startup latency causation, or establish real-device benefit. The exact raw ledger and summary are retained with SHA-256 prefixes `b4c846f1` and `19fa95ca`.
