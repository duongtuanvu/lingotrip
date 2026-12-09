# LINGOTRIP – PREMIUM 2.5D WORLD, ART & ANIMATION POLISH

> **SUPERSEDED — Hồ sơ lịch sử.** Chỉ dẫn bên dưới không còn điều phối công việc. Xem [Next Action chính thức](../NEXT_ACTION.md) cho trạng thái hiện tại.

## 1. Project information

- Repository: https://github.com/duongtuanvu/lingotrip
- Production: https://lingotrip.linhsumi.io.vn
- Preview: https://lingotrip.linhsumi.io.vn/?layered=market&interior=restaurant
- Base branch: `main`
- Architecture: React, TypeScript, Phaser, Cloudflare Worker, D1, PWA.
- Existing roadmap: RPG00–RPG16.
- Active roadmap: UX00–UX09.
- New priority: POLISH00–POLISH10.

Act as a senior game art director, technical artist, character animator, level designer, gameplay engineer, UI/UX designer, frontend engineer, QA engineer and technical writer.

This is an autonomous implementation assignment.

Do not return only a plan or visual proposal.

---

# 2. User feedback from actual production gameplay

The user and reviewer have manually tested the deployed 2.5D market.

The new renderer successfully improves spatial movement, independent object rendering and camera behavior. However, the current visual quality and gameplay feel are not acceptable as the final product.

The user explicitly reported:

- Graphics are still unattractive.
- Object placement is unreasonable.
- Too many objects are concentrated in the middle of the map.
- NPCs demonstrate visible walking movements, while the player character appears to slide across the ground instead of walking naturally.

Additional observations:

- The market resembles a prototype board with objects placed on it.
- The outer environment contains large empty areas.
- Environment assets look like simple flat vector illustrations.
- Character art and environment art are visually inconsistent.
- Market stalls lack realistic functional arrangements.
- Objects lack sufficient detail, material quality and visual depth.
- The environment does not convincingly represent Beijing.
- Existing learning modals interrupt immersion.
- Technical implementation quality has improved, but overall artistic quality has decreased compared with the original painted backgrounds.

Treat this feedback as a product quality issue, not a request for minor cosmetic adjustments.

---

# 3. Change of roadmap priority

Immediately inspect the latest repository state.

Before switching:

1. Identify the current UX batch.
2. Safely finish the current batch if appropriate.
3. Run local verification.
4. Merge the completed batch into `main`.
5. Record the exact UX continuation checkpoint.
6. Preserve the existing RPG continuation checkpoint.
7. Temporarily pause broad map migration and repetitive asset expansion.
8. Begin POLISH00.

The execution order becomes:

Current UX batch → POLISH00–POLISH10 → Resume remaining UX roadmap → Resume RPG roadmap.

Do not discard the existing 2.5D renderer.

Do not revert to the old static-background architecture.

Do not rewrite existing RPG engines unnecessarily.

Do not continue mass-producing maps using the current prototype-quality artwork.

The objective is to establish a genuinely high-quality visual and gameplay standard before applying that standard to other locations.

---

# 4. Target product quality

LingoTrip must become a premium-looking, modern, cozy 2.5D travel RPG.

The desired experience combines:

- Beautiful stylized 3D environments.
- Modern chibi characters.
- Natural character movement.
- Believable physical layouts.
- Detailed environmental objects.
- Strong local cultural identity.
- Warm and consistent lighting.
- Smooth camera movement.
- Immersive interactions.
- Meaningful exploration.
- High-quality language-learning content.

The target is not photorealism.

The target is a polished, commercially presentable game with a consistent artistic identity.

Use original designs and appropriately licensed assets.

Do not copy copyrighted characters, artwork, maps or proprietary assets from other games.

---

# 5. Non-negotiable architectural constraints

Preserve:

- Phaser.
- TypeScript.
- Existing 2.5D projection.
- Existing dynamic entity runtime.
- Existing collision and pathfinding foundations.
- Inventory Engine.
- Event Bus.
- Event Engine.
- Procedural Quest Engine.
- Learning content.
- SRS.
- Player progress.
- Worker and D1 infrastructure.
- Offline capabilities.
- Existing experience isolation.

