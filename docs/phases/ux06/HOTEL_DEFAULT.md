# UX06-B05 · Default hotel lobby and local save compatibility

The approved modern lobby and Dongcheng doorway are now selected by default without requiring a preview URL. The original perspective renderer remains available with `?hotel=legacy`. The previously used `?interior=hotel` URL still opens the layered lobby. This is the lobby only, not a guest room or rideable elevator.

Local restore checks coordinates against the active hotel renderer. Old in-bounds saved positions blocked by new furniture recover to a walkable position in the same room. Positions only walkable in the new lobby survive reloads and remain valid for local inventory migration; choosing the legacy fallback can relocate a player to the old lobby spawn without clearing profile, prior interactions or wallet. Malformed/out-of-bounds saves still fail validation. The Worker/sync validator is unchanged when no local resolver is supplied.

Default entry/exit use existing portal IDs. The guest still taps the elevator for the floor-directory lesson and the reception bell for Vương Lệ. Cache rules include the static and generated assets. No production deployment is performed in this batch.

See the [approved desktop aisle](evidence/desktop-hotel-wall-aligned.jpg) and [375px aisle](evidence/375-hotel-wall-aligned.jpg). Visual layout is unchanged from the approved screenshots.

Local verification: build/typecheck and lint passed; 176 unit tests, 12 Chromium scenarios (desktop and 375px emulation), and Worker+D1 local integration passed. Chromium verified direct entry, bell and lift, return to the street, layered-only offline reload, retained old progress, and the legacy fallback. No physical device or WebKit evidence.
