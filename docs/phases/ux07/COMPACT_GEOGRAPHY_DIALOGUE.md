# UX07-B07 · Short in-world interactions across layered maps

The modern HUD now uses its bottom dialogue for eligible short interactions
on all active layered layouts outside the market. The actual selected
renderer determines eligibility, including legacy query overrides. The
market retains its dedicated dialogue and vocabulary docks.

The layout is presentation-only. Multi-card or still-loading lessons,
branching conversations, exercises, activities, and the hotel floor picker
keep their existing presentation. Focus and close behavior stay on the
same native dialog. No lesson content, save format, or game progress changed.

## Local verification

- Policy tests cover the layered layouts, legacy overrides, dedicated docks,
  and activities/lessons which must stay in the full dialogue.
- Browser tests use real in-game controls for short offline interactions
  in Dongcheng and the London Tube, the existing bundled Lý Văn dialogue,
  and the original presentation on the legacy Tube route. The published
  online objects carry multiple vocabulary cards and are not represented
  as short lessons in the offline test.
- Existing train-sign tests cover 320/375px, desktop and legacy HUD behavior.
- Mobile coverage here is touch emulation, not phone hardware.

**PASS:** build/typecheck and scoped lint; three Node policy cases; eight
geography Chromium cases and six unchanged train/HUD Chromium cases.
The first run exposed a London test-fixture issue: the four-target Nearby
list correctly omits search. The fixture now activates the visible button
directly, without changing any eligibility, content, or layout assertion.

Actual captures:
[Dongcheng desktop](evidence/compact-geography/desktop-dongcheng.jpg),
[London Tube at 375px](evidence/compact-geography/mobile-london-tube.jpg).
