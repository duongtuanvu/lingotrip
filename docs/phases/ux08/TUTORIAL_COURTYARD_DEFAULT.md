# UX08-B23 · Default tutorial courtyard

Returning tutorial learners now see the layered Sân ga mùa hạ by default. Existing `?tutorial=layered` links remain usable. Add `?tutorial=legacy` to restore the old perspective courtyard. New Beijing guests still begin at the airport.

The [existing courtyard geometry](TUTORIAL_COURTYARD.md), lesson IDs, Vietnamese content, grading logic and physical glass entrance are unchanged. The tutorial station is still independently opt-in with `?tutorialStation=layered`; either station layout returns the learner to the pavement just outside the courtyard door. Legacy courtyard coordinates still resolve to valid ground without changing profile identity or encounter history. A layered-only point uses the legacy spawn when the old renderer is explicitly requested.

Once the shell and art have been cached, an offline reload restores the layered canvas at the saved location. The shared legacy-coordinate tests opt in to the old renderer so their physical click fixtures remain meaningful.

## Evidence

Local build/typecheck, lint and 202 unit cases passed, including the existing grading regression. Playwright Chromium exercised 26 distinct cases on desktop and 375 px. An old fixed-screen tap failed against the new floor; the corrected projection-aware keyboard/touch rerun passed 2/2.

- [Desktop plaza](evidence/desktop-courtyard-default-plaza.jpg) · [375 px plaza](evidence/375-courtyard-default-plaza.jpg)
- [Desktop offline restore](evidence/desktop-courtyard-default-offline.jpg) · [375 px offline restore](evidence/375-courtyard-default-offline.jpg)
- [Desktop station entrance](evidence/desktop-courtyard-default-station.jpg) · [375 px station entrance](evidence/375-courtyard-default-station.jpg)
- Safari, physical mobile hardware, and production are not verified.

Integrated at `91c7eec`: build/typecheck, lint, 203 unit tests and 8/8 serial Chromium desktop/375px scenarios passed with real local Worker. An earlier concurrent run timed out at canvas initialization during cloud resource contention; the serial rerun retains the same assertions.
