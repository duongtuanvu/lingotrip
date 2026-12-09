# UX08-B16 · Beihai island and waterfront

Open `/?beihai=layered` and travel to Công viên Bắc Hải. The old perspective map remains the default.

The lake is painted from world geometry and cannot be walked across. Shoreline railings lead to a real footbridge with protective rails and a walkable island. The compact white pagoda is a stylized landmark, not a reconstruction or a new history lesson. A moored boat and visitor pier, rest bench, shelter, exercise fixture and ticket-like entrances are separate projected objects rather than baked scenery. Both original travel links and all names, lessons, NPC identities and progress IDs are preserved.

The layout uses a shared projection and authoritative collision rectangles. Local saves recover when switching a layered-only coordinate back to the legacy map; the server schema and unrelated renderer behavior are unchanged.

## Evidence

- [Desktop waterfront](evidence/desktop-beihai-lakeside.jpg) · [375 px waterfront](evidence/375-beihai-lakeside.jpg)
- [Desktop island](evidence/desktop-beihai-island.jpg) · [375 px island](evidence/375-beihai-island.jpg)
- Physical mobile hardware, Safari and production deployment are not verified.

Integrated with Phố Đông Thành on `41882c2`: build/typecheck, lint and 194 unit tests PASS. Chromium on desktop and 375px with the local Worker: 12/12 (four Bắc Hải and eight Đông Thành scenarios). Physical iPhone and production remain unverified.