Improve these systems when necessary, but do not introduce competing implementations.

No mandatory Generative AI API calls during gameplay.

AI-assisted asset production during development is permitted, provided the resulting assets are original or appropriately licensed and pass visual verification.

Prefer offline asset production followed by optimized 2D sprite rendering in Phaser.

A full 3D runtime migration is not authorized by this assignment.

---

# 6. POLISH00 – Actual Gameplay and Visual Audit

Inspect the latest source and play the current 2.5D market in a real browser.

Review the relevant files, including:

- `apps/web/src/scene.ts`
- `apps/web/src/chibi-walk.ts`
- `apps/web/src/chibi-art.ts`
- `apps/web/src/npc-walk-art.ts`
- `apps/web/src/layered-market.ts`
- `apps/web/src/market-navigation.ts`
- `apps/web/src/world-art-registry.ts`
- `content/worlds/beijing/market.json`
- Existing character sprite atlases.
- Existing environment assets.
- Runtime entity rendering.
- Current UX and RPG documentation.

Verify paths and implementation against the latest `main`.

The previous source review identified:

- Market dimensions of 15 × 12 world units.
- Four animation frames per supported player direction.
- Front and back character artwork with horizontal reflection.
- Movement speed approximately 5.2 world units per second.
- Animation frame advancement based on approximately 0.42 world units of travel.
- Player walking animation dependent on supported avatar types and available textures.
- Reduced-motion behavior that can use idle poses.

These are historical observations and must be reverified.

## Required investigation

Determine the actual causes of player foot sliding.

Inspect:

- Whether the walking atlas is successfully loaded.
- Whether the expected animation frames are selected.
- Whether frame metadata matches the texture.
- Whether frames contain sufficiently different walking poses.
- Whether the current avatar supports the walking atlas.
- Whether the runtime silently falls back to idle artwork.
- Whether reduced-motion settings affect the observed behavior.
- Whether player movement speed matches apparent stride length.
- Whether sprite origins and scale change between frames.
- Whether screen-space projection changes apparent movement speed.
- Whether diagonal movement is visually consistent.
- Whether camera smoothing exaggerates apparent sliding.
- Whether animation resets occur unexpectedly.
- Differences between NPC locomotion and player locomotion.

Do not assume the cause before reproducing and investigating it.

Capture actual gameplay evidence before making changes.

Create:

`docs/polish/BASELINE_AUDIT.md`

---

# 7. POLISH01 – Premium Art Direction and Visual Design System

Establish a complete and consistent art direction.

Target style:

**Premium Cozy 3D Chibi RPG**

Required characteristics:

- Stylized 3D-looking objects.
- Rounded and carefully designed forms.
- Detailed but readable textures.
- Soft ambient shadows.
- Consistent material treatment.
- Believable object proportions.
- Modern chibi character proportions.
- Natural color palettes.
- Warm travel-adventure atmosphere.
- Strong regional architecture and cultural details.
- Consistent elevated three-quarter perspective.

Avoid:

- Flat vector prototype artwork.
- Generic geometric objects.
- Untextured boxes.
- Emoji sprites.
- Excessively simple low-poly assets.
- Inconsistent outlines.
- Inconsistent lighting directions.
- Mixed visual styles.
- Randomly generated objects without artistic consistency.

Use the quality of the existing detailed traveler artwork as a reference when defining environment quality.

If character assets must be redesigned, preserve their recognizable identity and migrate them consistently.

## Establish design specifications

Document:

- Projection and camera angle.
- Character proportions.
- World-unit scale.
- Character height.
- Door height.
- Stall height.
- Table height.
- Object proportions.
- Sprite resolution.
- Texture density.
- Material treatment.
- Shadow direction.
- Lighting direction.
- Color palette.
- Level of detail.
- Asset transparency.
- Sprite anchors.
- Collision footprints.
- Occlusion behavior.

Produce a representative visual reference scene containing:

