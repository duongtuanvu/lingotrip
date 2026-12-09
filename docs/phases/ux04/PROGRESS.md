# UX04-B01 — Camera follow and responsive refit

- Base `732aef5c4d663d4677486adc1518d707d1c183de`; branch `feature/ux04-camera-movement`.
- The layered market follows both axes with elapsed-time damping. Near the target the camera settles exactly, avoiding residual subpixel updates. A slow frame does not snap the camera; explicit reduced motion, viewport resize and scene setup do.
- Camera targets remain bounded by the projected market. Refitting changes zoom without moving the player's world position. The legacy renderer and saved state are unchanged.
- Automated coverage: elapsed-time stability, no overshoot, reduced motion, portrait/landscape refit, both axes, and exiting/reentering the market. Mobile viewport is emulated, not a physical device.
- Remaining in UX04: actual directions and walk/idle/interaction poses. No claim that existing front/rear sprites and cosmetic wobble fulfill the animation milestone.
- Resize regression discovered in browser: on a mobile-emulated viewport expanding from 375 to 1280 px, Phaser's canvas could retain the earlier narrow backing dimensions while the surrounding UI expanded. Observe the actual host size in the layered scene and remove the observer on scene shutdown. The browser regression checks backing dimensions as well as zoom and unchanged player position.
- Actual Chromium 140 gameplay after viewport refit: [desktop](evidence/desktop-refit.jpg), [375px emulated](evidence/375-refit.jpg). The focused 4-browser-case run passed with the final resize fix.
- Local PASS: typecheck, lint, format check, validation, production build, 134 unit tests, 102 browser tests, 124 Worker browser tests, D1 local and Wrangler dry-run/integration. GitHub Actions was not used (known billing limit). No manual production deployment.
