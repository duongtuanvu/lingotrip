# UX09-B39 · Tablet gameplay in both orientations

At base `97c8d03814f56f28bea332945a695171d89d65eb`, a clean browser
context used Chromium touch emulation at 768 × 1024 and 1024 × 768.
Both cases entered the hotel guest room by tapping the actual lobby door,
walked to a reachable room point by tapping the scene, and opened the
spatial journey map using the keyboard. The tests checked visible world
and map controls, horizontal overflow, and retention of world location
and position across a live portrait-to-landscape resize.

Verification: **2/2 Chromium cases PASS** on the built base; typecheck,
scoped lint and formatting passed. This batch adds tests and evidence,
not game/runtime changes. No physical tablet, mobile Safari, or device
performance measurement was involved.

Actual captures:
[portrait, 768 × 1024](evidence/tablet-world/portrait-hotel.jpg) and
[landscape, 1024 × 768](evidence/tablet-world/landscape-hotel.jpg).

Both Chromium cases also passed on the independently built candidate
containing the merged compact dialogue from PR #198.
