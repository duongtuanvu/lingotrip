# UX08-B19 · Tutorial courtyard

In an existing tutorial save, open `/?tutorial=layered` and enter the courtyard. The perspective map is still the default and the normal Beijing journey still begins at the airport.

The tutorial plaza uses one projected surface model for the walkway, station façade, glass entrance and learning furniture. Each object is independent and anchored to the paving, including the greeting bench, illustration rack, paint cards, clock and clothes rail. The pond remains outside walkable geometry. The original Chị Lan NPC, stable entity IDs, Vietnamese lesson text, exercise engine and tutorial-station routes are unchanged. Returning from the station places the player on the pavement outside the physical entrance.

Local browser saves restore valid positions on the layered plan; on the old map, a layered-only coordinate recovers to the original safe spawn rather than discarding progress. No server or save schema changes.

## Evidence
\nLocal build/typecheck, lint and 196 unit tests passed. A focused confirmation also passed the two courtyard tests and the existing deterministic language-grading regression. Chromium exercised Chị Lan, the full “Bạn tên là gì?” example sentence, two-axis movement, save/reload and the actual station entrance plus original return route on desktop and 375 px touch emulation.

- [Desktop plaza](evidence/desktop-courtyard-plaza.jpg) · [375 px plaza](evidence/375-courtyard-plaza.jpg)
- [Desktop entrance](evidence/desktop-courtyard-station.jpg) · [375 px entrance](evidence/375-courtyard-station.jpg)
- Physical mobile hardware, Safari and production deployment remain unverified.

Latest integration `f49b284`: 200 unit tests, build/typecheck, lint, Worker dry-run and Chromium 4/4 (desktop and 375px) passed.
