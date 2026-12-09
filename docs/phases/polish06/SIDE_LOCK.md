# POLISH06-B01 · First measured support-foot correction

Opt in with `/?layered=market&marketLayout=polish&walkLab=side&plantFeet=1`. Each marked support phase chooses an anchor in projected world space and biases only the horizontal sprite draw position to reduce sliding. The correction is capped at 14 projected px and slew-limited. It clears on pause and releases on stop/off-axis motion; world position, shadow reference, camera, hit tests and collision stay unchanged. The default game does not activate this experiment.

Compare on the same unobstructed left/right path with `traceFeet=1` and `plantFeet` alternately off and on. The measurement is the span of the **approximate authored sole mark** within a contiguous support segment in projected pixels at zoom 1; it is independent of camera panning, not motion capture. Actual Chromium captures: [female, 375px](evidence/375-traveler-female.jpg), [male, 375px](evidence/375-traveler-male.jpg). The test records actual frame progression; one still is not proof of corrected movement.

Residual drift is greatest across the supporting-leg handoff. No claim of full foot locking, physical iPhone verification, or completed diagonal/front/back tracks.

Matched-route maximum in the final local run (projected px at zoom 1):

| Avatar | Desktop before → after | 375px emulated before → after |
| --- | --- | --- |
| Female | 19.35 → 14.99 | 19.35 → 14.99 |
| Male | 26.07 → 21.74 | 26.07 → 21.74 |

The worst group still moves substantially, especially when the support changes. The improvement is limited to this tested horizontal route. The engine's root displacement is not reduced to manufacture a better visual result.

PASS: build/lint/format, 156 Node tests and 18 Chromium desktop/375px cases.
