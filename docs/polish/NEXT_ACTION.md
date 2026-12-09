# Next action · POLISH02-B03

Once the B02 compatibility PR merges, branch from current main. Wire the new layout behind a separate opt-in query flag without changing the old 15 × 12 preview or default. Use the already-tested versioned local position adapter. Do not persist the new coordinates in the common profile, and avoid reporting an old position to active world events.

Use B01 geometry for the playable floor and camera bounds. Adapt bag, market event points and NPC routes by semantic ID without changing progression or inventory. Keep Hutong exit and legacy reload stable. Verify both viewports with actual screenshots, both aisles, exit/back, fixture collision, direct object interactions, saved position and procedural order. The technical floor illustration is not game evidence.

UX paused at UX06-B02, PR #87, `92c5762088a5dcf4ac2c95e76ecbe3ba80daf154`; UX06-B03 is unstarted. RPG paused at RPG06-B02, PR #68, `f05c749d36f5f5505f68b046bfcf0d605719744a` with B03 next after UX acceptance.
