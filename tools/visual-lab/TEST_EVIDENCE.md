# Evidence · technical shell, not visual approval

## Shop & Café spatial previsualization

On top of the D04 directional atlas and separate Studio, the street café
frontage now connects to a playable shop-and-café room. Exit returns to the
same façade approach on the sidewalk, at (5.75, 2.25); the neighboring
residential lobby continues to open the existing apartment. The shared world
route/footprint model governs the queue/counter, product shelf, tables/chair
and circulation. A countertop-mounted espresso machine is a separate
sprite lifted to the counter's top, not a floor object or baked backdrop.

Original local Blender sprites (counter, separate machine, round table and
chair) use the preview's 45°/30° projection. The cutaway shell, storage shelves,
banquette and entrance glazing are vector art tests. Only B has the complete
current set of authored rasters; A/C are technical shape/palette variations.
No commerce, NPC/work simulation or broader product behavior was added.
The legacy gameplay entry, Worker, PWA and saves remain untouched.

Local evidence (Linux, Chromium) on desktop 1024×768 and emulated 375×812:
10/10 combined Lab/Studio Playwright cases in 52.1 s (two end-to-end journeys
exercise real façade/door clicks, the counter and the table, Café-specific
landing, then the apartment door/runtime). The combined Node scope passed
13/13, including two geometry cases checking all seven Café target routes
and the distinct return point. Build/type/lint passed; the validated Premium
manifest totals 253,214 texture bytes. These are tech proof results, not
physical phone performance, completed E1, or Gate 1 approval.

## Modern Street spatial trial v3

The original, local Phase D pack adds four Blender WebPs: glass lobby, café
frontage, planter and bicycle rack. Ground markings, curbs, sidewalk pavers,
architecture envelopes and raised frontage plinths are separate layers on top
of the shared world projection and navigation. The floor is not a flattened
image. Graphics distinguish sidewalk and crossing from closed traffic lanes.
The working apartment doorway retains its stable key and destination, and
the store frontage is now a spatial interaction target. Neither bitmap
bounds nor a different colour palette alters collision/picking data.

Premium/B now has 11 validated WebPs, totaling `102,892` bytes. A/C still use
technical vector surfaces/silhouettes only; they are not full art candidates.
Rear envelopes approximate the original Blender camera and are not yet
multi-storey interiors. The café is only a frontage, not the playable
Store & Café E1 zone. Construction of a full modern road scene, camera-matched
assets, traffic and walking animation QA remain out of scope for this proof.

Two Linux Chromium checks exercise street/apartment geometry on desktop and
375 px touch emulation: keyboard where available, obstacle detour, blocked
road click, marked crossing, direct café and lobby interaction, walking atlas,
round-trip doors and a stable position through palette/lighting changes. The
tests also assert no outbound requests, no storage writes and no service worker
in this isolated preview. Screenshots are browser captures and not concept
images. This is not iPhone/Android hardware, a complete E1 lab, or a gate result.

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

Street Playwright screenshots: [desktop](evidence/desktop-street.jpg), [375px emulated touch](evidence/touch-375-street.jpg). Technical preview only.

## Four-direction distance-driven walking trial (D04)

The Premium Lab actor uses 24 original raster poses, four true body
rotations matching the Lab projection (45°/30°); common frame 272×304,
ground origin (136, 247.2053). Each atlas 816×608. See
[authoring evidence](authoring/directional-walk/README.md). The original
static portrait is retained as the idle pose. Locomotion reads the actual
collision-resolved position delta, chooses the dominant world axis and
advances at one cycle per 0.8 world units (in this lab, one model metre = one
world unit). It does not advance on a blocked input or use Phaser timers for
these four atlases. Plan changes, real portals, and art alternatives stay
isolated from the default game.

Local strict typecheck and Vite build PASS. Seven asset validation and four
clock tests PASS. Four scoped Chromium desktop/375px cases PASS: all four
atlas directions actually observed, a nonzero stride frame selected, idle
restored near the destination, existing street/crossing/apartment route still
playable. The 4 atlases add 118,160 B, total Premium pack 221,052 B. Frame
quantization (six frames per cycle), visual planted-foot drift across
direction changes and performance on physical devices are not established.
Do not use the mathematical model verification as gameplay anti-slide proof.

Actual browser screenshots: [desktop café](evidence/desktop-cafe.jpg) and [375px emulated touch](evidence/touch-375-cafe.jpg).

## Standalone Store, combined with Workplace and A/B/C

Actual green storefront is a separate entry, with wall shelves, stock stand,
checkout and clear walkable aisle. Reuses credited rack/stock/laptop and
counter assets without extra pack bytes; checkout is visual, not commerce.
Real tap/click from the street routes inside and from the interior back to
the exact storefront sidewalk. Café and Apartment remain distinct.
Type/build, focused Node geometry and four browser tests on desktop/375px
passed on the combined A/B/C source for the two real Store and Workplace
routes. Previous single-pack scoped combined regression 10/10 passed, not
repeated for the same unrelated main gameplay. [Desktop](evidence/desktop-store.jpg)
and [375px touch emulation](evidence/touch-375-store.jpg) capture actual Lab.
No Gate 1 or production/device claim.
