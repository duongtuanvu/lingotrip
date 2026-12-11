import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, route } from "../packages/core/world.ts";
import { designMarketFloor } from "../apps/web/src/market-floor-plan.ts";
import { marketCartoonProp } from "../apps/web/src/market-cartoon.ts";
import { recoverMarketPosition } from "../apps/web/src/market-navigation.ts";
import { atLifeMarketFoodStation } from "../apps/web/src/life-market-food-cart.ts";

const base = worldById.get("market")!;

test("six counters in two rows have aligned sellers and connected customer approaches", () => {
  const world = designMarketFloor(base, "");
  assert.ok(world.navigation);
  const positions = [
    "fruit-crate",
    "vegetable-crate",
    "dry-goods",
    "seasonal-fruit",
    "greens-shelf",
    "aromatics",
  ];
  const attendants = [
    "sun",
    "market-vegetable-attendant",
    "market-dry-goods-attendant",
    "market-seasonal-attendant",
    "market-greens-attendant",
    "market-aromatics-attendant",
  ];
  for (const [index, id] of positions.entries()) {
    const counter = world.entities.find((e) => e.id === id)!;
    const seller = world.entities.find((e) => e.id === attendants[index])!;
    assert.equal(counter.kind, "object");
    assert.equal(seller.kind, "npc");
    assert.equal(counter.x, seller.x);
    const footprint = world.navigation.footprints[id]!;
    const customer = world.navigation.approaches[id]!;
    if (index < 3) {
      assert.ok(seller.y < footprint.top && customer.y > footprint.bottom);
    } else {
      assert.ok(seller.y > footprint.bottom && customer.y < footprint.top);
    }
    assert.ok(!canStand(world, counter));
    assert.match(marketCartoonProp(id)!.url, /(?:staffed|inward)-/u);
    if (index % 3 === 0) continue;
    const previous = world.entities.find((e) => e.id === positions[index - 1])!;
    assert.equal(counter.y, previous.y);
    assert.ok(Math.abs(counter.x - previous.x - 2.5) < 1e-6);
  }
  const points = [
    ...positions,
    "sun",
    "fruit-sample",
    "flour-and-corn",
    "market-scale",
    "packing-station",
    "back-hutong",
  ];
  let player = world.spawn;
  for (const id of points) {
    const dest = world.navigation.approaches[id];
    assert.ok(dest && canStand(world, dest), id);
    const final = route(world, player, dest, 0.11).at(-1) ?? player;
    assert.ok(distance(final, dest) < 0.12, `reachable: ${id}`);
    player = dest;
  }
  assert.equal(
    atLifeMarketFoodStation(
      {
        mode: "life",
        destination: "china",
        active: true,
        layered: true,
        navigating: false,
        world,
        player: world.navigation.approaches.sun!,
        target: "sun",
      },
      "sun",
    ),
    true,
  );
});

test("classic keeps its old displays; an old position inside a new counter is safely recovered", () => {
  const classic = designMarketFloor(base, "?visual-style=classic");
  assert.ok(classic.entities.some((e) => e.id === "produce1"));
  assert.ok(classic.entities.some((e) => e.id === "produce2"));
  assert.ok(
    !classic.entities.some((e) =>
      e.id.startsWith("market-vegetable-attendant"),
    ),
  );
  const updated = designMarketFloor(base, "");
  const at = updated.entities.find((e) => e.id === "vegetable-crate")!;
  assert.ok(canStand(classic, at));
  assert.ok(!canStand(updated, at));
  assert.ok(canStand(updated, recoverMarketPosition(updated, at)));
});
