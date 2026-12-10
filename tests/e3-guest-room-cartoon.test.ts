import assert from "node:assert/strict";
import test from "node:test";
import { statSync } from "node:fs";

import { guestRoomCartoonAtlas } from "../apps/web/src/guest-room-cartoon-atlas.ts";
import { usesGuestRoomCartoon } from "../apps/web/src/guest-room-cartoon.ts";
import {
  hotelGuestRoom,
  hotelGuestRoomApproach,
  hotelGuestRoomFurniture,
  hotelGuestRoomGrounded,
} from "../apps/web/src/hotel-guest-room.ts";
import { worldById } from "../packages/core/content.ts";

test("Cartoon is scoped to the guest room and on by default", () => {
  assert.equal(usesGuestRoomCartoon("hotel-guest-room", ""), true);
  assert.equal(
    usesGuestRoomCartoon("hotel-guest-room", "?visual-style=classic"),
    false,
  );
  assert.equal(usesGuestRoomCartoon("hotel", "?visual-style=cartoon"), false);
  assert.equal(
    usesGuestRoomCartoon("restaurant", "?visual-style=cartoon"),
    false,
  );
  assert.equal(
    usesGuestRoomCartoon("hotel-guest-room", "?visual-style=cartoon"),
    true,
  );
});

test("all three grounded objects preserve IDs, footprints and reachable approach points", () => {
  const room = hotelGuestRoom(worldById.get("hotel-guest-room")!);
  let bytes = 0;
  for (const [id, [u, v, width, height]] of Object.entries(
    guestRoomCartoonAtlas,
  )) {
    assert(room.entities.some((entity) => entity.id === id));
    assert(hotelGuestRoomGrounded(id));
    assert(hotelGuestRoomFurniture.size(id));
    assert.deepEqual(
      room.navigation?.approaches[id],
      hotelGuestRoomApproach(id),
    );
    assert(room.navigation?.footprints[id]);
    assert(u >= 0.4 && u <= 0.6 && v > 0.35 && v < 0.99);
    assert(width >= 10 && height > 40);
    bytes += statSync(
      new URL(
        `../apps/web/public/art/guest-room-cartoon/${id}.webp`,
        import.meta.url,
      ),
    ).size;
  }
  assert.equal(Object.keys(guestRoomCartoonAtlas).length, 3);
  assert(bytes > 1000 && bytes < 120_000);
});
