# UX09-B03 · Offline gameplay on standard worlds

Base: main `50b1f2f2d8b366e1bc895348e5fbf68e71510e46` (#155). Scope: one representative Beijing outdoor pair, one city interior, and one of the independent London journeys. No production or real-device claims.

## Cache contract

The bundled service worker preloads the built shell and static assets except environmental ambience. It does not cache `/api/` requests. The test opens the app locally while online, waits for install/activation and a real controller, then disables the Chromium browser context's network. Successful offline reloads must respond from that service worker; no route interception or fake API is used. The market raster test also disables Chromium HTTP cache so it specifically measures the service worker's CacheStorage path. Static gameplay can continue offline after install, but this is not a promise that all live language releases, ambient sound, authentication or cloud services are available offline.

On reload, the market's expanded movement coordinate is tested separately from the shared Beijing profile because it is a distinct local save key. Other scene coordinates are read from the IndexedDB profile, and London is checked against a separately seeded Beijing profile that must remain unchanged.

## Reproduce

Run `npm run build`, then `CHROMIUM_BIN=/path/to/chromium npm run test:e2e -- tests/e2e/ux09-offline-default-worlds.spec.ts --workers=1`. Omit the environment variable to use the Playwright-managed Chromium. Verify touch with the 375px project and mouse with the desktop project. Actual phones, Safari/WebKit and production remain unverified.

## Observed results

**6 PASS** on Chromium 158 headless: desktop mouse and emulated 375px touch for all three scenarios. Build/typecheck and scoped ESLint passed. No application or service worker change was needed.

| Scenario | Browser evidence |
| --- | --- |
| Market ↔ Hutong | Clicked/tapped the physical market gate offline, restored exact Hutong landing, returned through the Nearby portal and walked on the default market floor. An offline reload restored the separate expanded market marker exactly; the original market-roof image loaded through the service worker with the Chromium HTTP cache disabled. |
| Hutong ↔ restaurant | Used both door bodies, walked inside, restored the exact durable position and returned to the same outdoor threshold after another offline reload. |
| London café ↔ Tube | Used the physical café exit, restored the Tube and returned café landings with service-worker responses, opened Sam's named dialogue and persisted that interaction in London's IndexedDB record. Beijing's seed profile remained byte-for-byte unchanged and no IndexedDB row was created for it. |

Test development exposed two assumptions, not renderer defects: the experience selector is a plain string rather than JSON, and Sam's published English line requires live revalidation. Offline browser traces still show the locally identifiable NPC but not the API-delivered line. Keep the no-store/revocation contract; do not cache released data just to make an offline lesson appear. The generic “Điểm này hiện chỉ để khám phá” wording does not distinguish offline-unavailable lessons; a precise offline message would be a separate UX change.
