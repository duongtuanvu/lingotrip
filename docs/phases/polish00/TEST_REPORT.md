# POLISH00 test evidence

- PASS: local build of main (includes TypeScript, language validation, Vite and offline bundling).
- PASS: Chromium desktop and 375px emulation, 14 focused cases across current player/NPC animations and the new normal/classic/missing-atlas probes. The missing asset was injected locally using a mocked 404, not by changing production.
- PASS: Chrome production guest walked through the existing portals to the preview market and a floor click advanced the avatar's pose and moved it. Production version, WebKit, physical mobile and measured foot-lock quality are not verified.
- No runtime or infrastructure changes; no fresh Worker or D1 suite needed for this evidence-only batch.

Replay: `npm run test:e2e -- tests/e2e/polish00-locomotion.spec.ts tests/e2e/layered-market.spec.ts --grep 'POLISH00|chibi moves|layered attendant'`.
