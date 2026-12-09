# POLISH08-B01 · Softer, less repetitive stone paving

The expanded market keeps a lighter main aisle, a warmer stall zone and visibly separate service paving. A deterministic two-axis hash replaces the old diagonal repetition, using close tones rather than a high-contrast checkerboard. Every grid joint draws once, including the outer border. The 22 × 17 grid now draws 787 unique joint segments instead of 1,496 stroke segments that counted shared edges twice. This is command geometry, not a claim of GPU efficiency.

Only the expanded market preview is affected. Tile sizes, walkable geometry, collision, camera, shadows and other maps are unchanged. The stone uses the existing Phaser renderer and needs no new texture requests.

Browser comparisons: 375px [before](evidence/375-paving-before.jpg) and [after](evidence/375-paving-after.jpg); desktop [before](evidence/desktop-paving-before.jpg) and [after](evidence/desktop-paving-after.jpg). Both capture the same playable market and camera position.

Local PASS: build, lint, format, 165 Node and 14 Chromium browser cases (portal round trip, perimeter, produce sign and vendor, and straight movement). [Matched short frame-pacing probe](../../polish/PERFORMANCE_REPORT.md) found unchanged median and p95, with more long intervals in the after sample.
