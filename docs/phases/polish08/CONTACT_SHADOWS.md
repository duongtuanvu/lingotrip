# POLISH08-B02 · Shared warm ground-contact light

The expanded market uses one shared warm radial shadow texture in place of the older green-tinted one. The falloff leans gently down and right; both player and NPC shadows remain close to their world-space foot points. The player shadow follows the accepted movement, not the horizontal sprite pose correction. Static props with ground footprints use projected footprint width, capped by visible width; objects without one use the display width as a fallback. No extra shadow is drawn per entity. No new assets are fetched for the shadow.

An opt-in `lightTrace=1` query enables ground-position diagnostics when the market preview is active. The older layered and default renderers retain their existing shadow setup. No gameplay position, collision rule, palette outside this market, or save data is changed.

Actual gameplay: [375px](evidence/375-market-contact.jpg), [desktop](evidence/desktop-market-contact.jpg). Evidence uses Chromium emulation for mobile; sustained performance and real mobile hardware are not measured in this batch.

Local PASS: build, lint, format, 166 Node and 14 Chromium cases. The test verifies identical ground offsets before and after actual movement, legacy scoping, and regressions for Hutong travel, vendor dialogue and packing gestures.
