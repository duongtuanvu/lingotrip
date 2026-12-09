# UX08-B07 · London corner café preview

Open `/?londonCafe=layered`, select the London journey, then travel from the
Tube to the corner café. The opt-in room reuses the physical floor projection
from the hotel and restaurant, but has a London-specific palette and arrangement:
street-facing bay window, banquette, café tables, chalkboard, espresso bar,
pastry display, takeaway counter, and an actual door back to the Tube. Tables,
stools and counters participate in collision; the central aisle and door
threshold remain walkable.

Existing IDs and their learning content stay unchanged: `sam`, `chalk-menu`,
`takeaway-cups`, `back-tube`, and the Tube's `to-cafe`. Sam's role and English
dialogue remain present. Audience selection and default scenery are unchanged;
this does not change the Tube layout or turn the preview flag on by default.
Local resume uses the renderer-aware coordinate recovery path. No API, database,
or migration is involved.

## Evidence

- [Desktop, actual scene](evidence/desktop-london-cafe.jpg)
- [375px touch viewport, actual scene](evidence/375-london-cafe.jpg)

The automated checks include old/new mode separation, tap/click on Sam, the
chalk menu and the takeaway cups, a physical exit to the Tube, re-entry, reload,
and geometry/ID tests. Mobile coverage is emulated, not a physical device.

Integrated on latest main with PEK and the convenience store: build/typecheck, lint, 185 unit tests and 10 Chromium cases passed on desktop and 375px against local Worker/D1. The combined suite covers Sam/menu/cups, Tube return and re-entry, the convenience doorway/checkout and the airport's compatible offline save.

## UX08-B10 · Default London café rollout

The café now opens layered without a flag. The old `?londonCafe=layered` link still works and `?londonCafe=legacy` explicitly selects the previous renderer. The separate London learning history, old save recovery and Tube/café port IDs are preserved. Backend and save schema are unchanged.

Local build/typecheck, lint and map compatibility tests passed. On the integrated build, English dialogue and physical café/Tube movement passed on PC and 375px. The initial offline check used exact intended pointer coordinates instead of the actual persisted arrival position; after correcting the check, the offline round-trip passed on both viewports with the exact saved coordinates and independent Beijing history intact. Uncached English API content was not claimed available offline. Actual default captures: [desktop](evidence/desktop-london-cafe-default.jpg) and [375px](evidence/375-london-cafe-default.jpg).
