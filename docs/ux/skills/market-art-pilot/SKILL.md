---
name: market-art-pilot
description: Pilot and visually verify a focused LingoTrip Phaser 2.5D lighting or readability change.
---

# LingoTrip market art pilot

Use when improving light, silhouettes or visual hierarchy in the playable market. Start with one aisle and the existing art direction. Keep projection, interaction anchors, walkability and save IDs unchanged.

1. Pick a fixed camera location and player pose. Save a baseline screenshot at 1280px and 375px.
2. Separate accents from structural art. Use warmer reflected light on the walkable floor and restrained contact shadows at objects' feet. Keep labels, walking routes and main interactions readable.
3. The game uses Phaser Canvas. Prefer one small baked layer below characters over shader passes, filters or continuous effects. Build it once, clean it on scene shutdown, and do not fetch new assets or call an AI API from gameplay.
4. Keep experiments behind a flag. Compare the same viewport, browser, route, save and quality setting before and after. Verify clicks and touch, a real quest, legacy behavior, and no new external requests.
5. Record frame times, renderer, environment and limits. Emulated mobile and headless frame timings do not prove physical-device performance. Do not turn on a new visual style by default until it is reviewed.

References: [MiniMax frontend-dev](https://github.com/MiniMax-AI/skills/tree/main/skills/frontend-dev) for visual hierarchy and measured motion; [MiniMax shader-dev](https://github.com/MiniMax-AI/skills/tree/main/skills/shader-dev) for soft lighting concepts. This playbook is project-specific and does not install or execute either upstream skill.

## Contact pass

If a prop appears to float, inspect the original sprite on a plain background before adding light. Identify each floor-bearing foot or basket rim, and record its normalized position for that specific texture. Use that asset's floor pivot for placement and draw dense contact under each foot with a softer footprint around them. Do not shift a prop's world position or collider to correct its art. Examine a close crop before/after as well as the entire real scene. If the asset changes, re-check its contact coordinates and distinguish skirting or the tabletop from actual supports.

For characters, compare standing and walking frames, including mirrored frames. Ground the pivot at the lowest valid shoe pixels; let a lifted foot leave the contact band. Reuse small contact shadows, keep an unobtrusive ambient shadow and avoid changing speed, collision or animation timing to hide an art issue.
