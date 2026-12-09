import { test } from "node:test";
import assert from "node:assert/strict";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, route } from "../packages/core/world.ts";
import {
  londonCafeFurniture,
  londonCafeInterior,
  usesLayeredLondonCafe,
} from "../apps/web/src/london-cafe-interior.ts";

test("London café proportions preserve learning objects, Sam and the Tube doorway", () => {
  const original = worldById.get("london-cafe")!,
    next = londonCafeInterior(original);
  const legacy = original.entities.map((e) => [
    e.id,
    e.label,
    e.kind,
    e.target,
  ]);
  assert.equal(usesLayeredLondonCafe(original.id, ""), true);
  assert.equal(usesLayeredLondonCafe(original.id, "?londonCafe=layered"), true);
  assert.equal(
    usesLayeredLondonCafe("london-tube", "?londonCafe=layered"),
    false,
  );
  assert.equal(usesLayeredLondonCafe(original.id, "?londonCafe=legacy"), false);
  assert.equal(usesLayeredLondonCafe(original.id, "?londonCafe=other"), true);
  assert.equal(usesLayeredLondonCafe("restaurant", ""), false);
  assert.deepEqual(
    next.entities
      .slice(0, legacy.length)
      .map((e) => [e.id, e.label, e.kind, e.target]),
    legacy,
  );
  assert.ok(canStand(next, next.spawn));
  for (const e of next.entities) {
    const size = londonCafeFurniture.size(e.id);
    if (size && e.kind !== "portal")
      assert.equal(canStand(next, e), false, e.id);
    if (!e.label) continue;
    const point = next.navigation!.approaches[e.id];
    assert.ok(point, e.id);
    assert.ok(
      distance(
        route(next, next.spawn, point, 0.12).at(-1) ?? next.spawn,
        point,
      ) < 0.18,
      e.id,
    );
  }
  assert.ok(canStand(next, { x: 2.7, y: 10.57 }), "threshold is open");
  assert.equal(
    canStand(next, { x: 4.15, y: 10.57 }),
    false,
    "cutaway wall is solid",
  );
  assert.equal(
    londonCafeInterior(worldById.get("london-tube")!),
    worldById.get("london-tube"),
  );
});
