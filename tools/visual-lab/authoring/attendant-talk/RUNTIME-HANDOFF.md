# D04 single real attendant acknowledgement cue

Use **/?talk-study=1**, then **Premium → Văn phòng logistics**; tap/click the existing female logistics attendant. Original compact dialogue, portrait, answer choices, and existing pronunciation audio are untouched. Talk cue only opens with the real dialogue; doesn't trigger on proximity, movement, or audio. Animation reuses the same real NPC sprite and stays stationary with the original body origin, scale, depth, visual position, collision, shadow and identity. Five authored frames in 790 ms, then restores original idle even while the dialogue is still open. Closing with Escape/Đóng or leaving the room interrupts and cleans up. Reduced motion opens normal static dialogue and can stop motion if preference changes live.

The optional independently validated pack is 25,770 B, fetched only for flagged Premium Workplace. Files are local and no audio/recording/speech API, semantics, real person data or AI runtime was added. Mouth is a generic subtle motion, not lip-sync. Other default rooms/styles and all existing behavior are unchanged.

## Selected merge candidates
- main.ts adapter and interaction-dock.ts optional open/close callback (preserve existing camera/focus hooks).
- attendant-talk.ts plus authoring/attendant-talk/attendant-talk-metadata.json for playback timing.
- packs/talk-study/{manifest.json,validated.json,textures/attendant-talk.webp}
- attendant-talk.unit.test.ts, attendant-talk.spec.ts, playwright.talk.config.ts.
- Optional proof/readme/logs from authoring/attendant-talk/. Don't bundle the entire staged checkout.

## Evidence and gaps
TypeScript, Vite, Prettier, exact asset pack validation and Node 9/9 pass. Original NPC dialogue tests 3/3 pass desktop 1024 and mobile 375/320 emulation. Dedicated tests check real canvas hits, all five frames, unchanged actor and NPC anchors, visible mobile portrait camera, unchanged focus and camera after close, idle while dialogue stays, re-entry/room cleanup, lazy local pack and static reduced mode. Browser screenshots show the actual staged Workplace—not separate Blender concept. No obvious boundary seam in inspected stills; the neutral rasters are alpha-identical but not RGB-bit-identical and subtle mouth movement can be hard to see at room scale. Continuous blend, physical devices/Safari and more settings were not tested. No shared code/GitHub/published preview change or approval.

Final screenshot/trace test: 4/4 on actual Chromium (desktop + emulated touch 375); listener triggered screenshot capture during the authored mouth/hand beat and logged ordered frames, rather than testing a wall-clock flash. See talk-browser.log and browser-talk-comparison.jpg (actual page and compact dock visible), originals under test-results/attendant-talk.

Visual review: the existing desktop dock can cover the actor's lower body and some of the small palm gesture, while the portrait 375 focus keeps both figures above the panel; this is a base layout behavior, not a new position or texture seam. Treat mobile/full-body screenshot as evidence where useful; no new desktop camera behavior was added for this bounded cue.
