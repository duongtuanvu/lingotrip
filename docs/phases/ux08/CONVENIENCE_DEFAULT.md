# UX08-B09 · Convenience store default layout

The layered convenience interior and its matching physical storefront door in Đông Thành are now the default. Old `?convenience=layered` links still load the layered store. Add `?convenience=legacy` to restore the previous perspective shop and entrance for comparison or recovery.

The same shopkeeper, learning targets, floor collision and portal identities introduced by the [spatial preview](CONVENIENCE_STORE.md) are unchanged. Local save validation keeps reachable interior coordinates and recovers an old or blocked position without changing the save schema. With the legacy flag, a position only playable on the layered layout falls back to the legacy spawn; the learner's profile name and active map remain intact.

## Evidence

Local verification passed: lint, the TypeScript/Vite build, 185 unit tests, Wrangler dry-run with local Worker health, and 8 Chromium cases (6 store cases plus 2 complete Beijing tours).

Desktop and 375 px Chromium verify that clicking or tapping the glass door enters the shop, reloading preserves the entry, the inside door returns to Đông Thành, and walking the aisle reaches the card terminal learning panel. A second save at a layered-only coordinate survives an offline reload after PWA caching, while old preview links and the explicit perspective fallback still work.

[Desktop store](evidence/desktop-convenience-preview.jpg) · [375 px store](evidence/375-convenience-preview.jpg) · [desktop checkout](evidence/desktop-convenience-checkout.jpg) · [375 px checkout](evidence/375-convenience-checkout.jpg)

Physical mobile hardware, Safari, and production deployment are not verified by this batch.

Local default-rollout verification: build/typecheck, lint, 185 unit and eight Chromium cases (desktop/375px) passed, including the full ten-area Beijing travel chain and real Worker/D1 health. The layout images above also document the same, unchanged geometry.
