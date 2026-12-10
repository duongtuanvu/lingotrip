# Lab HUD · Sơ đồ khu vực theo hình học thật

Apply `minimap.patch` after the canvas-first HUD shell. Only the files in
`minimap-merge-files.txt` belong to this delta. No engine, room data,
art, real save, Studio or game-default change. No minimap click-to-move
feature claimed: nearby and the original world continue to provide
actual walking interactions.

- Sơ đồ redraws the active room from `roomGeometry` and the same
  `canStand` used for collision. Samples half-tile centers (not a pixel
  representation of the room): slate background, lighter walkable
  tiles, circle for actual player position, squares at reachable door
  approaches.
- Reachable doors use the actual geometry, current player position,
  canonical route and arrival tolerance. Objects that are not doors
  are never labelled as routes. A disconnected test fixture excludes
  an otherwise valid door.
- Reads the real Lab's `data-room`, `data-position`, `data-ready`,
  without adding a game engine or fake actor state. Only refreshes
  route set on half-tile cell/room changes; cache for static geometry,
  and the SVG circle moves without rebuilding layers every frame.
- Same reachable door list exposed as visible text. No extra focus
  traps, no repeated announcement on movement; ordinary focus/ESC
  uses same HUD code. Reduced-motion and safe-area handling are
  inherited from the shell. Camera and map are independent by design.

Tests: run `node --test tools/visual-lab/minimap-model.test.ts` and the
existing Lab Playwright config filtered by `minimap.spec.ts`. Used
Chromium desktop and 375 px touch emulation, not actual iPhone.
Evidence from the built browser is staged under `evidence/minimap/`.
No hosting, deployment or approval claims.

Verified Node 22/22 overall (including 3 geometry minimap tests),
strict TypeScript, Vite production build, scoped Prettier, and Git
apply check. Chromium minimap route Street → Store: 2/2, actual mobile
interaction emulation at 375 px and desktop. Screenshots depict the
live built Lab in both places, not standalone concepts. Built Lab
still emits Vite's pre-existing large Phaser chunk warning.

HUD viewport regression 6/6 Chromium: 1280×720, 375×812, 320×568,
768×1024, 1024×768 and 568×320. Short landscape compresses the header
and gives only the Nearby drawer slightly more scrolling height; existing
canvas and reachability assertions are unchanged.
