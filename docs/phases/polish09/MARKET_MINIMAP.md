# POLISH09-B02 · Spatial market minimap

The expanded market now draws a miniature of its 22 × 17 world: the main and north aisles, east and west connections, service area, large obstacles, Hutong entrance and Tôn Mỹ's position. A marker shows the active route objective when it has a target in this world. The player marker reads the accepted in-world position, not the differently scaled legacy profile coordinates. Position updates only the SVG marker while walking; the map layout is memoized, and no server or save-format work is introduced.

The small map remains a button that opens the existing accessible Journey Map. Other maps retain the old mini display. Ambient NPCs on the move are not continuously tracked by this batch. World geometry, quest rules and old saves are unchanged.

Actual gameplay captures: [375px](evidence/375-market-minimap.jpg) · [desktop](evidence/desktop-market-minimap.jpg). Physical devices remain unverified.

Local PASS: build, lint, format, 166 Node and 8 Chromium cases. The spatial map test follows the new player position on a real move and reload and checks portal/obstacle geometry and the ordinary journey-map dialog.
