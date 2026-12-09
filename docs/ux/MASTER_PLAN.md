# Immersive World Design · UX00–UX09

> **SUPERSEDED — Hồ sơ lịch sử.** Chỉ dẫn bên dưới không còn điều phối công việc. Xem [Next Action chính thức](../NEXT_ACTION.md) cho trạng thái hiện tại.

Priority: move LingoTrip from authored panoramas with overlay targets to a playable 2.5D world built from geometry, independently rendered layers and real objects. Use React, TypeScript and Phaser; retain Cloudflare Worker/D1, PWA, local-first saves and zero runtime LLM calls.

## Constraints
- Keep current assets/renderer as legacy fallback until each migrated map passes the same gameplay tests.
- Preserve entity and portal IDs, vocabulary, conversation, grading, SRS, player, inventory, event and quest saves. Layout changes require a documented safe spawn/position migration, not a data reset.
- Beijing market first, then interiors and HUD, then controlled map-by-map migration. A screenshot or mockup never passes a playable phase.
- Branch each batch from verified main, PR into main after local checks, keep workflows intact, no branch-protection workaround or production deployment.
- RPG is paused at RPG06-B02; do not add RPG content until UX acceptance. See [RPG checkpoint](../rpg/NEXT_ACTION.md).

[Roadmap](ROADMAP.md) · [Progress](PROGRESS.md) · [Next action](NEXT_ACTION.md) · [Baseline](BASELINE_AUDIT.md)
