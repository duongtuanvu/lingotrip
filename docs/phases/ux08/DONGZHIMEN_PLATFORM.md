# UX08-B03 · Layered Đông Trực Môn station pilot

Open `/?station=layered` and travel to Đông Trực Môn. The station has a separate train and track strip, a marked platform edge, a walkable concourse, ticket machines, card gates, bench seating, a staff counter and two exit frames. Prop geometry uses the same floor projection as the hotel and restaurant; the track strip is excluded from navigation. The design keeps the station's own transit palette.

The station uses all the authored IDs and keeps the Airport and Đông Thành portal links. This is a station navigation and visual migration, not a new train boarding system. Held to the preview flag until the default rollout. Legacy scenes, quests and server are unchanged. Local restored positions on the station platform use the existing client-side recovery path.

Local: build, lint, 179 unit tests and 12 Playwright Chromium cases passed with Worker/D1. Click/touch the ticket machine and both physical exits; reload local station-only positions. Regression: default hotel and restaurant routes/offline. [Desktop](evidence/desktop-station-platform.jpg), [375px](evidence/375-station-platform.jpg); physical mobile and WebKit unverified.
