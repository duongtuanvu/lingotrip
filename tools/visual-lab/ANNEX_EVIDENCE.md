# Apartment annex geometry and asset trial

The existing living room anchors are preserved, including sofa, table, lamp,
street exit and spawn. The additional framed doorway near the living room's
front edge routes the player to a 9×8 connected annex and returns them to the
same living room approach. The annex comprises a bedroom with double bed,
a kitchen with induction hob and sink, and a washroom with vanity and toilet.
The zones share a continuous corridor. Clear gaps in the cutaway walls are
actual walkable routes; the same wall rectangles and furnishing footprints
are used by physics and browser pathing. The front cutaway does not alter the
wall collision or model coordinates.

All four furnishings are original local Blender geometry. Projection: 45°
azimuth and 30° elevation, one model metre per tile, same ground roots for drawing
and interaction. Both model contact (minimum ground mesh at z=0) and alpha
border/pivot checks passed; no contact shadow is baked into the WebP. The annex
art pack is registered separately and is queued only when inside the annex.
The pack validates at 25,826 of 65,000 encoded texture bytes.

## What was tested

- Node geometry tests cover unchanged living room anchors, safe return landings,
  blocked walls and furniture, open wall gaps, and valid approaches between all
  furnishing zones.
- Browser test drives the actual living room door and walks to the bed, induction
  kitchen, vanity and toilet by selecting the visible Phaser props. Observed
  motion must stay inside the matching collision geometry. The annex door must
  return to the exact living room landing.
- Desktop and 375/320 browser touch settings are emulation; no physical phone
  or Safari validation. No stove, tap, shower, sit/lie, inventory or building
  simulation is implemented here; the furniture interaction reports arrival.
- This verifies an isolated Lab architecture proof only. No hosted preview,
  approval, production state or default gameplay changes.

## Selective integration

Add apartment-annex.ts, apartment-annex-art.ts, apartment-annex.test.ts,
apartment-annex.spec.ts and packs/annex/. From rooms.ts lift only the annex
room key, prop silhouettes, divider geometry, new entry and rooms registration.
Combine collision entities without overwriting a separately merged NPC kind.
From main.ts lift only the annex preload merge, floor/shell and portal
dispatch, floorplan ID and status text. Do not replace nearby features such
as separate apartment sofa pose animation. The playwright.annex.config.ts and
vite.annex.config.ts files are only for isolated test port 4312.

Original reproducible source and metadata are staged alongside tools/:
render-annex-assets.py, pack-annex-assets.py, annex-render-reference.json and
annex-art-metadata.json. To regenerate locally, run the Blender script with
--base set to the repository's existing authoring/render-trial.py, then use
pack-annex-assets.py with the staged output directory structure. The image
annex-art-board.png is an authoring composite, not browser evidence.
