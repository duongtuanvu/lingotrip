import assert from "node:assert/strict";
import test from "node:test";
import {
  layeredMarketEventPoint,
  marketNavigation,
  recoverMarketPosition,
} from "../apps/web/src/market-navigation.ts";
import { worldById } from "../packages/core/content.ts";
import {
  canStand,
  distance,
  route,
  type Point,
} from "../packages/core/world.ts";
import { RuntimeEntities } from "../packages/core/runtime-entities.ts";
import { beijingQuestCatalog } from "../apps/web/src/market-quest.ts";

const base = worldById.get("market")!;
const market = marketNavigation(base);
function reach(from: Point, to: Point) {
  const path = route(market, from, to, 0.11);
  const stop = path.at(-1) ?? from;
  assert.ok(distance(stop, to) < 0.19, JSON.stringify({ from, to, stop }));
  for (let i = 0; i < path.length; i++) {
    const a = i ? path[i - 1] : from;
    const b = path[i];
    assert.ok(canStand(market, b));
    assert.ok(canStand(market, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }));
  }
  return path;
}

test("explicit market footprints block stalls but connect every semantic interaction anchor", () => {
  assert.equal(base.navigation, undefined);
  assert.ok(market.navigation);
  assert.equal(market.entities, base.entities);
  assert.equal(Object.keys(market.navigation.footprints).length, 12);
  for (const entity of market.entities.filter((row) => row.label)) {
    const anchor = market.navigation.approaches[entity.id];
    assert.ok(anchor, entity.id);
    assert.ok(distance(anchor, entity) < 1.02);
    reach(market.spawn, anchor);
  }
  const stall = base.entities.find((row) => row.id === "produce1")!;
  assert.equal(canStand(market, stall), false);
  const behind = { x: 3.05, y: 3.55 };
  const inFront = { x: 4.7, y: 6.11 };
  assert.ok(reach(behind, inFront).length > 4);
  assert.ok(
    reach(inFront, market.navigation.approaches["vegetable-crate"]).length > 4,
  );
});

test("all 135 authored label-order variants have connected anchors with layered market geometry", () => {
  const generated = beijingQuestCatalog.filter(
    (row) => row.kind === "pack-order",
  );
  assert.equal(generated.length, 135);
  for (const quest of generated) {
    let previous = market.spawn;
    for (const step of quest.objectives) {
      if (step.kind !== "interact") continue;
      const anchor = market.navigation!.approaches[step.entityId];
      assert.ok(anchor, quest.id + "/" + step.entityId);
      reach(previous, anchor);
      previous = anchor;
    }
  }
});

test("legacy save position is recovered without touching world IDs, and the dynamic registry retains geometry", () => {
  const old = { x: 0.3, y: 3 };
  assert.ok(canStand(base, old));
  assert.equal(canStand(market, old), false);
  const repaired = recoverMarketPosition(market, old);
  assert.ok(canStand(market, repaired));
  assert.ok(distance(old, repaired) < 1.1);
  reach(market.spawn, repaired);
  assert.equal(recoverMarketPosition(market, market.spawn), market.spawn);
  const entities = new RuntimeEntities("beijing", market, ["paper-bag"]);
  assert.equal(entities.collisionSurface().navigation, market.navigation);
  assert.ok(
    entities.spawn({
      id: "dyn:check-bag",
      kind: "object",
      asset: "paper-bag",
      label: "Túi giấy",
      x: 6.7,
      y: 9.9,
      visible: true,
      solid: true,
      interactive: true,
    }),
  );
  assert.equal(
    canStand(entities.collisionSurface(), { x: 6.7, y: 9.9 }),
    false,
  );
});

test("legacy event anchors adapt onto reachable layered aisles without mutating the saved points", () => {
  const samples = [
    ["dyn:market-dropped-slip", { x: 9.25, y: 6.25 }],
    ["dyn:restock-sample-basket", { x: 11.75, y: 10.75 }],
    ["dyn:market-label-parcel", { x: 11.75, y: 10.75 }],
    ["dyn:market-label-parcel", { x: 4.75, y: 10.75 }],
  ] as const;
  for (const [id, old] of samples) {
    const snapshot = { ...old };
    const adapted = layeredMarketEventPoint(id, old);
    assert.notDeepEqual(adapted, old);
    assert.deepEqual(old, snapshot);
    assert.ok(canStand(market, adapted));
    reach(market.spawn, adapted);
  }
  const other = { x: 9.25, y: 6.25 };
  assert.equal(layeredMarketEventPoint("dyn:other-event", other), other);
});
