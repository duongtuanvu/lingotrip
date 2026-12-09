# Next eligible batches

- PR #126 established the approved hotel style. PR #127 made its HUD the default across all 14 maps. PR #128 enabled the hotel lobby by default with save recovery.
- PR #129 established the restaurant's wall-aligned layout. UX08-B02 enables it by default after entry/exit, the existing wrong-meal quest and offline profile checks. Legacy remains available with `?restaurant=legacy`.
- Next: build a Dongzhimen station preview, preserving `back-airport`, `east-street`, the station NPC and all learning-object IDs. Seat/ticket kiosk/gate/rail assets must share the platform's world-axis projection; verify both route directions and retain the legacy scene by default until rollout checks. Revalidate the full Beijing travel chain and 375px touch paths before moving on. Other maps follow [migration plan](MIGRATION_PLAN.md).

Physical device/WebKit and sustained performance remain open. RPG is paused at #68. No Life Simulation runtime in this scope.
