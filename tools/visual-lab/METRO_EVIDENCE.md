# Metro Station Lab proof

This is an additional opt-in Design Lab room at `/?metro-study=1`. It starts
in the Premium camera comparison with local models, not the real game. Normal
Lab entry remains Street, without a metro option or loaded metro assets. No
existing room's spawn, geometry, or portal was changed. Within the opt-in
session the room control can select the other Lab environments and return to
the metro. There are no live station APIs, real transactions, train schedules,
inventory objects, fares, or playable train/gate animations.

## What is playable

- Click or tap the ticket kiosk to walk to an approach on the display side.
- Click or tap the closed fare gate. The same walkable geometry makes the
  character go around the real closed model instead of walking through it.
- Click or tap the visible tactile strip at its designated inspection area.
  The floor ends before the track side; clicking beyond it does not move.
- The directional sign is original and illustrative. It does not lead to a
  live route. The surrounding wall, floor, and track cut are Lab geometry.
- The three platform modules share an exact 2.4 m pitch. Their raster roots
  are offset by the projected 0.1415 m floor height so the walking surface
  aligns. The separate boundary derives from geometry, not pixel alpha.

## Evidence

TypeScript and Vite build succeeded. Two Node tests cover reachability, collision,
safe legal route truncation, and tile alignment. The scoped Chromium case
exercises actual world hits, closure of the track boundary, a sampled route
that stays walkable and bypasses the gate's side, opt-in-only assets, no external
requests, and no local/session storage. It runs on desktop and 375/320 emulated
touch viewports. Actual captures: test-results/visual-lab/\*/metro-arrival.png
and metro-platform.png. Physical mobile hardware, Safari, art approval and
publication were not tested.

## Provenance and selective integration

The domestic-style props are original local Blender modeling, with generic
bilingual Noto Sans CJK SC sign glyphs (SIL OFL 1.1, no font binaries shipped).
Full source, raster metadata, placement and license details are under
authoring/metro-kit/. Four WebPs (31,590 bytes) live under packs/metro/.
They are queued only when the metro room is selected.

This stage was copied from the `lingo-e1-refresh-candidate` (#229) Lab version.
New scoped files: metro-room.ts, metro-art.ts, metro-room.test.ts, metro-room.spec.ts,
packs/metro/, this report and authoring/metro-kit/. The local playwright.metro.config.ts
and vite.metro.config.ts use a separate test port (4319) and need not be merged.
Selectively apply the main.ts and rooms.ts hunks in metro-integration.patch on
top of current source; do not replace newer Lab files.

The bilingual sign and kiosk labels are baked into the original prop pixels;
the distributable candidate pack contains no Noto font file or reusable glyph
outline. Preserve the bundled credit. If a future deliverable adds the font
binary, handle its OFL notice separately. The sign plate underside is 2.223 m
above the model floor; the Lab uses the base collision only. Verify overhang
clearance again if a future avatar scale differs.