- One traveler.
- One merchant.
- One market stall.
- Fruit and vegetable displays.
- A traditional Beijing shopfront.
- A paved walkway.
- A tree.
- A lantern.
- Chinese signage.

Use this scene to establish the quality bar for all subsequent assets.

Concept artwork alone does not count as completed implementation.

---

# 8. POLISH02 – Complete Market Level Design Redesign

Redesign the market as a believable functional location.

Do not simply reposition a few existing objects.

Create a complete floor plan before placing artwork.

## Layout principles

The market must include:

- A clear main entrance.
- Connected main and secondary aisles.
- Logical stall rows.
- Cross-aisles.
- Fruit section.
- Vegetable section.
- Green vegetable section.
- Dry-goods section.
- Aromatics and seasoning section.
- Seasonal fruit section.
- Weighing station.
- Packaging station.
- Tasting area.
- Storage areas.
- Appropriate staff positions.
- Customer waiting areas.
- Decorative spaces.
- Natural boundaries.
- Connections to existing neighboring maps.

Keep all six existing product groups required by procedural order quests.

Distribute gameplay across the entire market.

Do not concentrate all interactive objects in the center.

Do not create large meaningless empty areas.

Use purposeful negative space for navigation, composition and readability.

## Suggested map size

Investigate expanding the market from approximately 15 × 12 world units toward approximately 28 × 24 units.

This is a design starting point, not a mandatory fixed dimension.

Select the final dimensions based on:

- Character proportions.
- Stall dimensions.
- Camera viewport.
- Walking speed.
- Interaction distance.
- Mobile readability.
- Gameplay pacing.
- Actual traversal experience.

Do not simply scale up the old map.

The player should gradually discover different market sections as the camera follows them.

Avoid forcing unnecessarily long walks merely to make the map appear large.

## Functional placement rules

- Merchants must stand behind or beside their stalls.
- Produce must be displayed on counters, shelves, baskets or crates.
- Boxes and supplies must be placed near storage or working areas.
- Scales must be near appropriate sellers.
- Packaging equipment must be placed in a believable service area.
- Walkways must remain clear.
- Entrances must connect naturally to paths.
- Decorative objects must not obstruct important navigation.
- NPCs must have enough room to move.
- Event objects must spawn at appropriate reachable positions.

## Compatibility

Preserve existing stable entity IDs where possible.

Update:

- Navigation geometry.
- Collision footprints.
- Interaction anchors.
- Spawn positions.
- NPC positions.
- Portal positions.
- Event spawn locations.
- Quest objectives.
- Minimap geometry.

Implement save migration or safe position recovery when older saved positions become invalid.

Preserve the player's learning, inventory, quest and story progress.

## Acceptance criteria

The market resembles a real place with functional sections rather than a collection of scattered objects.

All required learning and quest targets remain reachable.

---

# 9. POLISH03 – Production-quality Environment Asset Pipeline

Establish a reusable asset production pipeline.

Do not continue relying on simple hand-drawn vector placeholders for important environmental objects.

Evaluate offline production methods:

- Stylized 3D modeling.
- Blender-based asset creation where available.
- Reusable procedural 3D models.
- Original hand-painted sprites.
- AI-assisted asset generation with appropriate consistency controls.
- Rendering 3D assets into transparent 2D sprites.
- Texture atlases.

Choose the approach that delivers consistent high-quality results within available tools and resources.

Do not falsely claim Blender, rigging or asset-generation capabilities if the execution environment does not support them.

Document actual tools and production limitations.

## Initial market asset collection

Create or improve:

### Market stalls

- Fruit stall.
- Vegetable stall.
- Dry-goods stall.
- Seasoning stall.
- Seasonal fruit stall.
- Tasting stall.
- Packaging counter.

### Merchandise

- Apples.
- Bananas.
- Oranges.
- Grapes.
- Pears.
- Mangoes.
- Strawberries.
- Tomatoes.
- Potatoes.
- Carrots.
- Leafy vegetables.
- Rice.
- Salt.
- Sugar.
- Garlic.
- Ginger.
- Scallions.
- Appropriate additional goods.

### Equipment

