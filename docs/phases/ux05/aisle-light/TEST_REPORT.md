# Preview: soft daylight at the Beijing fruit aisle

Try on the preview build with `/?layered=market&marketLayout=polish&marketLight=aisle`. Remove only `marketLight=aisle` for the baseline. The rest of the game, including the default legacy map, is unchanged.

This is one static, locally painted 452 × 288 RGBA Canvas texture (about 0.50 MiB of uncompressed texels, not measured process memory). The warm floor reflection helps focus attention on the fruit stand while soft shadows ground the stand and sign. It sits above the floor seams and below props. No shader pass, per-frame animation, network asset, hit target or provider credential. Shutdown removes the texture. No map, save, NPC, portal or quest definition changed.

## Test evidence

- PASS: TypeScript, production build, lint and 166 Node tests. Changed source and tests formatted with Prettier.
- PASS: Desktop Chromium 1280 × 720 and Chromium mobile emulation 375 × 812 verify the same position and click/touch route, shadow tracking and the lost-bag pickup → reload → handoff → one reward flow. The lost-bag flow was repeated with the new lighting enabled. Six benchmark loads per viewport; default layered mode ignores the experimental flag.
- Before/after screenshots were captured from live gameplay at the same camera and spawn for each viewport. This is not production or physical-mobile evidence.

## Local frame timing

Chromium headless x86-64 sandbox (AMD EPYC 9V74), Phaser Canvas, device pixel ratio 1, reduced motion, stationary at a fixed camera. Three 2.2s samples per mode interleaved before/after. For each mode, report the median of the three per-run FPS and p95 interval values measured with `requestAnimationFrame`.

| Viewport | Baseline FPS | Preview FPS | Baseline → preview p95 |
| --- | ---: | ---: | ---: |
| Desktop 1280px | 57.30 | 57.75 | 16.8 → 16.8 ms |
| Mobile emulated 375px | 59.55 | 58.18 | 16.7 → 16.8 ms |

The desktop difference is within the observed run-to-run spread. Mobile emulation showed a small FPS dip; a short sample does not isolate its cause. This is not a performance guarantee and does not measure walking or real phone frame time. WebKit and physical devices remain unverified. Raw run summaries: [desktop](desktop-frames.json), [mobile](mobile-frames.json).

Keep the flag off by default. After comparing the look, verify continuous walking and an actual mobile device before considering a broader rollout. See the project [art pilot skill](../../../ux/skills/market-art-pilot/SKILL.md).
