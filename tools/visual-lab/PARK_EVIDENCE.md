# Optional urban park art proof

`/?park-study=1` opts into the modern park proof in the existing Design Lab and
uses Premium character art. The regular Lab has no park option or asset requests.
No old room, lobby, office, apartment, metro, station portal or main game anchor
was changed. Selecting another Lab room is allowed within the opt-in preview.

## Geometry and authoring

A four-segment loop of paving surrounds a plant bed on the same geometry that
constrains character movement. The grass enclosure is visually distinguished
from permitted travel surfaces. The independent oak bench, flowering planter,
tree with a ground mounting square, and light pole use original local Blender
geometry and color materials. No external assets, marks, fonts, or service. No
physics collider is created from pixels. Gameplay uses ground footprints, and
normal Lab depth sorting uses the projected front edge; the tree's crown may
visually cover the actor when behind it without inflating its collider.

The Blender model uses 45° azimuth / 30° elevation, one model metre per game
tile, empty transparent padding, zero ground roots, no baked shadow, and the
existing camera scale unit. Bench mounting feet are measured individually
rather than inventing an opaque root at the empty center. The validator accepts
four 384×384 WebPs totaling 41,276 of 65,000 bytes; decoded alpha matches the
original PNG. No dynamic illumination, sitting, picking flowers, or third-party
parks are implemented.

## Reproduce and verify

Lead asset inputs: local `authoring/render-trial.py` shared model/camera primitive
definitions, and `authoring/park-kit/render-park-kit.py` for the original props.
The renderer takes an explicit --base. Run from a temporary staging directory
so PNG and metadata outputs do not overwrite other authoring work. The packer
`authoring/park-kit/pack-park-kit.py` expects that stage’s
tools/visual-lab/packs/park directory. The art-board PNG is an authoring
composition, not gameplay evidence.

The geometry test asserts fixture collisions with all paved approaches reachable,
and proves a path between opposite sides must route around the planted center.
The focused Chromium test clicks or taps actual prop raster regions and samples
walkable positions. No physical phone, Safari, hosting, approval or production
support is claimed. File evidence under test-results/visual-lab/_/park-_.png;
geometry logs and browser results are reported by the completed run.

## Integrate selectively

Base: `lingo-metro-stroller-parcel-candidate`. New scoped files: park-room.ts,
park-art.ts, park-room.test.ts, park-room.spec.ts, packs/park/, authoring/park-kit/
and this report. Lift only the labelled main.ts/rooms.ts hunks from
park-integration.patch. playwright.park.config.ts and vite.park.config.ts are only
for local scoped test port 4328. Keep the metro environment, apartment,
workplace, office/drop interactions and all other branch work intact.

Corrective checks: the first texture build omitted the park pack after the
authoring guard rejected tree alpha clipped at both top and bottom. The
corrected render widens its framing but maintains exact model-to-tile scale.
With the fixed art, the original bench projection was genuinely obscured by
the canopy. The first wired browser run selected the tree in its place.
The final layout puts bench and lamp beside the west path, leaving both
visible. Actual before/after tree screenshots use a brief keyboard step
after tapping the unobscured back path; all four prop approaches use
direct click/touch. The bench has no sitting motion and the lamp does not
simulate light; the visual tests are evidence only for the scene described.
