# UX06-B04 · Hotel lobby and contemporary HUD preview

Opt in with `/?interior=hotel&hud=modern`: go through the hotel door in Dongcheng to a 2.5D lobby with a physical cutaway opening, runner, reception desk and seating. Interact with Vương Lệ; return through the same transition and reload at the correct side. The original `to-hotel` / `leave-lobby` IDs, other labeled points, save schema and legacy/default renderer are unchanged. This is a lobby, not yet a guest room, hotel floor, or station migration.

The user identified floating shoes and dated UI on the previous screenshots. The opt-in interiors now reuse frame-specific sole contacts instead of relying only on the ambient shadow. The optional HUD replaces paper tones with cool blue/slate, puts the current location in the header instead of duplicating it on the game, and names the nearby list button “Quanh đây.” The minimap and accessible nearby list are retained. Compare with no `hud=modern` parameter. For the market combine it with `?layered=market&marketLayout=polish&marketLight=aisle`. None of these switches is on by default. This is a small HUD preview, not all of UX07 or the new Modern Chibi asset style.

## Verified in this batch

- Build, typecheck, lint and 174 Node tests passed; the hotel invariant covers every labeled position and the threshold, checks original IDs, and blocks standing inside the reception desk.
- Six Chromium cases passed on desktop and 375px emulation with local Worker/D1: hotel entry, reception dialog, return and reload; restaurant door regression; optional HUD, readable controls and nearby-list access. No WebKit or physical device evidence, and no deployments.
- Real screenshots: [desktop lobby](evidence/desktop-hotel-lobby-modern.jpg), [375px lobby](evidence/375-hotel-lobby-modern.jpg), [375px market HUD](evidence/375-market-hud-modern.jpg). Review the preview before considering global UI changes.
