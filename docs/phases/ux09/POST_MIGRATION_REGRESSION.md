# UX09-B06 · Default-world regression and release evidence

Baseline under test: main `17dcbd83edaeecec50476378c895476afdc71c7c` (#158: all 14 default maps, offline coverage, and typed layered preload), with the exact verified UX09-B05 offline-learning copy/test overlay. This is a local verification batch. It does not deploy to production, run GitHub Actions, or enable hosted AI/sync.

## Test inventory and method

| Scope | Registered at baseline | Execution evidence |
| --- | ---: | --- |
| Node test sources | 69 files | **205 / 205 PASS** |
| Chromium gameplay | 428 project/case instances, 61 specs | **407 PASS / 18 FAIL / 3 expected SKIP**, original fixture set |
| Chromium Worker-backed flows | 134 project/case instances, 23 specs (includes +4 B05 registrations) | **72 PASS / 62 FAIL / 0 SKIP**, original fixture set |
| Worker + D1 integration | Local Wrangler dry-run bundle and independent integration script | **PASS**, including session cookies, owner isolation, conflict/revision handling and API caching policy |

The combined inventory is 562 project/case instances; the Playwright counts are inventories from `--list`, not passes. They already include both profiles. One Chromium worker runs each suite serially on a completed Vite preview build; no suite is running against a build that is still writing assets. The desktop mouse profile and DPR 1 375×812 emulated touch profile use Chromium, not physical devices. Retain the existing test timeouts, conditional skips and legacy flags; do not use retries to hide a repeatable failure. Generated `dist`, worker state, traces, dependency cache and local harness files are not source or test inventory.

Use the repository scripts `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run validate`, `npm test`, `npm run build`, `npm run db:local`, `npm run test:integration`, `npm run test:e2e`, and `npm run test:e2e:worker` as applicable. Local harness changes only bind private ports; keep deployment and CI configuration untouched. Worker tests use the real local Worker, while the separate integration script applies the D1 migration and exercises isolated schema/session behavior.

## Static and local service results

- Node 24.22.3; Chromium 158.0.8127.0; existing lock-aligned workspace dependencies reused, no fresh `npm ci` claim.
- Typecheck, ESLint, all 14 world content validation, 205 Node cases, Vite/Worker bundle, all three D1 local migrations, and real Worker/D1 integration: **PASS**. No remote migrations or deployment.
- Baseline format check: **FAIL** for `apps/web/src/save.ts`, `apps/web/src/scene.ts` and `tests/hutong-lane.test.ts`. In an independent formatting-only copy, applying Prettier to those three files passed the whole check. Parsed TypeScript and emitted JavaScript ASTs matched across before/after for all three; raw textual line layout was not required to match. The active browser comparison baseline was left untouched.
- The unmodified client suite ran from 11:55 to 12:38 UTC on 2026-12-09. Expected skips were the two touch-specific accessibility cases on desktop and the desktop-only keyboard-motion case on mobile. The unmodified real-Worker suite finished at 12:56 UTC after yielding the browser slot once between suites. Its two genuine failures are detailed below. The raw reports, exact test IDs and all 80 failure traces are retained.

## Focused verification after the baseline

| Scoped group | Same local app bundle | Result |
| --- | --- | --- |
| Legacy renderer and locator fixtures | Plain preview, exact 14 raw failed IDs | **14 / 14 PASS**, desktop and 375 px |
| Unchanged Sam and Chị Lan scenarios before relocation | Real local Worker, exact original bodies | **4 / 4 PASS**, desktop and 375 px |
| Stale Worker default-renderer assertions | Real local Worker, exact 60 raw failed IDs in ten specs | **60 / 60 PASS** |
| Sam and Chị Lan at their new suite paths | Real local Worker, same bodies and assertions | **4 / 4 PASS**, desktop and 375 px |

The application bundle was held fixed through all B06 fixture replays. A separately built B12 dialog change, not included in the B06 test-only bundle, passed four focused real-Worker cases, including the original unchanged desktop and 320 px market checks and the additional compact-dialog coverage. Do not reinterpret separate focused checks as a single clean full run of the latest merged source.

## Legacy fixture corrections

| Existing fixture | Observed obsolete assumption | Narrow correction preserving assertions |
| --- | --- | --- |
| `chibi-cast.spec.ts`: Nam/Nữ cast and real interactions | Its initial `/` assumes Palace perspective and computes touch from that projection; the new default Palace is layered. | Set its starting route to `/?palace=legacy`; crossing to default layered Beihai and back to the perspective Palace still tests the same mix. |
| `chibi-cast.spec.ts`: Cố Cung when courtyard image is unavailable | Isometric fallback is the perspective renderer’s failure path, not the default layered Palace. | Select `/?palace=legacy` while retaining the same aborted legacy image and isometric fallback assertion. |
| `chibi-cast.spec.ts`: guide on visible paving | Its fixed canvas click coordinate is defined by the old perspective composition. | Select `/?palace=legacy` without changing the click or dialogue assertion. |
| `chibi-cast.spec.ts`: switching an in-flight Nearby target | Its original scenario explicitly checks perspective before testing cancellation. | Select `/?palace=legacy` without changing either Nearby assertion or its real animation timing. |
| `layered-market.spec.ts`: camera axes, dynamic event, and the legacy portal | It passes the market event and enters Hutong, then incorrectly expects a default legacy Hutong. | Add `hutong=legacy` only to that layered market scenario; retain its intended perspective round trip and real event checks. |
| `market-runtime.spec.ts`: isometric fallback and live portal travel | After entering Hutong and opening Nearby, the old case-insensitive substring matches both the current quick action and the actual dialog action. The trace confirms a strict locator violation, not a failed portal walk. | Scope to the Nearby dialog and select exact authored “Đi chợ địa phương”; keep both renderer modes and all assertions unchanged. |
| `ux05-market-gate.spec.ts`: visible gate mouse/touch and reload | Actual gate art opens Hutong; historical test then expects perspective from the default layered map. | Pin the already-tested legacy destination with `hutong=legacy` while retaining the physical gate hit and reload assertions. |

The raw baseline was not edited and its failures remain in the recorded totals. The combined replay for these seven scenarios produced 14 / 14 passes. The test-only patch does not change the application; the original failures remain in the raw totals.

## Worker default-renderer assertions

Exactly 60 project/case instances in `daily-phrases`, `dining-phrases`, `final-travel-phrases`, `immersive-world`, `journey-phrases`, `london-experience`, `public-phrases`, `scenic-phrases`, `transit-phrases`, and `travel-services` stopped on an inherited `data-renderer=perspective` expectation after visiting the default route `/`. These scenarios exercise learning objects, dialogue, travel, ambient audio and published language data; none depend on a legacy pixel projection. Update their expectation to `layered` without changing the rest of each test. The exact list is derived from the raw final report, does not include previously passing API pagination, and has 60 instances in Playwright `--list` when replayed. The focused Worker replay of that exact list passed 60 / 60 with unchanged route, viewport, interaction, and published card or audio assertions. No raw failure was relabeled as a pass.

## Confirmed product issue separate from fixture migration

Real Worker and layered market, NPC Tôn Mỹ, conversation “Mua táo ở chợ”, after the incorrect answer and guided retry: one response action was clipped to 1.1% visibility at desktop 1280×720; at mobile 320×640 the other first choice was completely outside the viewport (ratio 0). Both fail the existing full-visibility requirement. Keep the ratio and interaction assertions unchanged. The B12 product fix and its focused check are separate from B06. The original desktop/mobile screenshots and traces are retained.

## Worker-dependent client scenarios

The no-Worker client suite reached Sam in the default layered London café and reached the actual introduction sign in the default courtyard, but could not load their live lessons. The local preview logged `ECONNREFUSED` for the café `?point=sam` and courtyard `?point=intro-sign` requests. Sam’s dialog displayed “Điểm này hiện chỉ để khám phá.” instead of the expected complete English sentence, and the introduction sign lacked its teaching combobox. Preserve the raw failures. The exact original scenarios passed with a real local Worker, without route mocks. Move just those two test definitions to `tests/worker-e2e/`, using unchanged shared viewport, touch, positioning, profile, and screenshot helpers under `tests/fixtures/`. The moved test bodies and the remaining client test bodies are byte-identical to the raw versions. The verified registered inventory therefore changes from 428 to 424 client instances and from 134 to 138 Worker instances (still 562 combined), across 61 client and 25 Worker specs. No assertions or cases were removed; no API caching or learner-facing copy changed.

## Verification boundaries

- The gameplay suite includes all ten Beijing stops, both tutorial maps and both London maps across the suite, plus physical click/touch, barriers, old saves, quest and learning interactions, market inventory/events, and the PWA. See the existing published map and offline phase evidence for exact contracts.
- The Worker-backed suite checks served language data, audio controls, assessment/practice, navigation and isolation. Speech fixture assertions exercise the text/locale passed to the speech engine, not the quality of a physical device voice.
- Cached shell and art are sufficient for tested local offline exploration; live release responses, ambient audio not precached, and server accounts are not promised offline. Do not cache `/api/` to make a test pass.
- Accessibility fixture evidence is narrower than a physical assistive-technology audit or whole-product WCAG certification.

## Held-out release criteria

| Still required | What would establish it |
| --- | --- |
| Supported Safari/WebKit browser | Run touch, storage/restore, offline, and direct dialogue/entrance cases on a supported WebKit host and separately in Safari. Existing hold: cloud WebKit 2215 is missing GTK4/Graphene/WOFF2/WPE launch libraries, so no Safari coverage is inferred. |
| Physical iPhone and Android | Record exact devices, OS/browser versions, DPR and refresh rate. Exercise portrait/landscape, scrolling/virtual input, audio permission and voice selection, safe areas, PWA install/resume and interrupted/offline saves on held-out hardware. Do not use an emulated Pixel 7 viewport as a device result. |
| 60 FPS desktop and 30 FPS mobile under sustained gameplay | Measure actual callback cadence and rendered-frame behaviour on documented reference hardware with repeated runs along a reproducible route. Test both cold and warm asset states. Current 3.8 s/fresh-context market samples are a baseline, not certification of sustained renderer FPS across maps. |
| Long-session retention, GPU effects, and cleanup | Run repeated map loops, save/reload, dialogue and dynamic entity churn over at least 30 minutes; sample JS heap, texture/canvas counts and process/GPU memory where available, distinguish warm cache growth from continued leakage. Earlier five-cycle market and forced-GC JS heap samples are not equivalent to this. |
| Full visual/assistive validation and release environment | Review all map compositions and occlusion on the actual environment, check keyboard/focus and screen reader/contrast beyond the single checked dock control, and verify deployed configuration only after separately authorized release. |

This evidence alone cannot close UX09 or resume the paused RPG roadmap.

## Current main integration

The UI failure is addressed separately in [PR #164](https://github.com/duongtuanvu/lingotrip/pull/164): both original Market conversation cases passed unchanged at desktop and 320×640, plus two new focus/touch cases. This does not change the raw failing round above.

On the integrated `21d8085` checkout, Playwright discovery found **426 client + 140 Worker = 566 registered instances** after keeping the B06 suite move and the newly added two-project PWA (#163) and dialogue (#164) specs. Discovery only counts test registration; it is not a single full 566-case execution against that commit.
