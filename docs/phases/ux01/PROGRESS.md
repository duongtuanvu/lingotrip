# UX01-B01 – Chợ Phaser nhiều lớp (thử nghiệm)

Open the local app with `/?layered=market`; use the existing market entrance, or start with a local market profile. Without the query, market stays in the previous renderer. Hutong remains legacy even while the query is present.

Reversible ~35-degree projection, layers for ground/tiles/seams and shared foot-point depth for independent stall, fruit, vegetable, dry sacks, scale, NPC, player and dynamic actors. Object location is still driven by existing world entity IDs and coordinates; the opt-in uses the raw market colliders instead of removing background objects. The camera clamps to projected bounds and follows both axes. Preview loads its additional assets only where relevant. No inventory, quest, event, learning, save-schema or production changes.

Unit: inverse, scope, foot-depth ordering, camera limits. Browser on desktop and emulated 375 px: traversal to tasting bench, changed camera X/Y, opened a spawned learning card and left through the actual Hutong exit; legacy coexists. The layered preview is not enabled by default. See [desktop actual start](evidence/desktop-start.jpg) and [375 px actual after movement](evidence/375-other-aisle.jpg).

Remaining: actual foreground occlusion test before declaring UX01 done; authored footprints and path anchors (UX02); final environment art and portal thresholds (UX03/06); minimap and dialogue (UX07). Additional physical geometry, art and UX05 market acceptance are not complete.

## B02 – Foreground depth and interaction
Verified actual occlusion in Phaser. Body picking in layered view follows visual depth; a visible opaque foreground prop can block selecting a body behind it, and transparent pixels let the underlying object be hit. Named badges and nearby search stay available as explicit alternatives. Legacy pointer behavior is unchanged. Mobile/desktop tests click/tap a legal ground point to walk around a stall; recorded player foot-depth moves from behind to in front, with actual images.

- [375 behind](evidence/375-behind.jpg), [375 in front](evidence/375-front.jpg).
- [Desktop behind](evidence/desktop-behind.jpg), [desktop in front](evidence/desktop-front.jpg).

These shots prove the first layered scene affordance, not UX05 acceptance. Still pending UX02 authored footprints and explicit navigation, UX03/04 advanced assets and animation, UX05 complete actual market flows.
