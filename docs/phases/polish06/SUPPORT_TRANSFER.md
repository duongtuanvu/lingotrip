# POLISH06-B02 · Reduce the correction jump when the player changes supporting leg

Optional `plantFeet=2` in the side lab carries 55% of the previous visual bias when the female traveler changes support foot **without** reversing direction. On direction reversal the new anchor is independent. Collision, input, root movement and camera remain untouched. `plantFeet=1` is unchanged; `plantFeet=2` uses the unchanged first correction for the male traveler.

Measure the mean range of the visual correction offset in the first 8 projected px following a support switch at zoom 1. The matched Chromium replay showed female early recentering roughly 5.43→3.08 px on desktop and 375px emulation while her worst whole-support sole span stayed near 15 px. Applying the same carry to the male worsened early recentering (~4.3→5.6 px in the trial), so it is disabled for that avatar. Measurement is a proxy for the correction jump, not motion capture. The ankle can still slide; phase 06 does not pass all acceptance criteria.

The keyboard fixture explicitly walks right, releases to normal idle, reverses left and pauses without leaving a stale trace. Browser and physical iPhone are not interchangeable.

PASS: build, lint, format, 157 Node tests, 13 Chromium cases, and one planned mobile skip for the hardware-keyboard fixture. In the shipped build the female mode 2 measured 3.07–3.08 px of early recentering, while the male falls back to mode 1 (4.32 px on mode 2 URL).
