# UX08-B01 · Restaurant ground-aligned interior

The opt-in restaurant preview (`?interior=restaurant`) shares the hotel-approved floor projection: furniture footprints, contact shading, and the rendered edges use the same world axes. Seating occupies two groups with a middle aisle; service fixtures meet the rear or west wall. Menus and small signs sit on counters. Dining furniture, food trays, and cash counter are styled separately from the hotel rather than reusing its layout.

The original scene IDs, paired doors, references, and dialogue are kept. The two added chairs are decorative collision entities. The local indoor position recovery path now also handles the restaurant. This is still a preview; the legacy restaurant remains the default until the rollout checks. Other map layouts are unchanged.

Verification: 177 unit tests, build/typecheck, lint and eight Playwright Chromium cases passed locally (PC and 375px emulation). The tests exercised walking the restaurant circuit, door in/out, menu, wrong-meal pickup and correction, one reward, plus hotel reload/rollback. Real rendered evidence: [desktop](evidence/desktop-restaurant-grounded.jpg) and [375px near the pickup counter](evidence/375-restaurant-grounded.jpg). Physical devices and WebKit are not verified.
