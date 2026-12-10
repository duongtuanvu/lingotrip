import assert from "node:assert/strict";
import test from "node:test";
import { designMarketFloor } from "../apps/web/src/market-floor-plan.ts";
import {
  marketFreshFurniture,
  marketFreshFixtureLooks,
} from "../apps/web/src/market-fresh-fixture-assets.ts";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, route } from "../packages/core/world.ts";
const base = worldById.get("market")!;
const preview = "?life=walk&destination=china&life-market-food=mixed-preview";
const fresh = ["market-egg-tray", "market-meat-case"] as const;
const omitFresh = (record: object) =>
  Object.fromEntries(
    Object.entries(record).filter(([id]) => !fresh.some((item) => item === id)),
  );

test("only the China Life mixed preview adds two identifiable physical fixtures", () => {
  const unchanged = designMarketFloor(base, "");
  const next = designMarketFloor(base, preview);
  for (const url of [
    "?life=walk&destination=china&life-market-food=preview",
    "?life=walk&destination=uk&life-market-food=mixed-preview",
    "?life-market-food=mixed-preview",
    "?destination=china&life-market-food=mixed-preview",
  ])
    assert.deepEqual(designMarketFloor(base, url), unchanged);
  assert.equal(next.entities.length, unchanged.entities.length + 2);
  assert.deepEqual(
    next.entities.filter((e) => !fresh.some((id) => id === e.id)),
    unchanged.entities,
  );
  assert.deepEqual(omitFresh(next.navigation!.approaches), {
    ...unchanged.navigation!.approaches,
  });
  assert.deepEqual(omitFresh(next.navigation!.footprints), {
    ...unchanged.navigation!.footprints,
  });
  for (const id of fresh) {
    const entity = next.entities.find((e) => e.id === id)!;
    assert.equal(entity.kind, "object");
    assert.equal(entity.look, id);
    assert.ok(entity.label);
    assert.equal(canStand(next, entity), false);
    assert.ok(marketFreshFurniture.size(id));
    assert.ok(marketFreshFixtureLooks[id].expectedVisibleProducts >= 2);
  }
});

test("new fixtures connect to the previous shopping and exit route", () => {
  const world = designMarketFloor(base, preview);
  let point = world.spawn;
  for (const id of [
    "fruit-crate",
    "vegetable-crate",
    "dry-goods",
    ...fresh,
    "aromatics",
    "market-scale",
    "packing-station",
    "sun",
    "back-hutong",
  ]) {
    const target = world.navigation!.approaches[id];
    assert.ok(target && canStand(world, target), id);
    point = route(world, point, target, 0.11).at(-1) ?? point;
    assert.ok(distance(point, target) <= 0.12, id);
  }
  assert.deepEqual(world.navigation!.approaches["market-egg-tray"], {
    x: 10.15,
    y: 3.7,
  });
  assert.deepEqual(world.navigation!.approaches["market-meat-case"], {
    x: 15.05,
    y: 3.67,
  });
});
