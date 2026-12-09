# UX00 – Verified world baseline
Audited baseline main: `39faa14358fe59ecc6304806b8d812f3bd90e25c` after #69. #68 was the latest RPG batch. The open-PR check at transition found #69 only; RPG06-B03 was an unimplemented branch. The public homepage responded to a read; production renderer build parity and device performance were not inferred from it.

| Component | What exists | Risk / required change |
|---|---|---|
| Projection | `apps/web/src/world-perspective.ts` projects normalized world y into a perspective-strip on a 450-unit canvas. Market contact points y=329–434 (105/450, about 23%). | Most visible depth is artwork, not reachable geometry. Keep legacy adapter during migration. |
| Camera | `scene.ts` follows via `surfaceCamera` and `horizontalFollow`; perspective camera y is tied to the lower edge of the background. | Add geometry-derived bounds and two-axis follow only to layered renderer first. |
| Maps | `packages/core/world.ts` validates finite 64×32 isometric Tiled maps. Market grid 15×12 with stable entity IDs, one exit to Hutong, 6 shelves used by generated orders. | Do not re-number/swap targets or map IDs. Geometry and visual representation must agree. |
| Collision/routing | Radius-based shape collisions and half-unit BFS; perspective path filters unlabelled scenery with `filter(actionable)`. | Designs can show blocked areas as visually open and vice versa. Add explicit footprints and validate approaches. |
| Hits/objects | `world-hit.ts` tests badge then sprite bounds; `scene.ts` renders generic kiosk fallbacks and route signs. | Tie hitbox, foot point, collision and interaction anchors to the same placement. Decorative items must not occlude hit targets incorrectly. |
| Rendering | Phaser Canvas with independent player, NPC/art fallback and dynamic entity registry, but most scenes have one large WebP backdrop. Market source 1024×380, 83,164 bytes. | Reuse character cutouts, soft shadows and licensed/original prop art; use flattened panoramas only for distant scenery/postcards. |
| Animation | Chibi front/back textures, sprite orientation and movement tilt; runtime movement/registry now supports Lâm An. | Layered preview must preserve existing appearance; dedicated walking states are UX04. |
| RPG | `runtime-entities.ts`, `inventory.ts`, `game-events.ts`, `world-events.ts`, `procedural-quests.ts`; 135 generated order variants and 10 authored market events/3 chains on main. | Preserve all links, event positions and objective proofs. Re-run all validations against new geometry before enabling it by default. |
| Interface | React viewport + bottom controls, DOM shortcuts and searchable nearby list, shared modal. | Preserve keyboard/touch alternatives. Move everyday conversation to compact dialogue only when UX07 proves parity. |
| Storage/runtime | `apps/web/src/save.ts` uses IndexedDB/local fallback; scoped progress saves and Worker/D1 + PWA. | No reset, cloud sync change, or overlapping gameplay state. Cache preview assets offline before shipping default. |

Actual baseline views: [desktop at start](evidence/desktop-start.jpg), [375 px after moving](evidence/mobile375-move.jpg). These are real legacy gameplay screenshots, not layered-mode evidence. [Measured timing](PERFORMANCE_REPORT.md).
