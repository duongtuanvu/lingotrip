# E1 Modern Street · authentic strolling pedestrian

Apply `street-stroller.patch` over #229 `lingo-e1-refresh-candidate`.
Files in `street-stroller-files.txt` are the only ones to integrate.
Only Visual Lab changes; no default gameplay or production edits.

One original female pedestrian visibly distinct from the player. Two
actual projected directions, six pose frames and matching idle per
heading, anchored under her actual body with foot shadow and sorted at
floor depth. Geometry sampled across the actual sidewalk lane and
every movement uses core collision. Walk is driven by resolved distance,
with pause at route ends and bystander stops near the player. Manual
disabled or reduced motion uses genuine idle at current position and
does not touch player controls or position. No dynamic obstacle or
interactions by design; no claims for Metro, vehicles, quests or frame cost.
Asset pack is 74,052 bytes, local and Street-only. See actual desktop/375
browser evidence, not static render mockup. Public/production approval
or hosting unchanged.

Verification: strict tsc and Vite build; full Node Lab scope 30/30
(including 3 new geometry/collision/immutability tests); new Chromium
cases 4/4 desktop / 375 px emulation. New browser cases check both
directions/frames, core-valid positions, manual stop/resume, reduced
motion, room departure cleanup and unchanged user position. Not a
physical iPhone test.
