# Decisions
- D-01: Keep Phaser Canvas + TypeScript; no full 3D or runtime AI.
- D-02: Geometry authority, independently rendered props, common foot anchors; preserve existing domain engines.
- D-03: Preview/legacy coexistence until each map passes. Do not treat a projection change alone as navigation migration.
- D-04: RPG pause checkpoint is #68. Continue UX from latest main and resume RPG only after UX acceptance. Local tests substitute for waiting on billing-limited Actions; do not alter CI or production.
