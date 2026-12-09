# POLISH06-B07 · Centered vertical walking

After a mirrored side step, directly vertical movement was reusing the previous left mirror even though the source front/rear row is already oriented on the camera axis. The opt-in market lab now centers steep vertical movement while keeping both diagonal mirrors, the selection boundary, and all existing walk frames. Still uses the four-frame legacy rows for those two directions. Movement, camera, collision, saves, and the default player remain unchanged.

Actual gameplay captures: [375px female toward camera](evidence/375-vertical-front-traveler-female.jpg) and [desktop male away from camera](evidence/desktop-vertical-back-traveler-male.jpg). Tests follow a mirrored left step, walk up the same screen axis, and return downward. They verify the animation row, actual sprite mirror, no horizontal foot correction, saved position and idle after each leg. Physical-device behavior and vertical contact calibration remain unverified.

Local PASS: build, lint, format, 160 Node tests and 23 Chromium cases. One hardware-keyboard case intentionally skipped in mobile emulation.
