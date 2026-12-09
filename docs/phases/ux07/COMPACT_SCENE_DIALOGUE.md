# UX07-B03 · Small in-world dialogue for ordinary interactions

The modern layered hotel lobby, guest room, station and train vestibule
use a compact bottom panel for straightforward signs, object descriptions,
and similar short interactions. Its native dialog still keeps focus
and closes by Escape or the same touch button. The player and world can
be seen above it; the close button remains reachable on 320 and 375px.

Branching conversation, longer lesson material, exercises, assessments,
and the hotel floor picker keep their existing layout. The market docks,
legacy mode, data, speech and learning policies remain unchanged.
The train-transfer fixture uses its local authored description; Worker
vocabulary/audio were not separately exercised in these browser cases.

Local verification: **11 targeted Node** (dialogue, minimap, elevator),
build/typecheck/scoped lint, and **6 Chromium cases PASS** with real
pointer/touch, Escape and focus, world visibility, 320/375px and desktop,
and the legacy HUD fallback. No Safari, physical phone or whole-main
browser regression claim.

Actual captures: [desktop](evidence/desktop-compact-train-dialogue.jpg)
and [375px](evidence/375-compact-train-dialogue.jpg).
