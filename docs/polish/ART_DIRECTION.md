# POLISH01 · Premium Cozy 3D Chibi

## What the player should see

A lived-in Beijing neighborhood market, not a display board. From the entrance the player first sees where to walk. The merchant belongs behind a counter, produce lives in crates, a scale and bagging surface sit beside the purchase handoff, and crates waiting to be unpacked stay behind the public route. Gray brick, muted timber and stone paving provide local identity without suggesting a historical theme park. People wear present-day clothes.

Retain the recognizable female traveler (twin buns, violet outfit, caramel backpack) and male traveler (navy cap, mixed olive/navy clothing). Keep the luggage silhouette and contrast at 375px. Merchants use work aprons and practical shoes; their color/silhouette must differ from the traveler and from one another. Human proportions are clearly chibi but props must remain functional.

## Coordinate, scale and depth contract

- Keep the current projection: screen ground X = `31 × (x − y)`, Y = `22 × (x + y)` before camera scaling and translation. Both ground axes are approximately 35.4° from horizontal. Author with orthographic elevated three-quarter perspective, not a vanishing point. Height is image-space vertical; it never changes a walkable footprint.
- Layout target: a unit represents a 1 m planning module for aisles and footprint sketches, not an automatic conversion of sprite heights. Mockup measurements at zoom 1: traveler 87 px, merchant 82–92 px, counter top 43–51 px, door 103–115 px, stall eave 105–120 px. Check these against the assembled scene; feet, countertop and door must visibly meet the same world. Character design target roughly 3–3.5 heads tall.
- Author sprites at 2× nominal draw size; preserve original high-resolution masters offline. Use alpha WebP with 2–4 px padding after atlas extrusion, no baked opaque floor or bounding shadow. Use adequate opaque silhouette testing at the 0.82 camera zoom floor (87 px traveler becomes about 71 px tall).
- Each asset has a ground anchor, world footprint, optional interaction point and an explicit contact/pivot for occlusion. Shadows have no collision and do not capture taps. A tall stall may use a separate roof/top piece; sorting still derives from its ground and occupied volume, not the frame height. Verify walking both behind and in front.
- Keep existing base geometry and actor/quest IDs until the layout batch migrates them with compatibility coverage. The minimum interaction corridor is set by gameplay reachability, not the visual center of a sprite.

## Lighting and materials

Use a high upper-left key light and soft downward-right cast shadows, plus a subtle neutral ambient fill. The feet and furniture legs need small dark contact shadows before any broader canopy shadow. No offset glow around each item. Use brushed painted wood, weathered gray brick, washed canvas and matte ceramics; reduce high-frequency texture when viewed at the player's usual distance. Real fruit can provide brighter color, but not every crate or tent.

| Use | Development palette |
| --- | --- |
| Warm paving | `#D8CDB9`, mortar `#AEA295` |
| Gray Beijing brick | `#726D62`, brighter face `#90897A` |
| Sage/teal canopy | `#55796D` |
| Worn timber | `#926348` |
| Terracotta / lantern accent | `#B8523D` |
| Foliage | `#67795B` |
| Quiet shadow hue | `#403F44` |

Chinese signage should be brief and accurate: `菜市场` (chợ thực phẩm). Keep text separate from the flattened environment master when possible so it is readable and correct on mobile. Do not introduce new assessment content as part of scenery.

## Reference and acceptance

One daytime court reference must include traveler, merchant, stall, separate fruit and vegetable displays, Beijing shopfront, paved path, tree, lantern and Chinese sign. It is **an art reference**, not an implemented scene. The Phaser result must be rebuilt from geometry and separable assets. Verify each reference asset at actual scale on a real browser scene, with recognizable silhouettes, clear circulation, no floating feet, and no interaction mismatch.

From desktop and 375px, without hint labels, a tester should be able to point to the entrance, the open path, the merchant side of the counter and the produce shelf. Also check contrast with surrounding paving and test crop/hover/touch, occlusion, atlas changes and text. Do not roll this out to other maps until the market is verified in play.

[Reference: Beijing aisle, lit daytime](../phases/polish01/evidence/market-aisle-concept.webp). The useful visual is a clear walking band beside a continuous sales counter, with separately readable produce, scale, brick, tree and lantern. The illustration is not a geometric tracing or screenshot: its front-on bias, stair/curb sizes and character proportions must be reconciled to the measured Phaser specification above instead of copied literally. Sign text remains Chinese artwork in the reference and should be separately authored for the actual scene.
