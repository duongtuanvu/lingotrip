# POLISH03-B02 · Produce that can actually be selected

Two separate original alpha WebP cutouts replace the flat fruit and vegetable props only on the expanded preview. The fruit display's bananas, purple grapes and citrus match its existing lesson; the vegetable crate distinguishes tomatoes, potatoes and carrots. The same entity IDs continue to drive vocabulary, dialogue and generated orders.

The new registry test revealed these two 22 × 17 preview colliders still relied on circular fallback. Give them independent measured rectangles while preserving their approaches. The floor-path tests cover all 135 authored order variants and were rerun after adjusting the footprints.

Actual game stills: [375px fruit](evidence/375-fruit-crate.jpg) and [375px vegetables](evidence/375-vegetable-crate.jpg). These are Chromium emulator captures, not physical iPhone. 3D-looking art is a static bitmap, not a new rendering engine. Other props, art boundaries and locomotion remain incomplete.

PASS: build, lint, format, 150 Node tests and 14 targeted Chromium desktop and 375px cases.
