# Modern restaurant Lab proof

`/?restaurant-study=1` is an optional, isolated Lab dining room, not an actual
restaurant or order/payment flow. It is intentionally separate from Café and
Store. The existing default Lab entry, all other room geometry and work from
Park/Phone are untouched.

## Layout and original visuals

The player can walk between the entrance-side dining aisle, a four-place table
and a service counter. Two calibrated chair views let seats face the table
from opposite sides with genuinely separate collision footprints. Wide side
aisles allow clear approaches; the tiny gaps between seats are not usable
shortcuts. Service bowls, chopsticks, pot, plates and a blank display are
modeled details only. Asset names do not identify any real business or receipt.

No external props, marks, fonts or network services appear in the art. To
reproduce, run local Blender with
`--python render-restaurant-kit.py -- --base <repo>/tools/visual-lab/authoring/render-trial.py`
in a staging tree, then run `pack-restaurant-kit.py` against the renders and
verify its generated manifest using `validate-visual-assets.mjs`. Use
`authoring/restaurant-kit/` for original script/material and anchor records.
The off-screen authoring review board is not browser evidence.

The four 384×384 textures use 45°/30° orthographic projection, the common model
metre-to-Lab scale and an independent alpha root with no baked ground shadow.
Encoded asset bytes: 38,720/65,000. Render-only ground assertions caught an
initial below-floor chair leg of 22.7 mm. The source was fixed to join the legs
to genuine grounded felt glides and rerendered with model z=0 checks and
projected contact checks at the separate feet. No clipping is accepted.

## Evidence and integration

Targeted geometry test checks colliders, clear approaches and routing between
dining and service fixtures. Browser evidence uses real visible table, chair
and counter clicks/taps and valid sampled movement, no outside network
requests, no save state, and no restaurant texture fetch for the normal Lab.
Desktop and 375/320 Chromium are software browser checks, not Safari or
physical-phone tests. No hosting, gameplay pilot, Gate approval or production
change is claimed.

Exact base: `lingo-park-phone-candidate`. Lift only main.ts/rooms.ts hunks from
restaurant-integration.patch. New files: restaurant-room.ts,
restaurant-art.ts, restaurant-room.test.ts, restaurant-room.spec.ts,
packs/restaurant, authoring/restaurant-kit, and this report. The isolated
Playwright/Vite configs use port 4332 and can be omitted on integration.

Visual review also found the first counter and table approaches were physically
walkable but could place the avatar behind the long furniture's bounding-corner
render depth: a foreground visitor appeared to be sliced by the counter despite
no collision overlap. The restaurant now uses clear front-side approach
anchors, with a geometry test keeping each public point in front of its depth
edge. Shared rendering logic and other rooms remain unchanged. The initial
counter screenshot and below-floor Blender diagnostic remain staging evidence,
not an accepted visual.
