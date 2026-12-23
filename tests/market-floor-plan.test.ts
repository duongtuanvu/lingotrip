import assert from "node:assert/strict";
import { test } from "node:test";
import {
  designMarketFloor,
  marketFloor,
  marketFloorSurface,
} from "../apps/web/src/market-floor-plan.ts";
import { recoverMarketPosition } from "../apps/web/src/market-navigation.ts";
import { worldById } from "../packages/core/content.ts";
import {
  canStand,
  distance,
  route,
  type Point,
} from "../packages/core/world.ts";
import { marketOrderCandidates } from "../packages/language/market-order-catalog.ts";

import { useClassicWorld } from "../apps/web/src/visual-defaults.ts";

test("only an explicit painted-market bookmark selects Classic without an explicit view", () => {
  const bookmark = "?layered=market&marketLayout=polish";
  assert.equal(useClassicWorld("market", bookmark), true);
  for (const query of [
    "",
    "?mode=travel",
    "?layered=market",
    "?marketLayout=polish",
    bookmark + "&view=three",
    bookmark + "&market=legacy",
  ]) {
    assert.equal(useClassicWorld("market", query), false, query);
  }
  assert.equal(useClassicWorld("pek-arrivals", bookmark), false);
  assert.equal(
    useClassicWorld("pek-arrivals", bookmark + "&view=classic"),
    true,
  );
});

const original = worldById.get("market")!;
const snapshot = structuredClone(original);
for (const cartoon of [false, true]) {
  const floor = designMarketFloor(
    original,
    cartoon ? "" : "?visual-style=classic",
  );
  const scenario = (name: string, run: () => void) =>
    test((cartoon ? "Cartoon " : "Classic ") + name, run);
  const approach = (id: string) => {
    const at = floor.navigation?.approaches[id];
    assert.ok(at, "missing approach for " + id);
    assert.ok(canStand(floor, at), "blocked approach for " + id);
    return at;
  };
  const segment = (from: Point, to: Point) => {
    const path = route(floor, from, to, 0.11);
    assert.ok(distance(path.at(-1) ?? from, to) <= 0.11);
    assert.ok(path.every((p) => canStand(floor, p)));
    return path.reduce(
      (sum, p, i) => sum + distance(p, path[i - 1] ?? from),
      0,
    );
  };

  scenario(
    "the market plan keeps the existing entities, labels and linked exit",
    () => {
      assert.equal(floor.width, 22);
      assert.equal(floor.height, 17);
      assert.equal(floor.tiles.length, floor.width * floor.height);
      assert.ok(canStand(floor, floor.spawn));
      for (const old of original.entities) {
        const current = floor.entities.find((e) => e.id === old.id);
        if (cartoon && (old.id === "produce1" || old.id === "produce2")) {
          assert.equal(current, undefined);
          continue;
        }
        assert.ok(current);
        assert.deepEqual({ ...current, x: old.x, y: old.y }, old);
        if (old.label) segment(floor.spawn, approach(old.id));
      }
      assert.deepEqual(original, snapshot);
      assert.equal(
        floor.entities.find((e) => e.id === "back-hutong")?.target,
        "hutong",
      );
    },
  );

  scenario(
    "both aisles and both links form a loop with fixture collision and safe recovery",
    () => {
      const loop = [
        { x: 4.25, y: 9.75 },
        { x: 18.75, y: 9.75 },
        { x: 18.75, y: 4.75 },
        { x: 4.25, y: 4.75 },
        { x: 4.25, y: 9.75 },
      ];
      for (let i = 1; i < loop.length; i++) {
        const from = loop[i - 1],
          to = loop[i];
        assert.equal(marketFloorSurface(to), "aisle");
        assert.ok(segment(from, to) <= distance(from, to) + 0.5);
      }
      assert.equal(canStand(floor, { x: 8, y: 1 }), false);
      const blocked = cartoon ? { x: 8.3, y: 7.55 } : { x: 6.75, y: 7.25 };
      assert.equal(canStand(floor, blocked), false);
      const recovered = recoverMarketPosition(floor, blocked);
      assert.ok(canStand(floor, recovered));
      segment(floor.spawn, recovered);
      assert.equal(marketFloorSurface({ x: 19.25, y: 14.25 }), "service");
      assert.equal(
        marketFloorSurface({
          x: 7.5,
          y: marketFloor.neighborhoodEdge.bottom - 0.25,
        }),
        "neighborhood",
      );
    },
  );

  scenario(
    "all 135 existing order variants have reachable seller, shelves and packing paths",
    () => {
      assert.equal(marketOrderCandidates.length, 135);
      const distances = new Map<string, number>();
      let longest = 0;
      for (const variant of marketOrderCandidates) {
        const stops = [
          variant.npc,
          ...variant.stops.map(({ point }) => point),
          variant.finish,
        ];
        let length = 0;
        for (let i = 1; i < stops.length; i++) {
          const from = stops[i - 1],
            to = stops[i],
            key = from + ":" + to;
          if (!distances.has(key))
            distances.set(key, segment(approach(from), approach(to)));
          length += distances.get(key)!;
        }
        longest = Math.max(longest, length);
      }
      assert.ok(longest < 65, "walking budget exceeded: " + longest);
      console.log(
        "Longest tested order route: " + longest.toFixed(2) + " world units",
      );
    },
  );

  scenario(
    "the physical north edge blocks its own fixtures without cutting the trading aisle",
    () => {
      const edge = floor.entities.filter((e) =>
        e.id.startsWith("market-north-"),
      );
      assert.equal(edge.length, cartoon ? 8 : 10);
      for (const e of edge) {
        assert.ok(floor.navigation?.footprints[e.id], e.id);
        assert.equal(canStand(floor, e), false, e.id);
        assert.ok(!original.entities.some((old) => old.id === e.id), e.id);
      }
      segment({ x: 4.25, y: 4.75 }, { x: 18.75, y: 4.75 });
      segment(floor.spawn, approach("dry-goods"));
      segment(floor.spawn, approach("back-hutong"));
    },
  );
}
