# POLISH02-B01 · Floor geometry

The three test cases exercise the real navigation engine against the new floor data: stable IDs and reachable approaches; loop traversal, collision and position recovery; all 135 pre-existing order variants with navigation to both shelves and the packaging station. The longest tested order route is 42.70 world units. This is not 135 browser quests or proof of runtime event compatibility.

The coordinate-derived SVG is a technical plan. No change to the default or opt-in scene is made by B01; in-game desktop and 375px visual and runtime verification are required in B02.

PASS: build, lint, format check, content validation and 144 Node tests.

## B02 · Separate layout coordinate record

The existing profile validator rejects points outside the 15 × 12 market. The new adapter stores the active position in a versioned local preview record independent of the legacy profile. Local tests replay an outer position (18.75, 9.75) while the original named profile, wallet and learning interactions stay byte-for-byte intact. Invalid/versioned records fall back to the entrance; formerly valid blocked points return to the nearest space reachable from the entrance; restricted storage supports in-memory movement. This does not yet verify runtime capture and restore or coordinate conversion of NPC/event positions.

PASS: typecheck, lint, format check, and 147 Node tests.

## B03 · Runnable opt-in Phaser floor

Opt in with `/?layered=market&marketLayout=polish`. The six focused Chromium tests passed on desktop and at 375px emulation: click/touch on pavement, move beyond the old map to the packing station, keep the guest profile and restore the preview coordinates; find, reload and return the paper bag, then leave for Hutong; restore a spawned slip and earn one receipt. A separate navigation sweep checked 18 authored/replayed actor and waypoint positions in the new plan. The 135 variants are geometry coverage, not 135 browser completions.

Actual browser stills: [desktop](evidence/desktop-service-floor.jpg) and [375px](evidence/375-service-floor.jpg). Initial renders showed that generic tall storage buildings covered the traveler at 375px; the preview now renders low storage props without altering the reserved geometry or the default market. These props remain scaffolding before POLISH03 art replacement. Physical iPhone Safari, complete event-chain playthroughs for this layout, the new minimap, and polished walk animation are not claimed.

PASS after final implementation: build, lint, format, content validation, 148 Node tests, 156 Chromium Playwright cases, local D1 and Wrangler dry-run with real Worker integration. GitHub Actions is not used as verification because of the previously reported billing issue.

PASS: all 124 local real-Worker browser cases.
