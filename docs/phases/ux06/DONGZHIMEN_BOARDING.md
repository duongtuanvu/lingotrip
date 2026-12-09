# UX06-B07 · Physically board the train at Đông Trực Môn

At the default layered platform, click or tap the actual train entrance.
The player approaches a reachable point on the platform and crosses by
the boarding interaction, not by walking across the tracks. The visible
opening, threshold markings and hit target are aligned at the carriage.
The small stationary vestibule has a bench, transfer sign and a sealed
far gate. Use its physical door to return to the correct platform location.

This is boarding and exiting a stationary train, not train scheduling,
driving, interstation travel, a fare change or a new main destination.
The airport and city routes and old ticket lesson remain intact, as do
all pre-existing IDs. The legacy station does not get a new portal; an
existing cabin save may still return safely to the legacy station.

The vestibule is independently authored in Tiled JSON, belongs to the
existing Beijing experience and persists its own local position without
changing the ten main destination slots. Signs have local Vietnamese
descriptions. There are no new network dependencies, D1 migrations,
Mandarin releases or generated AI systems.

Local verification on the candidate branch: **30 Node PASS**, build,
lint, content validation and offline asset audit. **2/2 new Chromium cases**
used mouse and 375px emulated touch on real doors, were served by the warm
service worker, verified visibly blocked tracks, read the sign, reloaded
the cabin position and preserved the guest/wallet. **4/4 existing station
cases** passed on the final build: ticket kiosk, physical airport and
city exits, and persistence. The initially chosen track test coordinates
hit nearby visible art; the final check uses exposed track. The first
boarding target was offset onto the platform; it now uses the art of the
actual door while pathfinding retains the safe platform approach.
No whole-main replay, production deployment, real-phone or Safari claim.

Actual browser captures: [desktop](evidence/desktop-dongzhimen-train-vestibule.jpg)
and [375px](evidence/375-dongzhimen-train-vestibule.jpg).

After the separate Safari hotfix merged into main, both boarding/offline
browser cases also passed on the rebased candidate with the v2 worker.
This batch does not change that worker.
