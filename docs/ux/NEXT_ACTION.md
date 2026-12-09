# Next eligible batches

- PR #127 delivered the default shared HUD on 14 maps. PR #128 made the hotel default and PR #130 made the grounded restaurant default. Both retain local save compatibility and fallback layouts.
- UX08-B03 adds an opt-in Đông Trực Môn platform (`?station=layered`) with physical kiosk, card gate, platform and airport/city exits.
- Next: verify the station's offline/legacy defaults and activate the proven platform. The separate airport asset/layout batch can prepare only its own domain files in parallel; do not edit shared scene wiring or map save routing until the station rollout is merged. Then connect the airport and verify both rail directions with the existing Beijing progression.

Other maps follow the [migration plan](MIGRATION_PLAN.md). Preserve stable IDs, original content, map-specific art and local progress. Physical devices/WebKit and sustained performance remain open. RPG stays paused at #68; no Life Simulation runtime.
