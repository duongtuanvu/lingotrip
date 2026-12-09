# UX09-B13 — Make the market conversation easy to start

## Evidence and scope

During UX09-B12, the initial Tôn Mỹ panel at 1280×720 showed only about
16.1% of “Bắt đầu hội thoại” before scrolling. The shop and lesson tabs
were above the dialogue card; the short dock did not imply that its main
action was below the fold.

The layered market's existing vendor conversation is now first after the
speaker header. It is rendered once with the same state, authored wording,
quest and close callbacks. The shop, tabs and learning resources remain
reachable in the same scrollable panel. The general and vendor intro panel
height cap is unchanged, and the B12 rules for later reply choices are
untouched. Only introductory paragraph spacing is tightened for this dock.

## Verification plan

- Verify the start action is fully in view before any action that could scroll
  it, on 1280×720 and 375×812 and separately on touch 320×640.
- Exercise the start with Tab + Enter and actual coordinate touch.
- Retain the unchanged city conversation regression, and verify that the
  shop can still open and the lesson tabs can switch.

## Observed result

Chrome/Chromium 158 plus the real local Worker: **5 PASS, 1 intentional desktop skip** of the touch-only 320px case. Actual start controls were visible before scrolling at 1280×720, 375×812 and 320×640. Tab/Enter and coordinate touch activated the conversation; both reply buttons stayed visible. The shop and lesson tabs were still accessible and the compact cap remained unchanged. The existing Market Worker cases passed without changed assertions. Build/typecheck, scoped ESLint and Prettier passed. [Actual 375px intro capture](evidence/market-conversation-intro-375.png). Physical device, Safari and production remain unverified.
