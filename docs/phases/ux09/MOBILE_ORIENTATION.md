# UX09-B15 — Real touch regression for phone orientation

## Baseline

Against main #167 (`2f27168c4940e45ba4fcf0236e4cf0f1a613412e`), Chromium
158 with touch emulation and the real local Worker rotated the stock Beijing
market from 375×812 to 812×375. The same live canvas resized; the gameplay
sprite position, avatar choice and reduced-motion preference did not reset.
The test uses existing render-coordinate diagnostics because the React stage's
mirrored legacy profile position is not the layered market position.

Two independent product failures reproduced after rotation:

- The painted canvas ended at y=509 while Nearby (“Quanh đây”) and the
  fullscreen control started at y=452.75. Both were wholly outside the
  375px-high window and overlapped the canvas. The 812px device width had
  fallen outside the mobile dock media query.
- A raw coordinate touch on the real Tôn Mỹ sprite still opened the correct
  native dialog, and Close was visible. “Bắt đầu hội thoại” had **0** viewport
  intersection at the ordinary 48dvh cap, despite being visible in portrait.

No horizontal overflow was observed on either baseline viewport.

## Scope

Use the existing separate touch control dock on short coarse-pointer landscape
viewports as well as phones in portrait. In non-fullscreen landscape constrain
the map to the vertical space available under the existing header, allowing
for the bottom safe area. Only the docked vendor intro gets more height in
this orientation; portrait, board-like dialogs, desktop mouse layouts and
the existing B12 choice-turn limits are unchanged. There are no gameplay,
camera, persistence, authored language or focus changes.

## Verification

Use the production build and local Worker:

```sh
npm run build
npm run test:e2e:worker -- --project mobile --workers 1 'ux09-mobile-orientation|ux09-market-dialogue-response'
```

The orientation cases check the original live canvas, backing size, character
position and selection, Nearby fallback and keyboard focus restore, actual
touch coordinates against canvas and dialogue, and layout metrics. Browser
screenshots are captured in the Playwright output. This is viewport emulation,
not an iOS device, browser chrome or sensor rotation test.

### Run results

- Production build/typecheck, scoped lint and formatting: **PASS**.
- Real local Worker + Chromium 158, mobile profile, 4/4 **PASS** (25.1 s):
  both rotation cases plus the existing 375×812 and 320×640 portrait market
  tests. The original avatar, exact layered position and reduced motion survive
  the orientation changes on the same canvas. The resized scene still accepts
  a touch directly on Tôn Mỹ; her start and close controls are fully in the
  viewport. The separate landscape stage controls are 44px or larger, outside
  the canvas, fully visible and directly hit-testable without horizontal
  overflow.
- Real local Worker + Chromium 158, 1280×720 desktop, 2/2 **PASS** (28.3 s):
  unchanged city market branching and existing keyboard/compact-dock checks.
- Compared real 812×375 screenshot artifacts `landscape-812x375.png` and
  `landscape-dialogue-intro.png` before and after. Portrait evidence is
  `portrait-375x812.png`. Physical iPhone/Android, browser-chrome inset behavior,
  WebKit and production were not tested.

[812×375 touch controls](evidence/market-landscape-812x375.png) ·
[812×375 dialogue](evidence/market-landscape-dialogue-812x375.png).
