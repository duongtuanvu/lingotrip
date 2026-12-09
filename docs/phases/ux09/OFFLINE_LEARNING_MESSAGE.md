# UX09-B05 · Clear message when learning material cannot be checked offline

Base: main `c1dbce72ae3e556108086f74cb1f69688907ceaa` (#157). This is a message-only change informed by the offline default-world checks: Sam could still be approached and recorded in the local journal offline, but the dialogue implied there was no lesson, even though the real Worker publishes content there.

When the release lookup is unavailable **and the browser is offline**, the empty point-dialogue slot tells the learner to reconnect to check the learning material. It does not assert that material exists. Local words, dialogue, notes, authored dynamic messages and active quest hints retain precedence. The fruit stall keeps its existing specific offline wording. An actually empty online point keeps “Điểm này hiện chỉ để khám phá.” No content, API, service-worker or caching rules are changed. Released lessons are never served stale offline.

Reproduce: `npm run build`, then `CHROMIUM_BIN=/path/to/chromium npm run test:e2e:worker -- tests/worker-e2e/ux09-offline-learning-message.spec.ts tests/worker-e2e/market-preview-offline.spec.ts --workers=1`. Use the repository's Worker test configuration; omit the override for Playwright-managed Chromium. The test checks the real local worker response, an offline/online transition without leaving the dialog, and an actually empty response for a different point. No production or real-phone verification.

## Observed results

- **6 PASS** with Chromium 158, desktop and emulated 375px, and the real local Miniflare Worker: Sam's released English dialogue appeared online, was removed immediately upon going offline, and returned after a fresh no-store response on reconnection without closing the dialog. Both an already open dialog and one reopened offline showed exactly one guidance message.
- The actual online Worker release for the tutorial sign returned no records; its existing exploration hint was preserved. The existing market offline regression still displayed Tiểu Hà's authored instructions and the fruit stall's specific offline note while hiding the unverified vocabulary card.
- Build/typecheck, scoped ESLint and local Wrangler dry-run passed. Production, Safari/WebKit and physical devices were not tested.
