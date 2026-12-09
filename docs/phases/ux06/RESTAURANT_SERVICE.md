# UX06-B02 — physical service props and wrong-meal quest

- Base `1870eb2dbf0b246b52ed6f07a34077316d2c75ba` (PR #86), branch `feature/ux06-b02-restaurant-service`.
- New authored preview-only SVGs make the pickup stand with a red food tray look different from the open tabletop menu and general service counters. The pickup was originally behind the doorway in screen projection; move only that preview prop into a clear adjacent aisle. The entity ID and legacy location are unchanged.
- Direct mouse/touch on the newly painted counter body determines the clue. A visit to the menu or place setting cannot substitute. Real browser sequence: inspect the clue, reload, reject the unrelated answer, then request the correct meal and grant one reward. The two door round trips still pass.
- Targeted local four Chromium scenarios pass (desktop and emulated 375 px). Actual device not tested. [Desktop](evidence/desktop-service.jpg) · [375px gameplay](evidence/375-service.jpg).
- The cutaway remains a pilot: the doorway should visually join a wall rather than read as a free-standing frame. Hotel and station interiors are later batches. Default and legacy flow unchanged; no production rollout.
