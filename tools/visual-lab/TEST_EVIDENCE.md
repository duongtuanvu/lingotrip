# Evidence · technical shell, not visual approval

## Apartment spatial trial v2

Original, local Phase D authoring work. Runtime still uses the pinned Phaser
and existing projection/navigation core. The apartment now has cutaway back
and side walls, a window and rug drawn on their correct planes, a wall opening
with door trim, a sofa with its back at the wall, and a corridor around the
sitting area. Collision and door approaches are independent of the pack and
the same across A/B/C. Premium/B adds the trial wood door, rounded-rectangle
coffee table, and floor lamp rendered by the local Blender asset worker.
A/C still use palette and vector geometry only; they are not equivalent in
art completeness. Source provenance records are in the pack manifest.

Checks: scoped lint, strict TypeScript, Vite build and two Playwright cases on
Linux Chromium (1024×768 desktop and 375×812 emulated touch). Tests enter
through the actual street door, inspect solid footprints, walk around the
coffee table to the sofa, change palette without moving, and exit again
through the rendered apartment door. Both cases check that the isolated
origin registers no service worker and writes no local/session storage.
Asset pack bytes now: `64,726` bytes across seven WebPs.

Art limitations: not all textures share the exact core projection (Blender
trial camera 28° yaw / 39° elevation vs. core 45° yaw / 30° effective
elevation). The closed door is a useful static silhouette aligned to a
walkable trigger; no authored door swing. The walking atlas is one angle;
consistent planted feet, hardware FPS and complete style comparisons remain
unverified. This is D authoring/previsualization, not E1 or Gate 1.

## Prior technical trial v1 (historical)

Local Chromium, Linux cloud computer; desktop viewport 1024 × 768 and touch
emulation at 375 × 812. Build, isolated TypeScript and the two scoped Playwright
flows passed. Playwright verified traversal around the planter with sampled
positions checked against the shared core geometry; keyboard on desktop;
coordinate invariance across palette and lighting changes; direct click/tap
on the apartment door; correct landing; and loading the actor, walk sheet,
tower and sofa. It observed no outbound requests, local/session-storage
writes or service worker registrations in this separate preview context.

With `VISUAL_LAB_EVIDENCE_DIR` set, the test captures a real Phaser frame on
the street and in the apartment for both viewports and writes its timing
sample. One warm-local test run:

| Viewport       | Initial technical scene ready from navigation | Idle callback sample                     |
| -------------- | --------------------------------------------: | ---------------------------------------- |
| Desktop        |                                      226.9 ms | 30 gaps, median 16.7 ms, longest 16.8 ms |
| Emulated 375px |                                      207.8 ms | 30 gaps, median 16.7 ms, longest 16.8 ms |

The 49,198 bytes of authored WebP textures include one directional walk
trial. The Vite build emits about 339 kB gzipped for the script (including
Phaser), but the initial ready timing above is for the default geometry-only
palette; it does not represent a cold network or the later premium pack load.
Callback intervals do not establish displayed FPS, physical iOS/Android
performance, GPU use or sustained performance.

The premium pack is an original local Blender authoring trial, not MiniMax
output. Blocks remaining in both layouts are developer placeholders. This
covers neither E1's required quality and six areas nor approval of the style.
The prototype may not replace existing gameplay production assets.

### Earlier v1 visual limitations

- The apartment still lacks walls, so the couch reads as floating/out of place
  rather than anchored to a wall. Its visible ground contact needs review with
  a fitted approach, wall and correctly placed shadow.
- Door and furniture blocks remain obvious test objects; the visible art is
  incomplete and this layout is not representative of final prop coverage.
- The actor appears small and soft at 375 px. Revisit legibility, visual scale
  and ground footprint on mobile without changing the physical approach areas.
- The six-frame Blender walk is wired, but stable foot planting, angular
  consistency, all-direction animation and sustained hardware FPS are unverified.

Actual Playwright captures: [desktop](evidence/desktop-apartment.jpg) and [375px emulated touch](evidence/touch-375-apartment.jpg). These are local technical evidence, not an acceptance submission.
