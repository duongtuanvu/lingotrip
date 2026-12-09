# UX06-B04 · Hotel lobby and contemporary HUD preview

Opt in with `/?interior=hotel&hud=modern`: go through the hotel door in Dongcheng to a 2.5D lobby with a physical cutaway opening, runner, reception desk and seating. Interact with Vương Lệ; return through the same transition and reload at the correct side. The original `to-hotel` / `leave-lobby` IDs, other labeled points, save schema and legacy/default renderer are unchanged. This is a lobby, not yet a guest room, hotel floor, or station migration.

The user identified floating shoes and dated UI on the previous screenshots. The opt-in interiors now reuse frame-specific sole contacts instead of relying only on the ambient shadow. The optional HUD replaces paper tones with cool blue/slate, puts the current location in the header instead of duplicating it on the game, and names the nearby list button “Quanh đây.” The minimap and accessible nearby list are retained. Compare with no `hud=modern` parameter. For the market combine it with `?layered=market&marketLayout=polish&marketLight=aisle`. None of these switches is on by default. This is a small HUD preview, not all of UX07 or the new Modern Chibi asset style.

## Verified in this batch

- Build, typecheck, lint and 174 Node tests passed; the hotel invariant covers every labeled position and the threshold, checks original IDs, and blocks standing inside the reception desk.
- Six Chromium cases passed on desktop and 375px emulation with local Worker/D1: hotel entry, reception dialog, return and reload; restaurant door regression; optional HUD, readable controls and nearby-list access. No WebKit or physical device evidence, and no deployments.
- Real screenshots: [desktop lobby](evidence/desktop-hotel-lobby-modern.jpg), [375px lobby](evidence/375-hotel-lobby-modern.jpg), [375px market HUD](evidence/375-market-hud-modern.jpg). Review the preview before considering global UI changes.

## Follow-up · recognizable modern architecture and objects

The revised preview separates the glass tower façade from the clickable street doorway. Inside, the original learning targets now render as their actual objects rather than repeated information stands: brushed-metal elevator doors, fabric sofa, separate chair, reception desk and accessories, washbasin, and linen storage. A cool stone floor, runner, and ground-contact shadows tie these props to the same projection and walkable geometry. The existing interactable IDs and save schema are unchanged.

Clicking or tapping the elevator doors opens the existing floor-directory lesson. Elevator travel to other floors, guest rooms, and default rollout are not part of this preview.

- Revised build, typecheck, lint, 174 unit cases and six local Chromium cases passed (desktop and 375px emulator). The hotel test taps the actual elevator doors on both viewports and verifies the lesson opens. The earlier mobile reload failure did not reproduce after rebuilding before the entire suite.
- Revised gameplay evidence: [desktop](evidence/desktop-hotel-physical.jpg), [375px emulation](evidence/375-hotel-physical.jpg). The exterior still uses the legacy street composition; the tower and lobby elevator still need architectural integration and a visual review. Physical mobile and WebKit remain unverified.

## Follow-up · lobby organized by purpose

The west wall now has a built-in, projection-aligned lift; next to the entrance is a separate waiting area with a sofa, chair, coffee table, and potted plant. The receptionist's counter keeps check-in fixtures together. Housekeeping items sit along the rear wall and guest-help devices share the east counter instead of sitting individually on the floor. A clear route from the entrance down the center passes between these zones. The changed positions affect only this opt-in lobby; interaction IDs, saved map data, and the legacy renderer are unchanged.

The floor-directory lesson still opens by tapping the lift doors; it does not change floors. Unit checks cover stable IDs, reachability of every existing labeled item, the clear central aisle, and counter collision. Desktop and 375px Chromium evidence: [desktop central aisle](evidence/desktop-hotel-zones.jpg), [mobile central aisle](evidence/375-hotel-zones.jpg).

## Follow-up · wall and floor alignment

The sofa and chair now meet the west wall, and the check-in cabinetry, linen cart, shelves and sink meet the rear wall. The service counter extends to the east cutaway wall. Cabinet faces, seating, feet, contact patches and collision now share the floor's world-axis projection; countertop objects sit on the same ledge rather than casting floor shadows. The lounge table remains intentionally in front of the seating. Existing IDs and dialogue remain intact.

This preview shows only the player as a character in the lobby. Vương Lệ is still the receptionist; the desk bell opens her dialogue, which remains available in the nearby-interactions list. Gameplay evidence: [desktop](evidence/desktop-hotel-wall-aligned.jpg) and [mobile 375px](evidence/375-hotel-wall-aligned.jpg).
