# Hotfix · iOS Safari and redirected offline HTML

## Observed on production (read only)

On 2026-12-09, `/` returned HTTP 200 with `Content-Type: text/html`, while
`/index.html` returned HTTP 307 with `Location: /`. The deployed `/sw.js`
uses the v1 CacheStorage installation via `addAll(FILES)`, including
`/index.html`, then uses that entry for navigation. Following the HTTP
redirect sets the cached response's redirect flag. Serving that response
to navigation explains the reported Safari error: “Response served by
service worker has redirections”. No production update was performed.

## Fix and compatibility

- Fetch `/` as the canonical HTML source rather than the redirected
  `/index.html`. Use `redirect: "error"` for shell and asset precache.
  Check direct status 200 and `text/html`, reject opaque/redirected results
  and invalid URLs, and fail safely around accessors. If the browser does
  not expose `Response.redirected`, the request-level redirect policy and
  other checks still apply. Do not wrap or rewrite a redirected response
  into one that appears clean.
- Store safe HTML at the existing `/index.html` cache key. Controlled
  navigation does not send an unsafe cached shell; when available the
  fallback also uses the canonical direct HTML fetch. API traffic is still
  outside service-worker caching.
- Cache names now use `lingotrip-v2-<build>` (the digest includes the
  generator). An incomplete or redirected deployment fails installation
  without deleting the active worker's cache. After a complete install, a
  v1 migration uses normal browser update discovery and a one-time
  `skipWaiting`/`clients.claim`; it works even with an old controlled tab
  held open. Future v2-to-v2 updates continue waiting normally.
- Activation removes only obsolete app cache names in the known formats.
  No clearing of all site data, IndexedDB, localStorage, progress, accounts,
  or unrelated caches. No forced reload or unregister. A broken client
  must have an online opportunity for the browser to fetch the new worker
  before the migration can happen; it cannot update while offline.
- No gameplay, renderer, RPG, D1, production or route configuration changes.

## Verification

[Browser test instructions](IOS_SAFARI_SERVICE_WORKER_TEST.md) cover a
fresh install, online rejected deployment followed by a clean update
under the same script URL, a fresh warm-offline reload, and existing
progress. The loopback fixture simulates deployment and actual HTTP
redirects; it does not assert that production has already updated.

### Results and release gate

| Evidence                                                                                   | Result                                                                                                                   |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Source-checked build, scoped lint, and offline package integrity                           | PASS                                                                                                                     |
| Worker lifecycle, redirect flag safeguards and cache rollback (Node)                       | 6/6 PASS                                                                                                                 |
| Chromium 375px: direct install, broken update, clean migration and offline data continuity | 2/2 PASS                                                                                                                 |
| Existing Chromium desktop/375px normal v2 waiting update                                   | 2/2 PASS                                                                                                                 |
| Playwright WebKit discovery                                                                | 2 scenarios found                                                                                                        |
| Playwright WebKit actual execution                                                         | BLOCKED at launch on this host; GTK4/Graphene/WOFF2/WPE libraries missing and the available browser bundle is incomplete |
| Production hotfix and iPhone Safari                                                        | UNVERIFIED; code not deployed                                                                                            |

On a permitted rollout, verify that the production `/sw.js` uses the new
cache family, then open the same existing iPhone Safari profile online
and let the browser fetch the update without clearing storage. Verify the
existing journal/progress, reload normally, then repeat with both network
paths disabled once the cache is ready. Do not mark the real-device check
passed based on the loopback Chromium migration or CI discovery alone.
