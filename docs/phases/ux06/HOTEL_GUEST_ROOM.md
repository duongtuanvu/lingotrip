# UX06-B06 · A playable hotel guest room

The default layered hotel lobby now has a separate wooden door for the guest
room. Clicking or tapping its visible frame takes the player to an interior
with a bed, floor lamp, window, curtains, wardrobe, air conditioner, desk,
chair, washbasin, and a clear central aisle. The lobby's lift remains the
existing floor-directory learning target; this batch does not simulate a
moving elevator or add a floor selector. The door inside the room returns
to the corresponding lobby threshold.

The room has its own real collision shapes and fixed approach points. Wall
fixtures do not create invisible floor obstacles. Visual geometry,
contact shadows, walking and hit targets use the same world coordinates.
Reaching an authored approach now opens large furniture correctly even when
its center is beyond the legacy interaction radius.

The ten main Beijing destinations and fourteen existing world IDs and order
are unchanged. The room is a Beijing side interior, with its own durable
position and a safe return to the legacy lobby when that option is selected.
Existing currency, quests, NPC interactions and London progress are retained.
No D1 migration or new runtime AI dependency.

The nine room objects have attached Mandarin learning targets through the
existing revision-verified release feed. The local offline fallback is a
Vietnamese description of the actual object. It does not copy or persist a
released card from the network. There is no change to revocation, storage
or precache policy.

## Verification

Use the candidate branch. Run the affected hotel, layered save, release and
offline checks only; this is not a full main regression.

```sh
npm run build
npm run validate
node scripts/check-offline-assets.ts
node --test tests/{hotel-interior,hotel-guest-room-content,hotel-guest-room-geometry,world-perspective,world-save-compatibility-matrix,beijing}.test.ts
npm run test:e2e -- 'ux06-hotel(-guest-room)?\.spec' --workers 1
npm run test:e2e:worker -- 'hotel-guest-room-vocabulary.spec' --workers 1
```

The initial browser check exposed an overlap with the existing lift, so the
new doorway was moved farther up the west wall. The next check exposed the
large-bed approach finishing outside the old radius; the implementation
now uses its authored approach through movement completion. Both findings
were tracked separately from final checks.

No production deployment, physical-phone, Safari or WebKit result.

Final local evidence: **33/33 scoped Node**; build, content validation, lint,
offline package (14 legacy pairs plus one layered-only room), Wrangler
dry-run and local Worker/D1 integration passed. On Chromium, **4/4 new
client cases**, **4/4 unchanged lobby cases** and **2/2 live vocabulary cases**
passed across desktop and 375px emulated touch. The latter use the local
Worker, while the offline cases load the app from its real service worker.
The client-only fallback run deliberately has no Worker API and checks
the local Vietnamese clue instead. Earlier browser failures and fixture
corrections are not included in those final pass counts.

Actual in-game screenshots: [desktop](evidence/desktop-guest-room.jpg) and
[375px touch emulation](evidence/375-hotel-guest-room.jpg).
