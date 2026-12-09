# Phase D02 · Character Studio remains an independent lab entry

From Visual Lab, **Mở Studio nhân vật** navigates to `studio.html`.
Its return link uses `./`, so the built output works under a preview
subdirectory. Both are normal anchors, keyboard and touch. Studio does not
preload the Phaser app chunk. No production site, save, routes or service
worker changed and no external network/storage was introduced.

## Merge only the intended changes

Copy from this checkout's `tools/visual-lab/`:

- New: `studio.html`, `studio-main.ts`, `character-studio/` (TS, CSS, five
  local WebP files), `studio.spec.ts`, `playwright.studio.config.ts`.
- Small existing changes: nav after the header in `index.html`; appended
  `.preview-nav-link` in `style.css`; two Rollup input files in
  `vite.config.ts`. Apply these changes without replacing unrelated local
  modifications. Do not copy `main.ts`, `rooms.ts`, the map test, art packs,
  `dist/`, or `node_modules/` from this integration copy.

Local verification in `tools/visual-lab/`:

```sh
../../node_modules/.bin/tsc
../../node_modules/.bin/vite build --config vite.config.ts
CHROMIUM_BIN=/tmp/chromium ../../node_modules/.bin/playwright test --config playwright.studio.config.ts --reporter=list
```

Built both HTML pages; six Chromium cases passed (desktop, emulated 375 px):
four Studio assertions covering original character assets, idle/walk mode,
reduced motion, keyboard focus, no separate Phaser bundle fetch and no
external requests/storage; two actual link-click/tap round-trip tests from
ready Phaser room to Studio and back. No field claiming hardware Safari/iOS.
The first integrated desktop run tabbed into the new return link; the test
was corrected to exercise natural focus from the return link into the radio
group instead of assuming it was the first focusable element. Final 6/6.

Studio assets: three original static characters, one six-frame trial walk
for the male, and a shadow. No independent hairstyle/clothing picker,
expression set, free angle rotate, or female/NPC animation. Separate
desktop and 375 screen captures in `evidence/`. This is not a complete
Visual Lab/approval packet and is not hosted.

Played browser captures: [desktop](evidence/studio-desktop.jpg), [375px emulated touch](evidence/studio-touch-375.jpg).
