# Next eligible batches

- The approved HUD is the default on all 14 maps (PR #127). Hotel, restaurant and Đông Trực Môn use their new local layouts with save recovery and compatibility flags (PR #128, #130, UX08-B04).
- UX08-B05 / Beijing airport arrivals can develop alongside the station rollout when confined to airport-specific files. Integrate the terminal preview on the new main after the station rollout is verified. Keep the Airport Express route to Đông Trực Môn, local quest progress, all queue and baggage learning IDs, and stable save/start transitions.
- Migrate the remaining maps by [migration plan](MIGRATION_PLAN.md), one independently testable change at a time. Keep the legacy renderer until each map is ready.

Physical devices/WebKit and sustained performance remain open. No Life Simulation runtime; RPG stays paused at #68.
