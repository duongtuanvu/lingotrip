# D05 · Integrated game-first HUD Lab

Based on the Store/A-B-C/Office/Café/Studio-expression staging checkout.
Use `hud-integrated.patch` (apply-check passed against that base) or
`hud-merge-files.txt`. No engine, movement clock, room/layout data, assets,
Studio behavior, or default production app was changed. Other owners'
work can be combined on a fresh stage; manual merge only of overlapping
test helper calls if needed.

## Runtime HUD

Canvas fills the stage between toolbar and contextual status. Settings
contains genuine scene / style / lighting / zoom / follow / reset. Nearby
lists real approach actions; Studio is a normal local anchor. Both
drawers have visible button focus, close and restore focus by Escape or
touch, never lock out the world, and scroll within a portion of the
stage. Safe-area CSS and reduced motion are supported without
requesting a physical device; physical notch/VoiceOver remain untested.

Actual integration fix: Phaser registers `mousedown` and `touchstart` on
window and accepts a target outside canvas. A touch on an overlay over
the physical world could accidentally start a walk or hit a door. Shell
stops those initial events at the HUD surfaces (does not prevent native
click, select, scroll, or keyboard), leaving the ground input and engine
unchanged. Dedicated HUD scenario asserts no movement after five frames
when closing panels on the stage.

## Browser evidence

- TypeScript, Vite build (both HTML pages), format checks and patch apply
  check passed; Lab Node suite 19/19 passed.
- Final 6/6 HUD cases on desktop 1280×720, phone 375×812 and 320×568,
  tablet 768×1024 and 1024×768, phone landscape 568×320. Each verifies no
  overflow, minimum 44px menu hit area, canvas ≥68% of viewport height,
  drawer reachable/close, no movement from UI touch, real actions and
  Studio navigation including expressions under reduced motion.
- Original all-suite HUD run: 20 passed, 2 camera cases failed. One
  large viewport clipped too little terrain for vertical following;
  touch case exposed the window-handler input bleed. Camera tests now
  explicitly use a clipped viewport while preserving the same authored
  floor coordinates and >1 camera movement on both axes. The corrected
  camera-only rerun passed 2/2. Final complete 22/22 suite passed after these
  changes is recorded in `browser-hud-integrated-final.log`.
- Keep `evidence/hud/` viewport shots, `evidence/store/` and
  `evidence/styles/` original render comparisons. Browser viewport
  automation is not a physical-device certification.

The five existing non-Studio browser spec changes use the tested
Settings open/select/close sequence rather than force hidden controls.
Café and Store entries remain direct real canvas-door clicks in the Store
case; Workplace passes its own entry/exit route. Scope is Lab only, no
hosting or approval decisions.
