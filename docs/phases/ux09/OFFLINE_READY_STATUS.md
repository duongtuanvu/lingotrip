# UX09-B27 — Honest service-worker status

The footer must not say the game is ready for offline use merely because
the page loaded. The first online page may be uncontrolled even after
installation; registration may be blocked or unavailable.

The normal footer is just “LingoTrip” in those situations. It adds
“Hỗ trợ ngoại tuyến đang bật” only for a production page controlled by
this app's activated service worker. This wording describes the active
offline support mechanism, not a guarantee that any lesson, optional audio,
or progress is stored. Browser settings, cache eviction and local-storage
failure are separate concerns. The local-progress notice is unchanged.
The footer is a single polite status region; it does not announce reload
instructions, connectivity changes or background install progress.

The observer does not register another worker, install anything, make a
request, read or write cached data, change worker activation, or admit
network-only release API responses into the cache.

## Verify locally

```sh
npm run build
npm run test:e2e -- --workers 1 ux09-offline-ready-status
```

Test desktop and touch 375px: active-but-uncontrolled first page, controlled
reload, a genuinely offline service-worker response, blocked registration,
and a browser context with the service-worker interface removed. The last
two are isolated contexts, not simulations of successful cache behavior.

## Baseline evidence

Using the #177 storage-recovery working baseline, the old UI failed all
six expected cases. In each profile the browser had already rendered and
enabled the layered airport before the footer assertion. The exact old text
remained visible when the registered worker was activated but not controlling
that page, when registration was blocked, and when no service-worker API was
available. Chrome traces and failure screenshots captured those states.

## Candidate result

Production build/typecheck and scoped Prettier/ESLint: **PASS**. Chromium
158, 1280×720 desktop and 375×812 touch emulation, one serial worker:
**10/10 PASS** in 49.6 seconds.

- **6/6** footer cases: activated-but-uncontrolled, service-worker-controlled
  online and genuinely offline reloads, registration blocked and an unavailable
  API. The local-save notice remained separate from the new policy indicator.
- **2/2** existing market↔Hutong warm offline route checks, including
  restored position and service-worker-served artwork.
- **2/2** existing queued IndexedDB open cases, restoring the local profile
  backup without losing the selected name, position, or wallet.

No browser-runtime changes beyond the observation and footer. Tested the
local Vite production build; physical iPhone/Android, WebKit, deployed
production and assistive technology hardware were not verified in this batch.
