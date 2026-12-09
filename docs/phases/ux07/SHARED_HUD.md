# UX07-B01 · Shared HUD across all areas

The hotel-approved modern HUD is the default in all 14 maps, including London and the legacy tutorial. It puts the current location in the heading, keeps the guest name in the profile control, and keeps the map and the "Quanh đây" entry point accessible. Use `?hud=legacy` as a visual compatibility fallback. Existing renderer and preview flags, geometry, save data and interaction IDs are unchanged.

The UI rollout does not count as converting a map's artwork or collision. The hotel preview remains opt-in while legacy save positions and the adjacent outdoor entry get an explicit rollout check. Next: verify the hotel/default transition; then reuse projected, wall-aligned assets on restaurant service and the other spatial batches. Use actual floor geometry and routes for each map, not a copy of the hotel.

Actual gameplay evidence: [London café desktop](evidence/desktop-london-cafe-hud.jpg), [Bắc Kinh arrivals on Chromium at 375px](evidence/375-pek-arrivals-hud.jpg). Both still render legacy art under the new HUD.

Verification: build/typecheck, lint, content validation, 175 unit tests and 48 Chromium cases passed locally (desktop + 375px, with Worker/D1). The 48 include 28 per-map view/control cases and regression scenarios for the offline shell, saved profile, keyboard/touch, doors and dialogs. WebKit and physical mobile are unverified.
