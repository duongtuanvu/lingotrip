# UX07-B02 · Spatial minimaps for hotel and station interiors

The hotel lobby, guest room, Đông Trực Môn platform, and train vestibule
now use a top-down minimap drawn from their actual layered navigation
geometry. It shows walkable floor, fixed footprints, doors and the player
instead of unrelated dots. The station's rails are left outside the
walkable shapes, and its new boarding door is shown. The guest-room
bathroom screen and vestibule gate use the same footprints as navigation.

The current player marker updates with game position; a visible local
quest target is distinguished from ordinary fixtures. Hidden or inactive
objects are not added to the map. The larger journey map remains
available through the same accessible button, and the existing market
minimap and legacy renderer fallbacks are unchanged.

Local candidate verification: **10 Node PASS**, build and targeted lint.
**8 Chromium cases PASS** on desktop and 375px emulated touch, covering the
four layouts, movement, focus and keyboard opening of the larger map;
the existing hotel and station legacy URLs show their fallback.
No gameplay geometry, profile schema, RPG or deployment changes.
Physical devices and Safari remain unverified.

Actual browser captures: [desktop hotel](evidence/desktop-spatial-hotel.jpg)
and [375px station](evidence/375-spatial-station.jpg).

The candidate's broader Node check found strict registry and release
inventory expectations left at earlier counts. The test expectations
now include the exact train vestibule ID and the four already-published
guest-room words and nine linked objects. Pinyin evidence is still
checked for every term, including the four new exact entries. The final
candidate passed **272/272 Node tests**; no full browser replay on main.
