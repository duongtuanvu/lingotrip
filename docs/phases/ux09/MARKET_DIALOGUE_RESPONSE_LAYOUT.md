# UX09-B12 — Keep market dialogue replies fully visible

## Observed problem

The unmodified desktop Worker regression `city-conversations.spec.ts`
at 1280×720 reproduced a genuine layout issue in Tôn Mỹ's “Mua táo ở chợ”
scenario. After an incorrect choice, retrying and ordering two apples, the
second response's visible ratio was 0.011. The screenshot shows the first
reply above the bottom edge and the second clipped. The native dialog was
already open and positioned on the active turn; this was not dialogue API
readiness or missing content. The same unmodified case at 320×640 showed
only the prompt and no reply choices; the first reply had 0 visible ratio.

## Scope

Use additional height only while a docked vendor conversation presents choices.
The dock retains a compact cap on start/end turns. Reply text keeps its
existing font and the buttons retain their minimum target size. The speaker
header remains sticky; previous turns, optional audio and feedback remain
in the existing scroll container. The native modal, focus lifecycle, answer
logic and learning content are unchanged.

## Verification

`city-conversations.spec.ts` keeps its original requirement that both replies
be fully in the viewport at both 1280×720 and 320×640, without the test
scrolling the dialog to find a choice. The focused regression checks the compact intro/ending, both replies
and close control at initial presentation, keyboard focus and activation, and
independently an actual Playwright touch event at a 375px viewport.

- **PASS**, local production build including typecheck and generated PWA.
- **PASS**, real local Worker and Chromium 158, one worker, all four focused
  tests in 32.1 seconds. The unchanged market test exercised the misunderstanding,
  retry and both endings at 1280×720 and touch 320×640. The dedicated test
  verified a visible close control and fully visible choices at 1280×720 and
  touch 375×812, Tab order and Enter on desktop, and an actual touch event on
  the second choice. The intro and ending kept the original compact height cap.
- **PASS**, scoped Prettier and ESLint.
- The first repair was measured before adjusting the ≤360px breakpoint: the
  second choice reached about 94% visibility at 320×640, still failing the
  unchanged assertion. The final narrow breakpoint accommodates the extra
  bilingual line wraps and both choices reach full visibility.
- Captured actual browser screenshots at 1280×720, 320×640 and 375×812.
  Inspect the `market.png` and `market-reply-options.png` Playwright artifacts.
- Existing compact intro caveat: the start button may require scrolling even
  though it can be reached and activated. The fix applies to reply turns, not
  that initial view. WebKit, physical mobile hardware, and production are
  not verified in this batch.

Reproduce against the normal local Worker and preview configuration:

```sh
npm run build
npm run test:e2e:worker -- --workers 1 -g 'both endings from market|both market replies'
```

[Ảnh gameplay 375 px, cả hai lựa chọn hiện trọn vẹn](evidence/market-reply-options-375.png).
