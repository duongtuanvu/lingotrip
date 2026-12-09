# UX09-B24 — Contrast of selected HUD controls

This is a targeted audit of the default modern HUD on desktop and 375px
touch emulation. It checks Nearby, the mobile inline contextual action, enabled ambience
(text on desktop, displayed icon in the compact mobile dock), and the
vendor dialogue primary action.
It also measures both states of the reduced-motion switch against the white
settings panel.

## Method

Browser-computed sRGB foreground and effective solid background values
are used, not color constants copied from stylesheets or samples picked
from screenshots. Text measurements have a 4.5:1 minimum, regardless of
whether the text could qualify as large. The switch thumb/track and the
track/panel interfaces use a 3:1 minimum for identifying the switch and its
current position. The test does not substitute a white sample for a
transparent, textured or gradient layer. Playwright attachments record
the values and unrounded ratio actually asserted for each surface.

Ambience is sampled immediately after enabling it, when its background is
solid; the desktop text and the visible mobile icon are sampled separately.
The icon uses a 3:1 threshold. This test
does not assess the visual contrast of translucent overlays against
arbitrary scenery, borders around unrelated buttons, all focus outlines,
every gameplay state, WebKit, actual mobile hardware, or general
accessibility conformance.

## Reproduce

```sh
npm run build
npm run test:e2e -- --workers 1 ux09-hud-contrast
```

## Measured result

Base app layout: main #174 (`36ec12ea1173bb37a6edb03b48bbda636a4bf8e1`).
Chromium 158, local production preview, desktop 1280×720 and touch
375×812. The initial run measured the unchecked switch at **1.75:1** on
both interfaces and profiles. Mobile ambience uses an icon, not a rendered
label; trying to sample its hidden label was a test assumption, not a
contrast failure. The actual mobile stroke is measured in the final spec.

The only runtime change darkens the modern theme's inactive switch track
from `#b6c5dc` to `#6b7c96`. It does not change the checked track, thumb
position, control geometry, behavior or legacy theme.

| Surface | Final measured contrast | Minimum |
| --- | ---: | ---: |
| Nearby text, both profiles | 6.15:1 | 4.5:1 |
| Mobile inline contextual action text | 11.35:1 | 4.5:1 |
| Enabled ambience immediately after activation, desktop text | 16.86:1 | 4.5:1 |
| Enabled ambience immediately after activation, mobile icon stroke | 16.86:1 | 3:1 |
| Tôn Mỹ's primary dialogue action, both profiles | 6.15:1 | 4.5:1 |
| Switch off: white thumb/track and track/white panel, both profiles | 4.24:1 | 3:1 |
| Switch on: both interfaces and profiles, unchanged | 6.15:1 | 3:1 |

Final **4/4 PASS** in 17.9 seconds, one Chromium worker. Build/typecheck,
scoped lint and formatting **PASS**. The Playwright tests attach raw sRGB
pairs and ratios and capture `settings-switch-off.png` and
`settings-switch-on.png`. No other surfaces or hardware are certified.

[375 px before](evidence/reduced-motion-switch-off-375-before.png) · [375 px after](evidence/reduced-motion-switch-off-375-after.png) · [Desktop after](evidence/reduced-motion-switch-off-desktop-after.png).
