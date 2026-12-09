# Next eligible batches

- PR #126 established the approved hotel style. PR #127 set the HUD as the default across 14 maps. PR #128 made the approved hotel the default with save recovery and offline coverage.
- UX08-B01 rebuilt restaurant furniture and collision using the same floor projection. This is an opt-in restaurant preview (`?interior=restaurant`).
- Next rollout: validate legacy restaurant saves, access from Hutong/market and offline behavior before making this renderer the default, then proceed to the station. Keep per-map transition and quest verification, distinct art, stable IDs and user progress. See [migration plan](MIGRATION_PLAN.md).

Physical device/WebKit and sustained performance remain open. RPG is paused at #68; there is no Life Simulation runtime in this scope.
