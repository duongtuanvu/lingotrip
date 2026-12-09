# UX07-B05 · Spatial minimaps for Beijing outdoor routes

Dongcheng, Hutong, Beihai, and the Palace courtyard now use the same walks, obstacles, and portal locations in the
HUD as in their default layered gameplay renderer. No extra path is
drawn for a background-only or blocked region. The moving player marker
uses the existing position and the accessible journey map button remains
available. Explicit legacy flags retain their existing fallback, and
the market keeps its original special minimap.

Candidate verification: **10/10 Node** focused on authored geography and
**8/8 scoped Chromium** on desktop and 375px emulated touch, with
build and lint. The browser cases check the actual rendered floor and
doors, current player marker, and keyboard access to the journey map.
This is not real-device Safari or a whole-main replay.

Actual captures: [desktop](evidence/minimap-desktop-beihai.jpg) and
[375px](evidence/minimap-mobile-dongcheng.jpg). No gameplay path, save,
production configuration, or RPG content changes.