- Wooden crates.
- Woven baskets.
- Shelves.
- Electronic scales.
- Traditional scales where appropriate.
- Cash registers.
- Paper bags.
- Storage sacks.
- Packaging tables.
- Stools.
- Carts.
- Storage racks.

Assets should have recognizable forms and appropriate materials.

Where several products share a display, preserve their distinguishability for language-learning purposes.

Do not represent substantially different learning objects with indistinguishable generic shapes.

## Asset metadata

Every production asset should have appropriate:

- Stable identifier.
- Texture reference.
- Category.
- Dimensions.
- World scale.
- Sprite origin.
- Ground contact point.
- Collision footprint.
- Interaction anchors.
- Occlusion properties.
- Material or lighting specification.
- Source and licensing information.

Reuse the existing asset registry rather than creating an incompatible duplicate.

---

# 10. POLISH04 – Architecture, Landscape and World Boundaries

Remove the visual impression of a floating board surrounded by empty space.

The market must visually belong to Beijing.

Add appropriate:

- Traditional and modern shopfronts.
- Chinese roof tiles.
- Decorative awnings.
- Brick and stone walls.
- Wooden doors.
- Chinese signs.
- Red lanterns.
- Trees.
- Potted plants.
- Streetlights.
- Benches.
- Bicycles.
- Delivery carts.
- Storage structures.
- Entrance gates.
- Adjacent street segments.

Use culturally appropriate details.

Chinese signs must contain meaningful, correct text rather than random pseudo-Chinese characters.

Environment boundaries should appear natural:

- Buildings.
- Walls.
- Fences.
- Vegetation.
- Street connections.
- Adjacent distant scenery.

Do not create invisible walls across visibly accessible paths without appropriate visual explanation.

Distant scenery may use layered artwork, provided it does not replace explorable gameplay geometry.

Use occlusion and foreground cutaways where necessary.

## Acceptance criteria

The market no longer looks like an isolated testing platform.

Players can recognize the location as a believable Chinese neighborhood market.

---

# 11. POLISH05 – Unified Character Rig and Animation Asset Pipeline

Investigate a reusable character production system.

Preferred direction:

Create consistent rigged 3D chibi characters offline and render their animation into optimized 2D sprite atlases.

The runtime remains Phaser.

If rigged model production is not available, implement a verified high-quality sprite-based alternative and document the limitation.

## Character consistency

Preserve recognizable:

- Face.
- Hair.
- Clothing.
- Accessories.
- Backpack.
- Body proportions.
- Character height.
- Lighting direction.

Avoid generating each animation frame independently when that causes changes in facial features, clothing, body proportions or camera angle.

## Required animation states

- Idle.
- Walk.
- Turn.
- Start walking.
- Stop walking.
- Interact.

Additional states may include:

- Wave.
- Pick up item.
- Give item.
- Surprise.
- Happiness.
- Concern.

Prioritize locomotion quality before expanding expressive animations.

## Walking directions

Target eight visually correct directional walking sequences:

- North.
- Northeast.
- East.
- Southeast.
- South.
- Southwest.
- West.
- Northwest.

Directions must correspond to the actual projected movement direction.

Mirroring is acceptable where visually appropriate, but must not produce incorrect body orientation, accessory placement or lighting.

## Walk cycle

Target approximately 8–12 meaningful frames per direction, or an equivalent smooth rig-driven animation.

Frames must include recognizable gait phases:

- Contact.
- Down.
- Passing.
- Up.
- Opposite contact.

Requirements:

- Alternating left and right foot movement.
- Natural arm movement.
- Appropriate body weight transfer.
- Subtle torso movement.
- Natural head stability.
- Optional subtle hair, clothing and backpack movement.
- Consistent ground contact.
- Consistent character scale.
- Consistent anchors.

Do not artificially inflate frame counts with nearly identical images.

---

# 12. POLISH06 – Fix Player Foot Sliding and Locomotion

This is a P0 user-reported gameplay defect.

The player must visibly walk instead of appearing to glide across the floor.

## Unified locomotion architecture

