# UX08-B04 · Default Đông Trực Môn platform

The grounded station pilot becomes the default for Đông Trực Môn. Use `?station=legacy` for the previous view; existing `?station=layered` links still work. The Airport and Đông Thành portal IDs, learning items and train-area movement boundaries are unchanged.

The layered floor's render-relative coordinates survive local reopening and do not replace guest profile, quest IDs or inventory. A platform coordinate invalid in the old view safely lands at the old spawn when explicitly choosing that fallback. No database, API, or production configuration changes.

Local build/typecheck, lint, 179 unit and six Chromium desktop/375px cases passed, including both real exit bodies, the ticket machine, restoring a layered-only position offline and the full ten-area Beijing route. See [actual PC/mobile evidence](DONGZHIMEN_PLATFORM.md) for the unchanged geometry.
