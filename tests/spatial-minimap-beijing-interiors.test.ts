import assert from "node:assert/strict";
import { test } from "node:test";
import { airportArrivals } from "../apps/web/src/airport-arrivals.ts";
import { convenienceInterior } from "../apps/web/src/convenience-interior.ts";
import { restaurantInterior } from "../apps/web/src/restaurant-interior.ts";
import { spatialInteriorMiniMapModel } from "../apps/web/src/spatial-interior-minimap.ts";
import { selectSpatialBeijingInteriorMiniMapWorld as select } from "../apps/web/src/spatial-minimap-beijing-interiors.ts";
import { worldById } from "../packages/core/content.ts";
import { canStand } from "../packages/core/world.ts";

const cases = [
  {
    id: "pek-arrivals",
    flag: "airport",
    build: airportArrivals,
    portals: [
      { id: "express-gate", x: 5.5, y: 11.18 },
      { id: "taxi", x: 13.55, y: 11.18 },
    ],
    obstacle: "carousel",
    corridor: { x: 8, y: 8 },
    outside: { x: 0.1, y: 8 },
    objective: "mei",
  },
  {
    id: "restaurant",
    flag: "restaurant",
    build: restaurantInterior,
    portals: [{ id: "leave-food", x: 4.2, y: 10.38 }],
    obstacle: "table1",
    corridor: { x: 4.2, y: 10.55 },
    outside: { x: 2.5, y: 10.55 },
    objective: "gao",
  },
  {
    id: "convenience",
    flag: "convenience",
    build: convenienceInterior,
    portals: [{ id: "back-shop", x: 4.2, y: 10.38 }],
    obstacle: "shop-checkout",
    corridor: { x: 4.2, y: 10.55 },
    outside: { x: 2.5, y: 10.55 },
    objective: "qiao",
  },
] as const;

for (const sample of cases) {
  test(
    sample.id +
      " minimap reflects its live floor, doors and fixture collisions",
    () => {
      const base = worldById.get(sample.id)!;
      const original = JSON.stringify(base);
      const mapped = select(base, "")!;
      assert.deepEqual(mapped, sample.build(base));
      assert.equal(JSON.stringify(base), original);
      const map = spatialInteriorMiniMapModel(mapped, sample.objective)!;
      assert.deepEqual(map.portals, sample.portals);
      assert.equal(map.walkable, mapped.navigation!.walkable);
      assert.deepEqual(
        map.footprints.map(({ id, bounds }) => [id, bounds]),
        Object.entries(mapped.navigation!.footprints),
      );
      const fixture = map.footprints.find(({ id }) => id === sample.obstacle)!;
      const measured = {
        x: (fixture.bounds.left + fixture.bounds.right) / 2,
        y: (fixture.bounds.top + fixture.bounds.bottom) / 2,
      };
      assert.ok(!canStand(mapped, measured));
      assert.ok(canStand(mapped, sample.corridor));
      assert.ok(!canStand(mapped, sample.outside));
      assert.deepEqual(
        map.objective,
        map.npcs.find(({ id }) => id === sample.objective),
      );
      assert.equal(map.objective?.id, sample.objective);
    },
  );
}

test("keeps legacy opt-out local to each map and does not take over existing minimaps", () => {
  for (const { id, flag } of cases) {
    const base = worldById.get(id)!;
    assert.equal(select(base, "?" + flag + "=legacy"), undefined);
    assert.ok(select(base, "?" + flag + "=layered"));
    const unrelated = cases.filter((sample) => sample.id !== id);
    for (const other of unrelated)
      assert.ok(select(base, "?" + other.flag + "=legacy"));
  }
  for (const id of [
    "market",
    "hotel",
    "hotel-guest-room",
    "dongzhimen",
    "dongzhimen-train-vestibule",
    "london-tube",
  ])
    assert.equal(select(worldById.get(id)!, ""), undefined);
});
