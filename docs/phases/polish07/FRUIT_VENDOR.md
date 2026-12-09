# POLISH07-B01 · A vendor beside the fruit display

Tôn Mỹ has a distinct modern vendor outfit in the expanded market: sage apron, striped shirt and navy visor. She stands next to the existing fruit display, with a reachable approach on the aisle side. Her `sun` identity, speech content, branching conversation and quest references are unchanged. Her own ordinary NPC collision remains intact; the decorative stall is not made interactable. If the texture does not load, the older character stays clickable.

Original development-generated alpha WebP, 111 × 344, 15,000 bytes; no runtime AI and no third-party stock. This is a single idle portrait, not a new working NPC animation. Other maps and the default renderer are unchanged.

Actual gameplay screenshots: [375px](evidence/375-market-vendor.jpg) · [desktop](evidence/desktop-market-vendor.jpg). Chromium uses emulated mobile touch, not physical hardware.

The portrait in the dialogue uses the same visual identity, with a built-in fallback on HTTP 404. The mobile speech bubble can still cover part of a neighboring sprite at some camera positions; HUD polish remains open.

Local PASS: production build, lint, format, 161 Node tests, 22 browser geometry/quest regressions before the portrait-only change, and 6 final Chromium vendor, fallback and legacy UI cases. The planned expanded-market event/order regression is reported on the PR.
