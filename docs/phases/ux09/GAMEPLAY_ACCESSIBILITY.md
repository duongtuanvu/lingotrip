# UX09-B02 · Gameplay keyboard and touch accessibility

Base: main `91c7eec44c642d6ec6cc2355ded6144c986defb5` (#152). Verified locally on Chromium 158 headless. The representative world is the default layered Beijing airport (and its still-supported legacy input fallback).

## Finding and change

The contextual airport shortcut received keyboard focus and opened the correct dialogue, but Escape returned focus to the document body. Reproduced at desktop and emulated 375px. React removed the active shortcut when rendering the dialogue. The native modal already makes all background launchers inert; keep the contextual shortcut mounted while a panel is open, preserving its original focus target. If the original target no longer exists or cannot take focus, return to the stable `Tương tác quanh đây` button rather than the body. Individual contextual shortcut keys follow the entity ID so different nearby actors are not confused with the original launcher. No changes to camera, touch picking, pathfinding, labels, quizzes or persistence.

## Reproduce

```sh
npm run build
npm run test:e2e -- tests/e2e/ux09-gameplay-accessibility.spec.ts tests/e2e/direct-world-input.spec.ts --workers=1
```

- Tests navigate by actual Tab/Enter/Space/Escape without programmatic focus, inspect the browser accessibility roles and names, and check focus remains inside the opened dialogue and returns to the expected launcher.
- Keyboard movement, reduced-motion setting and retention after reload are checked in actual gameplay. Reduced-motion CSS media preference and assistive-technology output are not a complete hardware accessibility audit.
- Touch tests emulate narrow viewports. Both dock targets need at least 44 × 44 CSS px and sit below the actual canvas. The ground and NPC hit checks use real touch input and require `elementFromPoint` to resolve to the canvas, not a HUD overlay. The hint is checked in the open aisle, then the named contextual action once the player approaches the guide.
- The contrast check uses computed foreground and a verified solid background for the Nearby dock button only, using relative luminance and a 4.5:1 minimum. It does not measure other colors, state combinations, texture backgrounds, or claim site-wide WCAG conformance.
- WebKit 2215: **BLOCKED** at launch on the cloud runner (GTK4, Graphene, WOFF2 and WPE libraries missing). No Safari/iPhone, screen-reader hardware, production, or full WCAG certification claimed.

## Observed results

- Build/typecheck and scoped ESLint: **PASS**. Wrangler dry-run and the local Worker health probe: **PASS**. Local Chromium tests served built Vite plus Miniflare Worker on isolated ports 4241/8851; health reported `guestLocal=true`, sync and AI off. These are gameplay/accessibility assertions, not a separate validation of the language API response.
- Final serial Chromium: **12 PASS**, 2 intentional skips (touch-only tests on the desktop project), 56.2 s. Six keyboard cases on desktop and mobile emulation, two touch cases at 375px and 320px, four unchanged legacy direct-world/navigation regressions. Both touch tests passed the 4.5:1 check for the single solid Nearby button surface.
- Before the fix, the new contextual focus assertion failed on desktop and mobile; after the fix it passed both. A preliminary mobile startup run taken during a simultaneous Vite build produced 404s on public art and did not reach gameplay; the final run used a completed build and the original readiness timeout.
