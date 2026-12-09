# Phase A · Verified 2.5D completion baseline

Audited GitHub `main` at `e9740d822cf0fda7635d85e4ee9f0883439dd2e7` ([PR #123](https://github.com/duongtuanvu/lingotrip/pull/123)). The reviewed local tree uses the same source as the PR head; its Git tree matches the main squash commit. No open PR was returned. The historical `feature/ux06-b03-restaurant-wall` head is the older UX06-B02 merge `92c5762`, not an implementation to restore. RPG stays paused after [#68](https://github.com/duongtuanvu/lingotrip/pull/68).

## Source, behavior, and release state

| Scope | Present and observed | Remaining |
| --- | --- | --- |
| Renderer, world, camera | Phaser Canvas, layered world/pickable sprites, projected depth and two-axis camera coexist with the legacy perspective renderer. Source contains 14 defined maps (10 Beijing, 2 tutorial, 2 London), including the layered market and restaurant pilots. | Most maps still use perspective scenes. Neither the market nor restaurant layered modes are default. |
| UX05 market | Geometry, navigation, hit testing, spatial minimap, chibi walk, and #123 prop/actor contact improvements work in the opt-in market. Recent quest and event evidence is in [UX05 acceptance](../phases/ux05/ACCEPTANCE.md). | Full preview acceptance is not closed; no hardware proof of sustained frame time/memory, WebKit or real mobile. Static coverage of authored orders is not all orders played end-to-end. |
| UX06 interiors | [#86](https://github.com/duongtuanvu/lingotrip/pull/86) and [#87](https://github.com/duongtuanvu/lingotrip/pull/87) are merged: Hutong door, cutaway dining room, correct landing/reload and return, pickup clue and wrong-meal quest. | The interior doorway reads as furniture in the middle of the floor. Connect it to the cutaway boundary with a real opening. Hotel and station have legacy maps/learning content, not layered interiors. |
| UX07 controls | Compact market prompts, market spatial minimap, dialogue and nearby list work in the trial. | Not a complete game-wide HUD; verify same behavior at small widths in each new interior without making nearby list the primary interaction. |
| UX08 migration | Market and restaurant are the reference implementations, not global migration. | Migrate each approved map in its own verified batch, preserving ID, save, navigation and content compatibility. |
| UX09 quality | Test scripts cover Chromium, reduced motion, content and local Worker/D1. Market local gameplay is designed offline; published vocabulary keeps online verification. | Cross-engine and hardware coverage, memory across repeated exits and a final integrated regression run are outstanding. |
| Runtime for future Life Simulation | Existing inventory, guest profile, event and quest engines, Lâm An routine, conversation packs, objective grading and SRS are reusable. | No new character creator, career or Life Engine. No authenticated cloud save or AI should be enabled by this work. |
| Infrastructure | Worker with static assets, three D1 migrations, local saves, PWA; no R2 binding in current Wrangler config. | No production config change. Separate art preview must not require or enable paid hosting, R2, sync or AI. |

## Evidence in this batch

- Verified the public HTML returned HTTP 200, fingerprinted markup matched the local baseline build, and the public health endpoint returned `guestLocal: true`, `sync: false`, `ai: false`.
- In Cloud Browser on the public site, inspected the market as `perspective` with the default URL and `layered` with the preview flags; the latter had the #123 light, prop contacts and two player foot contacts active. This verifies the public market only, not all preview routes or the deployment pipeline. Standalone headless HTTPS via the local proxy was unable to complete live browser checks.
- Local baseline: production build, typecheck, lint and 172 unit tests passed, including two new contract checks that enforce explicit preview flags, stable entity IDs, unchanged authored maps and reachable restaurant landings.
- Local Chromium 1280px and emulated 375px: 10/10 frontend cases passed for actual door click/touch, load/resume, corrected meal, player movement and spatial minimap. This frontend run did not exercise online language API.
- Local Worker + D1 and real service worker: two Chromium cases passed, including reloading the playable market offline and refusing unverified published vocabulary. First launch needed a writable Wrangler config path. No production writes. WebKit downloaded but could not start because this host lacks GTK4, Graphene and WOFF2 libraries; real mobile remains unverified.
- Real game baseline captures: [desktop restaurant](../phases/ux00/phase-a-evidence/desktop-interior.jpg), [375px restaurant](../phases/ux00/phase-a-evidence/375-interior.jpg).

## Next eligible work

1. **B / UX06-B03:** build a true cutaway entrance opening that matches the floor, preserve the existing paired portal IDs and safe arrival positions, and verify click/touch, route around architecture, save/reload and wrong-meal completion. Keep current art and opt-in mode.
2. **B / UX06–UX09:** hotel and station separately, then HUD, map migration and quality gates. Close existing market release evidence before promoting its renderer or expanding rollout. Out-of-environment checks stay unverified until real results.
3. **C, D, E afterward:** verify MiniMax availability/output/cost without installs or purchases the account does not authorize; use disposable assets until 2.5D acceptance. Build a consistent Modern Soft Chibi preview in isolation. Explicitly stop for style approval, a separate in-game visual pilot approval, and only then for global rollout authorization. No promise of a production deploy. **F** is design preparation only; no Life Engine runtime in this scope.
