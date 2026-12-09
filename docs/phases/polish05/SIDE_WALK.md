# POLISH05-B01 · Female side-walk pilot

Opt in with `/?layered=market&marketLayout=polish&walkLab=side`. Fixed-alignment original character atlas (384 × 352, 60,614 bytes). The pilot plays the eight side poses from traveled distance when the viewport displacement is horizontal. On clear ground, the opted-in pointer path follows a tested straight segment; collisions still run in the existing engine. If segment samples are blocked, fall back to the original grid route. Front, rear and diagonal poses remain the older ones. Reduced-motion keeps still poses, and default gameplay does not choose the new atlas.

Actual Chromium screenshots: [desktop side pose](evidence/desktop-side-walk.jpg), [375px side pose](evidence/375-side-walk.jpg). Playback behavior is checked by recording the frame and facing sequence after real click/touch input in each direction, not inferred from these stills. No claim of eight directions, no physical iPhone run, and no claim that the player's visible foot no longer slips. The male atlas remains a separate next batch.

PASS: clean build/lint/format, 154 Node tests and 14 Chromium desktop/emulated 375px cases.
