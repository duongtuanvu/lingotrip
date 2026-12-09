# UX06-B03 · Restaurant entrance belongs to the room

The opt-in restaurant (`?interior=restaurant`) now has a low front cutaway boundary meeting the open doorway. Its two wall segments leave the same opening as the navigation geometry: only the threshold area extends through the front boundary. A different interior SVG draws the open frame on the same projected axis as the cutaway; the exterior door remains unchanged. The foreground is low enough to keep the tables, food displays, player and NPC readable.

The existing `dine` and `leave-food` IDs and paired exits remain. The indoor landing at 5.25,8.75 and Hutong return at 9,7.9 remain. Only the preview door's location moves to the real front threshold. Existing save formats, legacy maps, content IDs and NPC/dialogue/quest data are unchanged.

Verify: direct mouse/touch on the exterior wood door and interior doorjamb, arrival, reload, menu, exit and reload; route can reach the threshold but can't cross either adjacent wall segment. Also re-run wrong-meal service and both market player sprites. Neither the preview flag nor the global art styles change.

Local PASS: production build/typecheck, lint, 173 Node tests. Browser tests ran with the local Worker/D1 serving language endpoints. The final revision passed four direct doorway and wrong-meal cases on desktop Chromium and 375px emulation; the preceding same-geometry run also passed four market-character cases. [Desktop screenshot](evidence/desktop-cutaway.jpg) · [375px screenshot](evidence/375-cutaway.jpg). Physical hardware and WebKit still unverified. No deployment.
