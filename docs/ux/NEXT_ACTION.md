# Next eligible batches

The approved hotel version merged in PR #126. Shared HUD on all 14 maps merged in PR #127 at `b677da6`. UX06-B05 switches the hotel lobby and its Dongcheng entrance to the default and verifies saved progress before retiring the preview default; `?hotel=legacy` remains available.

Next: finish restaurant and station entry/interior/exit, then migrate map geometry independently ([migration plan](MIGRATION_PLAN.md)). Reuse projected assets and real wall/floor anchors without copying hotel floor plans or changing stable IDs. Test on desktop and mobile before marking each map migrated.

Physical-device testing, WebKit and sustained performance remain open. No Life Simulation runtime; RPG remains paused at #68.
