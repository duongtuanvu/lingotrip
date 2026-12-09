# Character animation brief · POLISH05 input

Keep the two travelers recognizable at 375px and standardize original directional frames around a shared ground pivot. Document passing, heel contact and toe-off for left/right steps. Idle and walking must read as distinct at game scale. Include side-facing and diagonal review, consistent height, feet and occlusion. Preserve reduced-motion behavior and do not silently substitute a moving idle for full locomotion.

## POLISH05-B01 side-walk pipeline

Match existing character artwork with one consistent source sheet, not separately generated unrelated character stills. Preserve the same pixel crop and scale in every cell. The first side sheet is 4 × 2 × 96 × 176, fixed baseline at 97.7% of each cell, eight distinct rightward poses. Mirror horizontally when actual projected movement is leftward. Store re-packed offline WebP and fixed frame metadata, validate file dimensions on load. Default, classic avatars, vertical or diagonal motion and missing-asset paths retain existing rendering. Verification covers animation phase changes and direction in real motion, not a quantitative planted-foot analysis.
