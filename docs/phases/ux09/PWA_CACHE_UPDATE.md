# UX09-B08 · PWA cache update and continuity

Base: main `3e7df1a2840e86cfc6afef0b79af5819f7295f0f` (#160). Only loopback, fresh test profiles, and local package artifacts are used.

Build the real web app once with `npm run build`. The test isolates two temporary deployments of that production bundle. It adds a distinct immutable JS marker and a changed file at the same static URL to each deployment, then runs the actual `scripts/build-offline.mjs` independently for both. This models versioned app assets without inventing a test service worker or modifying app source at build time. It is a cache lifecycle test, not a claim of application-level save migration between two arbitrary source versions.

Run `CHROMIUM_BIN=/path/to/chromium npm run test:e2e -- tests/e2e/ux09-pwa-cache-update.spec.ts --workers=1` (omit the override for installed Playwright Chromium). The test itself holds one localhost origin and switches the served directory without restarting its server. No external API, Cloudflare project, fake lesson payload, browser state copied from a user, or paid infrastructure is involved. The real public Worker release handler is used for language GETs without guest sync/D1.

Checks: install/cache build A; show real current English online; publish build B; keep A clients coherent online and offline until they close; activate B and remove only A's obsolete cache; re-open the existing local guest and verify exact position and interaction; load B's static version offline; reject uncached API data rather than showing stale lessons. A separate same-origin cache namespace is retained, even when it has the same static path in its own cache.

## Finding and fix

Desktop red test on the unmodified generated Worker: both versions were installed, B was waiting and a second A client kept A active. The held client still saw A. After disabling network and reloading the test client, the navigation was successfully returned by the service worker, but the document referenced B's immutable marker (`test-version-8729a62064ca.js`) rather than A's (`test-version-9634d9f13192.js`). Loading that marker failed with `ERR_INTERNET_DISCONNECTED`: A's worker had a different asset list. A rendered canvas alone was therefore not enough to certify the update.

Each generated worker now looks only in its own named cache. Root and `/index.html` app navigation, including game query flags, uses that controlled build's index while it is alive. Missing index can still fetch online. Non-app navigation remains network-first and preserves actual online responses, with the same offline shell fallback as before. API bypass, download manifest, installation and natural activation are unchanged. There is no forced activation, new background polling, or app UI update check.

## Results

**2 PASS** on the repaired generated workers: Chromium 158 desktop and emulated 375px, one browser worker serially. While B waited, online and offline old app view and stable asset stayed `{shell:"one", asset:"one"}`; old, waiting and unrelated caches remained. After both old tabs closed, the new online and offline view/asset stayed `{shell:"two", asset:"two"}`; the outdated cache was gone while the unrelated cache survived. Successful offline reloads and stable asset responses were from the service worker. London guest name, exact coordinates and recorded Sam interaction survived. Real public language response was `no-store` and bypassed the worker online; the cached app did not serve the release data offline.

Scoped lint, build/typecheck before the generator fix, and regeneration after it passed, along with five release/profile unit cases. A lightweight dispatch check of the repaired generated source separately verified non-app network 404 status/body, API bypass and deletion of only the obsolete app cache; it was not a separate browser UI test. This does not verify Safari/WebKit, a physical PWA installation, deploy/CDN lifecycle, or real-device updates.

The regression covers updates after a client is already controlled by the repaired worker. A previously installed, unpatched service worker can still apply its old logic until it is replaced by the browser's normal lifecycle. This change does not force a reload or deployment.
