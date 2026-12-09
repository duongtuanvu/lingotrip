# POLISH00 · Gameplay and visual baseline

Audited main: `92c5762088a5dcf4ac2c95e76ecbe3ba80daf154` (PR #87). The probes below run the unmodified gameplay runtime; real production observations are listed separately from the local build.

## Production desktop · observed in Chrome

With both preview flags, a fresh guest reached the layered market by the existing Airport → Dongcheng → Hutong → Market portals. No new deployment was performed. A click on the market floor changed the reported depth from 339.0 to 332.4 and the live avatar pose from idle to frame 3:1. The default traveler **was animating**; this does not establish that the stride looked natural. The production build hash was not verified.

The market looks like a platform surrounded by an uninhabited void. Several stalls and produce groups compete for attention near the player, while the outer area has little visual purpose. Repeated canopy forms and simple produce silhouettes do not match the detailed travelers; the floor, market gate marker, and dot-only minimap do not read as an actual Beijing neighborhood. A generic street/market arrow and detached interface cues are more prominent than physical entrances. Preserve the useful connected path and direct interaction, not the current staging.

## Local browser reproduction · desktop and 375px touch emulation

| Profile or condition | Browser observation |
| --- | --- |
| Default female traveler, normal motion, atlas present | HTTP 200; seven distinct frame IDs sampled on the same route on each viewport, including front and back; confirmed movement. |
| Male traveler, normal motion | Existing desktop regression samples at least two real sprite frames during the downward route. |
| Classic outfit, normal motion | HTTP 200 and confirmed movement; no atlas pose selected on either viewport. The bob/rotation fallback is not a walk cycle. |
| Traveler, atlas deliberately returns 404 in local test | Position still moves and pose stays idle on both viewports. This is a confirmed fallback reproduction, not evidence of a production 404. |
| Reduced motion, healthy atlas | Intentionally no walking frames while movement still works. |
| Lâm An schedule | Real NPC walk frames in normal motion; expected still poses with reduced motion. Separate atlas and runtime from the player. |

Actual local browser stills (not concept art): [desktop](../phases/polish00/evidence/desktop-walk.jpg) · [375px](../phases/polish00/evidence/375-walk.jpg). The stills do not prove motion quality. See [test report](../phases/polish00/TEST_REPORT.md) for replay. No physical device or WebKit was used.

## Source and asset findings

- `content/worlds/beijing/market.json` is 15 × 12 world units. `layered-market.ts` and `market-navigation.ts` already separate projection, camera, and usable geometry; preserve collision, portal anchors, shop/quest IDs, and saved positions or migrate explicitly.
- `scene.ts` preloads the player atlas on layered maps and only registers frames when its source size is exactly 627 × 627. `chibi-walk.ts` defines four rows with four frames each. Only the two detailed travelers have rows. Front/back rows and horizontal flip are not independent side or diagonal views.
- Source speed cap is 5.2 world units/sec. Pose steps every 0.42 unit of accepted travel: one four-pose loop every 1.68 units, roughly 0.323 seconds at cap. Movement is already distance-driven, but there is no measured foot-contact or pose stride calibration, and projection changes apparent travel per direction. Player and NPC have different pose systems. A blocked/no-motion update resets phase; pause and reduced motion also reach idle intentionally. Whether single-frame interruptions make a normal continuous route visibly jerk remains unverified.
- Registered frame widths are fixed at 92 px but heights differ (156/157 px). Scene sets a common relative origin (0.5, 0.982) and height; there are no authored per-frame foot or planted-contact offsets. Inspecting the raster confirms pose changes, but the alternating frames cannot establish stable contact by inspection of frame IDs. Verify by tracking the planted foot relative to actual ground while moving, not by counting frames or smoothing the camera more.
- Player walking WebP is 139,668 bytes; Lâm An walking WebP is 60,306 bytes. These are disk file sizes, not GPU memory or load-time measurements. Physical-mobile FPS, texture memory, cold-cache load time, and diagonal/keyboard stride recording are not yet measured.

## Priorities

1. POLISH01: fix reference perspective, scale and lighting; set explicit market color/material and readability checks against the existing detailed traveler.
2. POLISH02–04: route pedestrian space around working stalls, add functional shop zones and streetscape, and validate all existing interactions instead of spreading props randomly.
3. POLISH05–06: author visible directional gait with stable planted-foot references, make fallback diagnosable, compare player and NPC per direction, and record short before/after footage on the same path. Keep reduced motion a supported setting.
4. Do not migrate other maps until the market passes visual and technical acceptance.
