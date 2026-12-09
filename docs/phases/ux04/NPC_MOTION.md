# UX04-B03 — Market attendant animation

- Feature branch `feature/ux04-b03-market-npc-motion` based on `5213338fdac10fad2a48f1661599b16c7cc60981` (PR #76).
- Existing NPC routine stays authoritative. Lâm An's displacement drives front/rear walk frames, mirrored when needed. Stationary phases, conversation, reduced-motion mode and absent textures use the existing idle art.
- Sprite depth, position, badge, click bounds and ground shadow are kept together. Only this NPC in the opt-in market uses the additional atlas; legacy maps and data formats remain unchanged.
- Original 768 × 512 transparent WebP (about 60 KiB), generated in development using Lâm An's own character reference, consistent navy clothing and tablet, two directions with four walk phases each. No external runtime AI or third-party art bundle.
- Remaining: explicit interaction-specific NPC gestures and market-wide validation, not a reimplementation of the NPC system.
- Actual gameplay: [desktop](evidence/desktop-attendant.jpg), [375px emulated](evidence/375-attendant.jpg). Four focused browser tests PASS for schedule, displacement, sprite frames, idle, reduced motion and opening the attendant's dialogue. Physical devices not tested.
- The atten­dant still shares the legacy visual identity with some other NPCs; unique occupational models remain an art-expansion task.
