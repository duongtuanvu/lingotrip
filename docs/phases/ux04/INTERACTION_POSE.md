# UX04-B04 — Grounded greeting interaction

- Base `63363f6a6e0e3267e0e408a0cb31d19145f31572` and branch `feature/ux04-b04-grounded-interaction`.
- A successful, in-range conversation with Lâm An starts one short three-frame greeting in the layered market. Feet stay at the authoritative world point; no extra pop-up. Cancel when the conversation closes, the view is hidden or reduced motion is enabled. The dialogue opens immediately and remains independent of the sprite.
- Uses an original transparent 600 × 300 WebP (about 32 KiB) derived during development from the current Lâm An character reference. Design brief: navy outfit and tablet unchanged, feet aligned, lift/wave/lower right hand. No runtime AI or extra permissions.
- Existing NPC walk/schedule, legacy maps, resource ownership, quest state, and save formats are unchanged.
- Only the pilot NPC has a dedicated greeting. This is not a universal interaction animation library or UX05 acceptance.
- The early capture showed the full backdrop and central modal completely hiding the gesture. The pilot conversation now uses a compact native dialog at the bottom with a lightly dimmed, unblurred world. Native focus, close and Escape still use the existing dialog. Scope is Lâm An on the opt-in market only.
- Actual gameplay: [desktop](evidence/desktop-greeting.jpg) and [375px emulated](evidence/375-greeting.jpg). The four focused Chromium cases passed, including hand pose, no movement while speaking, and no greeting animation when reduced motion is active. Physical mobile not verified.
- Full local verification PASS: lint, format, content validation, typechecked build, 138 unit, 110 Chromium browser, 124 Worker browser, Wrangler dry-run and local D1 integration. CI was not used (billing restriction).
