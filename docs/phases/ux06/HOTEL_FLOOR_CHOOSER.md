# UX06-B08 · Use the hotel's floor directory to reach the guest room

At the layered lobby lift, the existing floor-directory lesson remains
available. It also offers an accessible floor picker. The current floor
is clearly shown and cannot be selected again. Choosing “Phòng nghỉ (tầng
2)” closes the guide and asks the character to follow the actual safe
path to the room door. Room entry and return use the same geometry and
stable ports as B06. The existing directory on the legacy map remains
unchanged. This is wayfinding and a playable transition, not a moving
elevator simulation or an upstairs floor-selector duplicate.

Local verification: **12/12 scoped Node** with TypeScript, build and
targeted lint. **4/4 Chromium cases** on desktop and 375px emulated touch
use the real lift interaction, keyboard/touch choice, safe room spawn,
physical return and legacy negative. Online vocabulary content is
unchanged; the local client-only route tests did not re-test Worker audio.
No production, physical Safari, data schema or whole-main regression
claim.

Actual captures: [desktop](evidence/desktop-elevator.jpg) and
[375px](evidence/mobile-elevator.jpg).
