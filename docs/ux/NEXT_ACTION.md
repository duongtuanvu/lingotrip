# Next eligible batches

1. UX07-B01 releases the approved HUD across all maps; legacy renderer and optional `?hud=legacy` remain available. The hotel lobby approved after the wall-aligned revision is the reference for the remaining map layouts. The HUD rollout does not change map geometry.
2. Verify hotel default rollout: check legacy save positions, direct entry/exit, offline asset availability and reception/lift interactions before changing defaults. Preserve the perspective fallback.
3. Finish the restaurant and station transitions and migrate map geometry independently (see [migration plan](MIGRATION_PLAN.md)). Reuse projected assets, real wall/floor anchors and clear aisles without copying the hotel's layout or changing stable IDs. Check every map on desktop and mobile before marking its migration complete.

Physical-device testing, WebKit and sustained performance remain open. No Life Simulation runtime; RPG stays paused at #68.
