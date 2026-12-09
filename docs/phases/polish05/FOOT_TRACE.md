# POLISH05-B03 · Side sole-drift baseline

Add `traceFeet=1` to the side-walk lab. The debug-only canvas attribute samples projected root and a manually marked support-sole offset from each authored atlas frame. No camera coordinate enters the calculation; a reported pixel is an in-world projected pixel at camera zoom 1. Each event groups consecutive samples for the same facing and estimated support foot, excluding groups with fewer than three distinct poses or less than 12 px root travel. The public/default game emits none of these attributes or measurements.

Observed on a repeatable unobstructed left/right route in desktop Chromium and at 375px emulation:

| Avatar | Desktop range | 375px emulation range |
| --- | --- | --- |
| Purple-jacket traveler | 16.33–19.33 px | 16.33–19.35 px |
| Navy-beanie traveler | 9.41–26.07 px | 9.42–26.07 px |

This is the span of the estimated contact mark during each sampled stride segment, not anatomical motion capture or visual acceptance. Left and right show comparable drift; the current extra frames alone do not lock a foot. Camera smoothing is deliberately factored out. A later optional correction must improve these numbers on the same route without changing world movement and collision.

PASS: build/lint/format, all 154 Node tests and 14 Chromium cases; measurement conditions are in this report.
