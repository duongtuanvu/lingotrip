# UX08-B06 · Convenience store spatial preview

Open `/?convenience=layered` and enter the convenience store from Đông Thành. The preview separates wall-backed beverage, dairy, snack and care shelving from two low gondolas. The central aisle leads to a checkout, with the price board, payment terminal and receipt holder physically mounted on the counter; the returns counter carries the price example. Enter and leave using real glass door bodies.

Fixture silhouettes, feet and collision footprints share the floor projection. The shopkeeper Kiều Tân, every learning interaction, the original portal IDs/targets and journal progression remain. The new checkout base adds collision, not an extra vocabulary target or NPC. The client recovers existing door/aisle coordinates without changing save schemas. No changes to production, APIs, quest content, sync or database.

This is an opt-in spatial preview; the legacy convenience renderer remains the default. Nothing here is a fresh shop economy or procurement feature.

## Verification

- Local Vite, Worker and D1; Chromium desktop and 375 px touch emulation: all 4 cases passed. Direct click/tap on the door enters the shop, the save resumes at the entry, the physical exit returns to the pavement, and a direct card-terminal interaction opens its learning content from the walkable aisle.
- Physical mobile hardware and Safari: unverified.
- Browser captures: [desktop store](evidence/desktop-convenience-preview.jpg), [desktop checkout](evidence/desktop-convenience-checkout.jpg), [375 px store](evidence/375-convenience-preview.jpg), [375 px checkout](evidence/375-convenience-checkout.jpg).

Integrated on the latest main (preserving the PEK airport pilot): build/typecheck, lint and 184 unit tests passed. Six Chromium cases passed across desktop and 375px against local Worker/D1, including both store flows and the airport-only offline save regression.