Where practical, make both player and NPC movement use a shared locomotion controller.

Support:

- Idle state.
- Walking state.
- Starting.
- Stopping.
- Turning.
- Movement direction.
- Actual movement velocity.
- Animation phase.
- Stride length.
- Playback speed.
- Frame selection.
- Foot-ground contact.
- Reduced-motion accessibility.

Do not blindly copy the NPC implementation without understanding why its visual behavior differs.

## Distance synchronization

Drive animation from actual movement after collision resolution.

Do not advance the walking cycle merely because a movement key is pressed while the character is blocked.

Calibrate animation speed and movement speed against the visual stride length.

Account for projected screen-space movement and different directions.

The planted foot should remain approximately stationary relative to the ground during its contact phase.

Use appropriate foot-contact metadata or a measured equivalent.

Prevent:

- Foot skating.
- Moonwalking.
- Excessive body sliding.
- Wrong facing direction.
- Animation playing while stationary.
- Frozen idle pose during normal movement.
- Animation resetting at every path waypoint.
- Sudden changes in sprite scale.
- Sudden changes in sprite origin.
- Unnatural movement speed.
- Excessive bobbing or rotation.
- Camera movement masking animation defects.

## Movement methods

Test:

- Click-to-move.
- WASD.
- Arrow keys.
- Touch controls.
- Joystick where supported.
- Automatic movement toward an interaction target.
- Navigation around obstacles.
- Direction changes.
- Short movements.
- Long movements.
- Movement interruptions.
- NPC movement.

## Runtime diagnostics

Provide development-only diagnostics for:

- Active character texture.
- Current animation.
- Current animation frame.
- Facing direction.
- Movement speed.
- Distance traveled.
- Animation phase.
- Idle fallback.
- Reduced-motion status.

Make asset-loading failures and unexpected idle fallbacks observable.

Do not silently report successful animation when the runtime is displaying static artwork.

## Acceptance criteria

Record continuous gameplay videos showing the player walking naturally in multiple directions.

Verify the actual visible animation rather than only checking whether a frame identifier changes.

The user-reported sliding behavior must be demonstrably resolved.

---

# 13. POLISH07 – NPC Placement, Character Variety and Believable Activities

Improve NPC presentation without prematurely duplicating the future RPG NPC simulation roadmap.

NPCs must appear to belong to their environment.

Examples:

- Fruit merchant behind the fruit counter.
- Vegetable seller arranging produce.
- Customer examining products.
- Market worker near packaging tables.
- Delivery worker near storage.
- Visitor walking along the main aisle.

Add visually distinct occupational appearances.

Preserve existing NPC IDs, quest identities and dialogue references.

Use existing NPC behavior systems where available.

Implement only the demonstration activities needed for the polished market.

Do not build an unnecessary competing NPC Behavior Engine.

Prepare the environment and animation system for the remaining RPG06–RPG08 phases.

---

# 14. POLISH08 – Lighting, Shadows and Environmental Polish

Implement a coherent lighting and shadow system.

Use:

- Consistent lighting direction.
- Soft contact shadows.
- Appropriate ambient shading.
- Grounded character shadows.
- Grounded object shadows.
- Material highlights.
- Subtle environmental depth.
- Appropriate color grading.

Improve pavement and terrain:

- Natural stone paving.
- Appropriate texture variation.
- Believable tile scale.
- Surface transitions.
- Subtle imperfections.
- Reduced repetitive patterns.

Avoid:

- Excessively flat colors.
- Visually harsh checkerboard patterns.
- Oversaturated colors.
- Inconsistent shadow direction.
- Floating objects.
- Excessively dark interiors.
- Strong blur.
- Excessive post-processing.

Optional environmental polish:

- Gently moving lanterns.
- Subtle foliage motion.
- Appropriate ambient market sounds.
- Small decorative effects.

Respect reduced-motion preferences.

Do not implement full day/night or weather simulation prematurely if those systems belong to the paused RPG roadmap.

Prepare reusable visual interfaces for future integration.

---

# 15. POLISH09 – Immersive Interaction and Game-first UI

