# UX08-B22 · Default Beihai waterfront

Công viên Bắc Hải now opens as a layered world without a feature flag. Existing `?beihai=layered` links still work; `?beihai=legacy` restores the previous perspective map.

The [physical waterfront, bridge and island](BEIHAI_PARK.md) are unchanged. The two authored gates keep their existing labels and destinations. Going to a perspective Palace uses its existing spawn; going to a layered Palace lands at its real gate. Both Palace versions return the player to Beihai's Palace-side landing. No infrastructure, world authoring data or storage schemas change.

Local recovery keeps reachable old and layered positions without changing the profile or progress. A saved position only valid on the layered island falls back to the legacy spawn when the legacy renderer is requested. The service worker can restore the layered position offline once the game shell and art are cached.

## Evidence

Local lint, build and 200 unit tests passed. Chromium desktop and 375 px touch emulation passed 16 broad cases and four focused reruns. The focused offline case waited for the rendered Phaser map after reloading, not just restoration of the saved coordinates.

- [Desktop waterfront](evidence/desktop-beihai-lakeside.jpg) · [375 px waterfront](evidence/375-beihai-lakeside.jpg)
- [Desktop island](evidence/desktop-beihai-default-island.jpg) · [375 px island](evidence/375-beihai-default-island.jpg)
- Safari, physical mobile hardware and production deployment are not verified.

Latest integration at `1cd025c`: build/typecheck, lint, 203 unit tests, and 14/14 Chromium cases (desktop and 375 px) pass, including full offline island canvas with both Palace renderer combinations.
