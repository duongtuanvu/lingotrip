# POLISH04-B03 · Perimeter walkthrough

A low-contrast original far roofline runs behind the physical market frontage, and a narrow street-side strip finishes the service-side perimeter. The first diagonal skyline placement looked like detached buildings; it was replaced with a consistent far horizon. The skyline is presentation only, with no collision, input hit, save ID, or new exploration claims.

Real browser camera positions: [north](evidence/desktop-perimeter-north.jpg), [east at 375px](evidence/375-perimeter-east.jpg), [service at 375px](evidence/375-perimeter-service.jpg). The walkthrough navigates from entrance to north shelves, then east and to packing and verifies the actual restored position. The original reload assertion was coupled to text hidden by the mobile HUD; the corrected assertion compares persisted coordinates and player draw depth, not visibility of an unrelated label.

This closes the first environment pass in the preview, not POLISH10 product acceptance or physical phone testing. The next priority is the player's side gait.

PASS: build, lint, format, 152 Node tests; all ten gate/sign/save/quest controls passed and both corrected four-position walkthrough cases passed on replay.