Improve the interaction experience alongside visual quality.

The player should learn from objects in the world rather than repeatedly opening large educational modals.

## Vocabulary interaction

For ordinary vocabulary discovery, provide a compact contextual panel showing:

- Object name.
- Target-language word.
- Pronunciation.
- Vietnamese meaning.
- Audio playback.
- A natural example sentence.
- Save-word action.
- Optional learning details.

Example:

苹果  
píngguǒ  
Quả táo

我想买两个苹果。  
Tôi muốn mua hai quả táo.

The player should still be able to see the surrounding environment.

Detailed learning panels may be opened on demand.

## NPC conversation

Prefer a game-style dialogue panel near the bottom of the screen.

Support:

- NPC identity.
- Portrait where appropriate.
- Target-language dialogue.
- Optional pronunciation.
- Optional translation.
- Response choices.
- Audio playback.
- Feedback.

Do not remove existing branching dialogue or grading capabilities.

## HUD

Improve:

- World visibility.
- Interaction prompts.
- Compact quest tracking.
- Spatial minimap.
- Inventory access.
- Learning journal.
- Touch controls.
- Full-screen mode.

The minimap should reflect actual physical geometry rather than only displaying disconnected dots.

Reduce unnecessary persistent interaction markers.

Preserve discoverability and accessibility.

## Mobile

Ensure compact panels do not cover the entire playable area unnecessarily.

Test portrait and landscape viewports where supported.

Maintain appropriate touch target sizes and readable typography.

Large interfaces remain acceptable for formal assessments and detailed learning activities.

---

# 16. POLISH10 – Market Quality Acceptance

Conduct a comprehensive market acceptance review.

Do not consider this phase completed merely because all automated tests pass.

## Artistic acceptance

Verify:

- The environment looks polished.
- Environment and characters use a consistent art style.
- The market has a recognizable Beijing identity.
- Assets are sufficiently detailed.
- Lighting is coherent.
- Shadows are consistent.
- Character and object proportions are believable.
- The market does not resemble a prototype board.
- The surrounding environment has natural boundaries.

## Level design acceptance

Verify:

- Objects are distributed logically.
- Market sections have clear purposes.
- Merchants occupy reasonable positions.
- Goods are displayed appropriately.
- Walkways remain navigable.
- Players can discover different areas.
- Camera movement reveals new content.
- Existing portals remain reachable.
- The map does not contain excessive meaningless empty space.

## Animation acceptance

Verify:

- The player visibly walks.
- NPCs visibly walk.
- Left and right feet alternate naturally.
- Movement direction matches the animation.
- Foot sliding is minimized.
- Characters stop naturally.
- Direction changes are coherent.
- No unexpected static-sprite fallback occurs.
- Animation speed matches travel speed.
- Reduced-motion settings remain functional.

## Gameplay acceptance

Verify:

- Existing learning objects.
- Existing inventory.
- Item pickup.
- Item transfer.
- Purchase quests.
- Procedural order quests.
- Lost-item quests.
- Delivery quests.
- Dynamic events.
- NPC interactions.
- Save and restore.
- Existing player progress.
- Map transitions.
- Existing 135 generated order variants and any variants added since the last review.

Use the latest catalog, not an outdated hardcoded count.

## Evidence requirements

Produce actual:

- Desktop screenshots.
- Mobile viewport screenshots.
- Continuous desktop gameplay video.
- Continuous mobile viewport gameplay video.
- Before-and-after comparison.
- Navigation demonstrations.
- Close-up animation demonstrations.
- Quest completion evidence.
- Performance measurements.

Where possible, capture 15–30 seconds or longer of continuous locomotion covering different directions, obstacles and transitions.

Do not use concept art as implementation evidence.

Do not claim real mobile hardware testing when only viewport emulation was performed.

If video recording is unavailable, document the limitation and provide the strongest available continuous visual evidence. Do not falsely declare video-based acceptance completed.

---

# 17. Asset quality verification process

For every significant asset collection:

