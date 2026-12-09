# UX09-B21 — Warm offline airport routes

## Coverage

- A default Beijing airport guest first opens the game online, waits for
  the real generated service worker to activate, reloads to be controlled,
  then disconnects the browser context. HTTP cache is disabled in Chromium
  so offline traffic uses CacheStorage rather than prior disk or memory
  responses.
- At both offline reloads (PEK and destination), the navigation and actual
  game-scene JavaScript must have been served successfully from the service
  worker. The layered Phaser scene must become interactive. No game
  responses, service workers or storage records are mocked.
- The player walks by tapping the floor and taps the visible baggage-reclaim
  sign, not a generic menu entry. The authored point opens and records its
  ID in the Beijing guest's durable IndexedDB profile. The two routes then
  exercise the real Airport Express and taxi doorway geometry independently.
- The offline destination survives a reload with the same name, amount in
  the in-game wallet, baggage interaction and exact destination coordinates.
- Fresh isolated contexts that have never installed the app are checked
  separately. First-use offline is outside the warm-cache gameplay promise.

This is offline movement, interaction and progress verification, not proof
that live released language content is available offline. Revocable release
API responses remain network-only. No production account or personal data is
used. Physical phone/browser-chrome behavior and WebKit are not covered.

## Reproduce

```sh
npm run build
npm run test:e2e -- --workers 1 ux09-airport-offline
```

## Measured local result

Verified on #172 app baseline (`4a48115c9f7babd7a127405020c7dcf67a2cc62c`)
with the frozen UX09-B19 airport atlas scene changes applied. Production
build/typecheck and scoped lint/format: **PASS**. Chromium 158, one serial
worker: **6/6 PASS** (57.5 s).

| Scenario | Desktop 1280×720 | Touch emulation 375×812 |
| --- | --- | --- |
| Warm PEK: physical baggage sign → Airport Express → Dongzhimen → offline reload | PASS | PASS |
| Warm PEK: physical baggage sign → taxi → Dongcheng → offline reload | PASS | PASS |
| Cold first navigation while already offline, with no installed cache | Correctly blocked | Correctly blocked |

Actual Playwright artifacts are named `offline-baggage.png` and
`offline-destination.png`. The baggage point indicated that network is needed
to check its released lesson. No online Worker or production API request is
needed for this browser regression; the service worker under test was the
production-generated app worker, served through local Vite preview.

[375 px offline baggage interaction](evidence/airport-offline-baggage-375.png).
