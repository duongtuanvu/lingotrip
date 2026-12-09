# POLISH10-B01 · Market evidence and interaction regression

## What the current preview verifies

- The market has a physical layered floor with connected aisles, separated stalls and service area, an actual Hutong entrance, and a minimap built from that geometry.
- Walking, camera follow, saved arrival, direct NPC interaction and the compact vendor panel are visible in continuous recordings. The reference recording used main `f0032f19d2423479b061ee3fa9ac41efef2dc78b` in a local browser, not production.
- The current procedural catalog still contains 135 unique orders (six shelf groups with three labels each). The unit path assertions cover every candidate, and the browser tests play representative orders and event chains; no claim that every variant was played end to end.
- The direct packing-desk interaction exposed a real defect: the attendant's work position projected over its clickable area and could open Lâm An instead of the desk. The work and rest route now stays on the far side of the bench, with a tested projected separation from its central hit area throughout the loop. The old NPC identity and event behavior are unchanged.
- The old-scale recovery test now waits for the recovered arrival coordinates before checking the dialog. The original distance assertion and modal requirement remain; an initial run showed the dialog arriving after its generic timeout.

## Continuous footage

[Desktop frames](evidence/desktop-tour-frames.jpg) and [375px frames](evidence/375-tour-frames.jpg) are extracted from real, continuous local Chromium recordings, 22.48 and 24.76 seconds respectively. Each checks six requested movements via persisted world position and opens both Tiểu Hà and Tôn Mỹ in gameplay. The mobile clip uses emulated touch. The owner was provided the two full clips separately. Reproduce them by serving the build and running `node scripts/record-market-tour.mjs` with the local Playwright browser cache.

## Remaining before visual acceptance or any default switch

- Physical phone gameplay, sustained frame timing and GPU/texture memory are not verified. The prior short headless comparison did not establish a performance gain.
- The newer diagonal sheets and vertical-facing fix preserve animation orientation; natural sole contact, especially in those directions, has not been calibrated. The horizontal pilot uses approximate sole markers, not anatomical contact tracks.
- Published language fetch still has an offline limitation: `useReleasedLanguage` returns an unavailable state when disconnected. Offline world rendering and available local interactions do not demonstrate offline readiness for the published vocabulary dock. The existing publication test deliberately rejects stale content after revocation and when offline; it must not be weakened. An offline release policy that preserves those guarantees would need separate design.
- Do not advance the legacy-map migration or resume the RPG roadmap until the remaining quality evidence is addressed. All changes remain opt-in.

## Accepted regressions on the desk-fix candidate

- Fixed direct packing-table hits pass on desktop and emulated 375px; the former outcome opened Lâm An instead of the table. The same targeted run completes the actual lost-bag quest on both viewports, reloads after pickup, and verifies exactly one postcard and no leftover bag. [375px handoff](evidence/375-market-handoff.jpg) · [Desktop handoff](evidence/desktop-market-handoff.jpg).
- Build, content validation, lint, format and 166 Node tests pass on the acceptance candidate. A real local Worker and D1 integration smoke passed before the preview-only desk geometry change.

## Repeated-transition memory sample

Chromium on the local cloud computer, desktop 1280 × 900 and 375 × 812 emulated touch. After one warm-up round trip, six market–Hutong–market round trips, with a forced GC before each sample. Each sample retained one stage canvas and 1,010 DOM nodes. Desktop JS heap was 8.48 → 8.59 MiB; emulated mobile was 8.52 → 8.61 MiB. [Raw Chrome DevTools samples](evidence/scene-retention.jsonl). The short test exercises retention, not GPU memory or real-device endurance. Reproduce with `node scripts/check-market-scene-retention.mjs`.

## Regression sweep and reruns

The initial 250-case desktop and 375px sweep on main before the desk fix ended at 244 passed, 5 failed and 1 intentional mobile hardware-keyboard skip. The two packing failures were reproducible wrong-target hits; both passed after the route fix. The safe-anchor case passed four repeats after waiting for the same arrival tolerance. The perimeter and missing-stall fallback checks passed in the smaller rerun on the desk-fix build; the initial full run had not yet reached their expected UI state before its timeouts. The fixed-build lost-bag and packing subset is independently 4/4. Do not represent these scoped reruns as one full green sweep of the revised build. All three D1 migrations also applied successfully to a fresh local database; no remote SQL ran.
