import { test } from "node:test";
import assert from "node:assert/strict";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, route } from "../packages/core/world.ts";
import { browserSavePosition } from "../apps/web/src/save.ts";
import {
  convenienceDeparture,
  convenienceEntry,
  convenienceExterior,
  convenienceFixtureHeight,
  convenienceFurniture,
  convenienceInterior,
  convenienceThreshold,
  isConvenienceDoor,
  usesLayeredConvenience,
} from "../apps/web/src/convenience-interior.ts";
const flag = "?convenience=layered";
const base = worldById.get("convenience")!;
const world = convenienceInterior(base);
test("convenience store preserves every authored learning target, link and shopkeeper", () => {
  assert.deepEqual(
    world.entities
      .slice(0, base.entities.length)
      .map(({ id, label, target }) => [id, label, target]),
    base.entities.map(({ id, label, target }) => [id, label, target]),
  );
  assert.ok(usesLayeredConvenience(base.id, ""));
  assert.ok(usesLayeredConvenience(base.id, flag));
  assert.ok(!usesLayeredConvenience(base.id, "?convenience=legacy"));
  assert.ok(!usesLayeredConvenience("restaurant", flag));
  assert.ok(isConvenienceDoor("dongcheng", "to-shop", flag));
  assert.ok(isConvenienceDoor("convenience", "back-shop", flag));
  assert.ok(!isConvenienceDoor("dongcheng", "to-hotel", flag));
  assert.ok(!isConvenienceDoor("dongcheng", "to-shop", "?convenience=legacy"));
  const street = worldById.get("dongcheng")!,
    preview = convenienceExterior(street, flag);
  assert.deepEqual(
    preview.entities.map((e) => e.id),
    street.entities.map((e) => e.id),
  );
  assert.equal(
    preview.entities.find((e) => e.id === "to-shop")?.x,
    street.entities.find((e) => e.id === "to-shop")?.x,
  );
  assert.equal(convenienceExterior(street, "?convenience=legacy"), street);
  for (const item of world.entities.filter((x) => x.label)) {
    const at = world.navigation!.approaches[item.id];
    assert.ok(at, item.id);
    assert.ok(
      distance(
        route(world, convenienceEntry, at, 0.11).at(-1) ?? convenienceEntry,
        at,
      ) < 0.17,
      item.id,
    );
    if (item.kind === "object")
      assert.ok(convenienceFurniture.size(item.id), item.id);
  }
});
test("wall furnishings, checkout and thresholds share navigation and rendering positions", () => {
  const foot = world.navigation!.footprints;
  for (const id of ["chiller", "snack-shelf", "snack-display", "labels"])
    assert.ok(Math.abs(foot[id]!.top) < 1e-6, id);
  for (const id of ["bottle-rack", "toiletry-shelf"])
    assert.ok(Math.abs(foot[id]!.left) < 1e-6, id);
  for (const id of ["cashier-board", "card-reader", "receipt-holder"]) {
    assert.equal(convenienceFixtureHeight(id), 32);
    assert.equal(foot[id], undefined);
  }
  for (const id of ["shelves", "shelves2", "shop-checkout"])
    assert.ok(!canStand(world, world.entities.find((e) => e.id === id)!));
  const { x, y } = convenienceThreshold;
  assert.ok(canStand(world, { x, y: y + 0.18 }));
  assert.ok(!canStand(world, { x: x + 2, y: y + 0.18 }));
  assert.ok(
    canStand(
      {
        ...worldById.get("dongcheng")!,
        entities: worldById.get("dongcheng")!.entities.filter((e) => e.label),
      },
      convenienceDeparture,
    ),
  );
  for (let y = 2.75; y < 8.7; y += 0.25)
    assert.ok(canStand(world, { x: 5.7, y }), String(y));
  const newOnly = { x: 4.7, y: 4.7 };
  assert.ok(!canStand(base, newOnly));
  assert.ok(canStand(world, newOnly));
  assert.deepEqual(browserSavePosition(base, newOnly, flag), newOnly);
  assert.deepEqual(browserSavePosition(base, newOnly, ""), newOnly);
  const recovered = browserSavePosition(base, base.spawn, "");
  assert.ok(recovered && canStand(world, recovered));
  assert.equal(browserSavePosition(base, { x: 999, y: 999 }, ""), null);
  assert.deepEqual(
    browserSavePosition(base, newOnly, "?convenience=legacy"),
    base.spawn,
  );
});
