# POLISH03-B05 · Canopy, storage and tasting table

The expanded preview has original alpha WebPs for the main canopy, two shared low storage pallets and the tasting desk. Static collision continues to use world footprints; transparent gaps under the canopy do not grab taps. If an asset is unavailable, the expanded layout still uses its own earlier prop mapping, including the low storage fallback. The default and earlier opt-in map are unchanged.

Evidence: [desktop service aisle](evidence/desktop-fixtures.jpg), [375px tasting area](evidence/375-fixtures.jpg). These are Chromium gameplay captures, not source artwork or physical mobile. Transparent sprite sheets were checked before extracting each piece. Broad dynamics, locomotion and the green margins are not solved by this batch.

PASS: build, lint, format check, 150 Node tests, and 32 Chromium cases on desktop and 375px; three full event chains plus seeded orders and reweighing ran on the expanded layout.
