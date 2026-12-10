# Portrait conversation composition · Visual Design Lab only

Apply `mobile-dialogue.patch` to the #223/D06-minimap Lab. The changed
paths listed in `mobile-dialogue-files.txt` are the only ones intended
for integration. No scene art, texture, game state, saves, game-default
or published route changes.

On narrow portrait (up to 38rem), the standing logistics attendant's
conversation briefly centers the camera on the actual projected player
and NPC above the measured dock. CSS compacts the dock, including
its Close button and body on very narrow portrait. The camera offset
updates when the dock changes size (for example after feedback) and
returns to the ordinary fixed/follow camera on close. Actual zoom,
navigation, entity coordinates, audio/feedback, focus and close remain
unchanged. Laptop viewports preserve the original camera. It is limited
to the actual dialogue (the real sofa/coffee vocabulary interactions
do not move the camera). No synthetic canvas duplication or CSS art.

Tests: Node 25/25, TypeScript, Prettier, Vite built preview and patch
apply check. Playwright Chromium 3/3 dialogue (desktop, 375 and 320 px
touch emulation), 10/10 unaffected camera/desk/sofa/café, 2/2 Workplace
door → aisle → object → return travel. The unchanged #223 source
reproduced the latter suite's stale asset-name assertion (2/2 failed);
the exact `workplace-laptop-operator` ID is now asserted, with all routes
and behavior assertions preserved. There are no physical device or
production results. Initial/feedback/audio captures for all three
viewports are in `evidence/mobile-dialogue/`.
