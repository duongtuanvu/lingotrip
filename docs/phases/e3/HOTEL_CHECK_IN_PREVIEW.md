# Optional hotel check-in practice

Use the Cartoon map with map actions preview enabled. At the Beijing hotel, speak to Vương Lệ, complete the reservation-booking conversation, and follow the guide to the existing card tray. The first visit does not issue a card automatically. Select the practice card, then take the existing path to the floor directory, choose floor 2 and use the existing guest-room portal. The way back and the legacy hotel are unchanged.

The rehearsal has three transient states: awaiting the successful conversation, ready to collect, collected. Only the completed Wang scenario unlocks collection. Retry branches and repeat attempts do not issue a second card. The card is a practice UI state, not a quest/inventory item, actual hotel access control, reservation, payment, or stored personal document. Reloads reset the rehearsal; existing rooms, collections, saves and lessons remain accessible. The flow grows from the existing navigation rather than creating a second elevator or placing an unwalkable object.

## Verification

Scoped unit tests passed (2/2), TypeScript and production build passed, and the check-in path passed locally on Chromium desktop and 375px touch emulation. The additional historical UX06/E3 specs did not all pass in the local isolated preview; observed failures included clicking an old floor-directory position and a legacy-street walk tolerance. These checks run without the new preview opt-in. The untouched v4 package also reproduced historical hotel failures. Worker-backed lessons, real devices and production were not tested.

Serial follow-up: all six historical E3/UX06 cases passed on both the original v4 baseline and the exact first #269 head. The combined build with Market and Dongzhimen then passed 8 Node cases and all 10 scoped Chromium desktop/375px cases, including both new hotel playthroughs. The original tests were not weakened. Production and physical-device verification are separate.
