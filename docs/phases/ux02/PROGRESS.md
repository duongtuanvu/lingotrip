# UX02-B01 – Lối đi và điểm tương tác ở chợ (thí điểm)
The layered market consumes an explicit walkable region and 12 keyed rectangle footprints. Center points and tile visuals still come from the original `World`. Existing default scenes omit geometry and keep collision behavior. Runtime registry inherits the same navigation geometry; its spawned solid objects remain active blockers. Target approaches are selected from valid points on the entity perimeter. Invalid positions from older saves are repaired to the closest approach connected to the spawn, without replacing inventory, identity or progress.

Verified static path connectivity for all 13 labeled anchors and paths required by all 135 order variants, plus around-stall paths and dynamic solid blockage. Playwright in Chromium desktop and emulated 375 px covers tap/click walking around a stall, two-axis camera, event/portal compatibility, old position relocation and actual approach to the scale. Pictures here are gameplay captures, not concept art.

Still preview-only, no full market acceptance. Authored border polygons, production scenery and per-map geometry migration are outside this batch. No physical-device claims.

[Actual 375 px capture: after walking around the stall](evidence/375-layered-navigation.jpg).
