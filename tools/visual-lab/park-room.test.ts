import { strict as assert } from "node:assert";
import { test } from "node:test";
import { canStand, route } from "../../packages/core/world.ts";
import { bench, lamp, parkRoom, planter, tree } from "./park-room.ts";
import { roomGeometry, rooms } from "./rooms.ts";

test("grounded props have blocked footprints but paved approaches remain connected", () => {
  const geometry = roomGeometry(parkRoom);
  for (const item of [bench, lamp, tree, planter]) {
    assert.equal(canStand(geometry, item.visualAnchor!), false, item.id);
    assert.ok(canStand(geometry, item.approach), item.id);
    const path = route(geometry, parkRoom.spawn, item.approach);
    assert.ok(
      path.length > 0 && path.every((p) => canStand(geometry, p)),
      item.id,
    );
  }
  const around = route(geometry, { x: 4.55, y: 1.84 }, { x: 4.55, y: 5.62 });
  assert.ok(
    around.some((p) => p.y > 2.5 && p.y < 5.34 && (p.x <= 3.05 || p.x >= 6.06)),
  );
  assert.equal(canStand(geometry, { x: 4.6, y: 4.65 }), false);
  assert.equal(
    Object.values(rooms)
      .flatMap((r) => r.props)
      .some((p) => p.exit === "park"),
    false,
  );
});