1. Create or obtain appropriately licensed source assets.
2. Check visual consistency.
3. Check camera perspective.
4. Check object proportions.
5. Check lighting direction.
6. Check ground contact.
7. Check transparency.
8. Check sprite edges.
9. Check scale.
10. Render the assets inside the actual game.
11. Inspect the result in a real browser.
12. Correct visual defects.
13. Optimize file size.
14. Document asset provenance and licensing.

Do not judge assets only as standalone images.

An asset must look appropriate when placed next to the player, NPCs and other environment objects.

Create reusable art production guidelines so future maps can achieve the same visual quality.

---

# 18. Performance and technical requirements

Preserve reasonable browser performance.

Use where appropriate:

- Texture atlases.
- WebP or other suitable compressed formats.
- Lazy asset loading.
- Texture reuse.
- Scene-specific asset bundles.
- Viewport culling.
- Efficient depth sorting.
- Bounded animation workloads.
- Scene cleanup.
- Offline caching.

Target:

- Smooth desktop gameplay.
- Approximately 60 FPS on a documented capable reference device.
- Stable mobile gameplay targeting at least 30 FPS on documented supported hardware.
- Responsive input.
- Reasonable loading time.
- No significant memory growth during repeated map transitions.

Measure actual performance.

Do not confuse browser requestAnimationFrame callback frequency with actual rendering performance.

Do not reduce art quality unnecessarily before measuring the real bottleneck.

Do not introduce a runtime 3D engine merely to render pre-produced 3D-looking assets.

---

# 19. Existing educational requirements

Preserve all existing language-learning requirements.

All questions, answers, instructions and explanations must be:

- Grammatically correct.
- Natural.
- Contextually appropriate.
- Easy to understand.
- Clearly written.
- Appropriate for the learning level.

Vietnamese content must use well-formed sentences with subjects and predicates where natural.

Chinese content must use appropriate Simplified Chinese, pinyin, tones, measure words, grammar and natural expressions.

English content must respect the appropriate locale.

Do not introduce incorrect Chinese signage or decorative pseudo-language.

Preserve the previous decision to remove the Language Quality Gate as a CI-blocking mechanism.

Maintain appropriate educational review and correctness testing without silently restoring the removed gate.

---

# 20. Mandatory Git and autonomous execution workflow

For every batch:

1. Fetch the latest remote repository state.
2. Verify previous required batches are merged.
3. Update local `main` from `origin/main`.
4. Create a new branch directly from the latest `main`.
5. Implement the scoped batch.
6. Run relevant local tests.
7. Perform visual browser verification.
8. Update documentation.
9. Commit changes.
10. Push the branch.
11. Open a pull request targeting `main`.
12. Resolve identified defects.
13. Merge the PR into `main` when local verification passes and repository permissions allow.
14. Verify the merged result.
15. Record the next action.
16. Immediately begin the next eligible batch.

Branch naming examples:

- `feature/polish00-visual-audit`
- `feature/polish01-art-direction`
- `feature/polish02-market-layout`
- `feature/polish03-environment-assets`
- `feature/polish05-character-animation`
- `feature/polish06-locomotion-fix`

For smaller batches:

`feature/polishXX-bYY-short-description`

Every implementation branch must originate directly from the latest `main`.

Every PR must target `main`.

Do not create feature-to-feature PRs.

Do not force-push, rewrite shared history or bypass repository protection.

Do not stop after completing the first batch.

Continue continuously from batch to batch.

## GitHub Actions billing limit

The user has previously confirmed the GitHub Actions billing limitation.

Therefore:

- Do not wait indefinitely for CI.
- Do not repeatedly rerun failed billing-limited workflows.
- Preserve existing CI configuration.
- Use comprehensive local verification.
- Record actual local test results.
- Merge when permitted by repository rules.
- Do not bypass branch protection.

Do not automatically deploy production infrastructure without authorization.

If production deploys automatically from `main`, record the actual deployed revision when it can be verified.

---

# 21. Mandatory documentation

Create or reconcile:

