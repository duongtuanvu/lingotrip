# UX09-B32 — Nearby accessibility descriptions and results

The Nearby list remains an alternative to direct mouse and touch movement.
Before the change, the visible action, role or destination, and quest/visited
tags were not part of the button's accessible description. The original
desktop app returned an empty description for Lý Mai while her role and quest
target were visible. There was no persistent status for search results.

Each button now keeps its exact authored label as its accessible name, and
references its visible action and available metadata in a description. For
example, Lý Mai is still named “Lý Mai”, and her description in the arrival
quest is “Nói chuyện Nhân viên sân bay Mục tiêu”. Stable per-panel and per-row
IDs do not change as filters remove or restore rows. The arrow remains
decorative. Sorting, filtering and world interactions are unchanged.

One polite status region remains mounted while the menu is open. It reports
the count once a player engages with search, including when the query is
cleared, or uses the existing visible no-results wording. It is quiet when
the initial nonempty list opens. It does not add a second rendered message.
After the player has focused or edited the search field, a dynamic decrease
in available points cannot remove the input mid-search; it can still be
edited or cleared during that menu session.

## Verify

```sh
npm run build
npm run test:e2e -- --workers 1 'ux09-nearby-accessible-results|nearby.spec|ux09-gameplay-accessibility'
```

The focused tests check exact names and computed descriptions for a quest NPC,
a visited object and a portal with destination; stable and unique source IDs;
accent-free filtering; a single persistent status; clearing with keyboard;
result activation by keyboard or touch and restoration of focus after
dismissal. Chromium's accessibility semantics are not a certification of
screen-reader voice behavior or physical phone support.

## Measured result

The baseline was the main app after #183
(`5efaaef6f083626395c1f72d5da971f4ff0cca89`), with the independent #184
tooling files overlaid for the candidate build. On unmodified Chromium
desktop, both new cases failed as expected: the real named quest NPC's
computed description was empty, and there was no status node while the
list was populated.

The candidate production build/typecheck and scoped lint/format **PASS**.
On Chromium 158 with one worker, **14 passed, 2 intentionally skipped**
(50.8 seconds). All four new cases passed across desktop 1280×720 and touch
375×812. Both skips are the existing desktop exclusion of the touch-only
320px and 375px HUD tests; both passed on the touch project. Existing
Nearby filtering, keyboard/motion, focus restoration and touch movement
assertions were not changed. The active-query retention guard is not a
separate synthetic dynamic-entity test. WebKit, physical devices, production
and assistive hardware were not verified in this batch.

An integration pass with the B30 and B31 tools included also passed
repository-wide typecheck, lint, format, content validation and all **245
Node tests**. This does not count as a full Chromium replay.
