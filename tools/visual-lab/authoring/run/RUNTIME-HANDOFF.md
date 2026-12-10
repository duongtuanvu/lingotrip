# D04 walk/run comparison, isolated #237 Lab

Use **`?park-study=1&run-study=1`**, then **Quanh đây → Đi bộ trên đoạn thử** or **Chạy trên đoạn thử**. The lane only mounts for the flagged Premium Park; no movement or textures are changed elsewhere, and Park alone doesn't request the new atlas. Amber dash and circles mark existing paving, not duplicate geometry or game levels.

Normal Lab pathfinding brings the player to exact legal start (7.55,2.30). The fixed course is +v / SW to (7.55,4.86), 2.56 units, with collision preflight and a `move()` check on every rendered timestep. Walk and run use independent authored sprites (normal SW walk atlas and true run atlas), same route and full frame height. Reference paces 1.25 walk vs. 1.28 model m / .572s (~2.24) run; not “speed up walk.” This is not general running, steering, or running AI. Cancel via **Dừng ở vị trí hiện tại**, a floor tap or movement key; no teleport or reposition, current commands cleared. Reduced-motion suppresses the automatic run, including if enabled mid-run; standard walking remains available.

The separate run pack is 50,442 bytes, single 1360×608 WebP of 10 frames. Contact cell uses its original root-relative travel phase; support frames re-anchor at the matching source distance and throw the separate shadow at evaluated sole contact; flight follows live root with a lighter shadow. Only SW (model −Y) is matched; using these frames for arbitrary movements isn't accurate. Current renderer still uses discrete poses, no continuous toe-roll or natural acceleration/braking blend; testing does not certify full visual smoothness on physical hardware.

## Selected files
- `main.ts`, `run-study.ts`, `authoring/run/run-sw-metadata.json` (runtime travel and measured shadow contact)
- `run-study.unit.test.ts`, `run-study.spec.ts`, `playwright.run.config.ts`
- `packs/run-study/{manifest.json,validated.json,textures/adult-run-sw.webp}`
- Optional proof/notes under `authoring/run/`. No edits to other people’s repos, GitHub, public production or Gate.

## Verified on staged #237
- TypeScript, Vite, scoped format check, pack validation and 10/10 Node geometry/model/pack tests pass.
- Chromium 6/6 in 32.1s, desktop and emulated touch 375: complete walk/run on identical reachable endpoints, mid-course sample, real normal stop, cancellation that retains a distinct world point, unflagged absence of asset and reduced-motion nonmovement. Test log `run-browser.log`.
- Three real gameplay canvas stages per viewport (normal approach, run, stopped), assembled in `browser-run-comparison.jpg`; mobile uses a crop of empty canvas margins, not a mockup. Static samples plus measured feet/model checks do not prove smooth continuous animation. Real mobile/Safari not verified.