- `docs/polish/MASTER_PLAN.md`
- `docs/polish/ROADMAP.md`
- `docs/polish/PROGRESS.md`
- `docs/polish/NEXT_ACTION.md`
- `docs/polish/BASELINE_AUDIT.md`
- `docs/polish/ART_DIRECTION.md`
- `docs/polish/ASSET_PIPELINE.md`
- `docs/polish/ASSET_CATALOG.md`
- `docs/polish/MARKET_LEVEL_DESIGN.md`
- `docs/polish/CHARACTER_ANIMATION.md`
- `docs/polish/LOCOMOTION_DESIGN.md`
- `docs/polish/VISUAL_ACCEPTANCE.md`
- `docs/polish/PERFORMANCE_REPORT.md`
- `docs/polish/KNOWN_ISSUES.md`
- `docs/polish/DECISIONS.md`

Maintain individual phase documentation under:

`docs/phases/polishXX/`

Update relevant existing documentation:

- `README.md`
- `ROADMAP.md`
- `PROGRESS.md`
- `docs/ux/MASTER_PLAN.md`
- `docs/ux/ROADMAP.md`
- `docs/ux/PROGRESS.md`
- `docs/ux/NEXT_ACTION.md`
- `docs/rpg/ROADMAP.md`
- `docs/rpg/PROGRESS.md`
- `docs/rpg/NEXT_ACTION.md`

Record the exact paused UX and RPG checkpoints.

For every batch document:

- Implementation scope.
- Branch.
- Commit.
- Pull request.
- Merge status.
- Actual test results.
- Actual visual evidence.
- Known limitations.
- Remaining work.
- Next batch.

Keep progress documents consistent with actual GitHub state.

Do not fabricate completed work, test results, screenshots, videos or performance measurements.

---

# 22. Critical quality gate

Before expanding the polished style to the remaining maps, the market must satisfy both technical and visual acceptance.

The following are not sufficient reasons to mark the market complete:

- All unit tests pass.
- The renderer supports depth sorting.
- The camera moves on both axes.
- Animation frame identifiers change.
- Asset files exist.
- The map contains more objects.
- The map is larger.
- The documentation says the phase is completed.

The actual product must look and feel good.

Specifically:

- A walking animation must visibly look like walking.
- A market must look and function like a market.
- A hotel must look and function like a hotel.
- A street must look and function like a street.
- Objects must appear where people would naturally place them.
- The visual quality must be consistent across the complete scene.

If a visual requirement cannot be achieved with available tools, document the limitation and investigate alternatives.

Do not silently lower the quality standard and declare success.

---

# 23. Resume existing roadmaps

After POLISH00–POLISH10 are genuinely completed:

1. Record the final polished market standard.
2. Reconcile all documentation.
3. Resume the UX roadmap from its recorded checkpoint.
4. Apply the proven asset pipeline, layout rules and locomotion system to subsequent maps.
5. Complete remaining UX requirements.
6. Resume the RPG roadmap from its existing checkpoint.
7. Continue RPG implementation batch by batch.

Do not repeat already completed batches.

The polished market becomes the reference implementation for the other Beijing locations and future language experiences.

---

# 24. Final product vision

LingoTrip must become a game that players want to explore even before they begin learning.

The world must be beautiful enough to create curiosity.

The environment must be believable enough to support immersion.

Movement must be natural enough that players feel they are controlling a character, not dragging an image across the screen.

Language learning must become part of that adventure.

The final result should feel like a polished travel RPG, not a technical demo, a collection of educational buttons or a prototype board.

**Beautiful world. Natural movement. Believable spaces. Meaningful interaction. Real language learning.**

---

# 25. Start immediately

Inspect the latest `main` and active branches.

Safely complete the current eligible UX batch.

Record the UX and RPG continuation checkpoints.

Create the POLISH00 branch directly from the latest `main`.

Reproduce the reported visual and animation problems in a real browser.

Establish the baseline evidence.

Implement POLISH00–POLISH10 continuously.

Update documentation in every batch.

Run local tests and visual verification.

Merge each completed batch into `main` when permitted.

After satisfying the market quality standard, resume the existing UX and RPG roadmaps.

Do not return only a plan.

Begin implementation immediately.
