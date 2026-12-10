import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import {
  canStand,
  distance,
  route,
  type Point,
  type World,
} from "../packages/core/world.ts";
import {
  lifeSunBirthdayMarket as birthday,
  withLifeSunBirthdayMarket,
} from "../apps/web/src/life-sun-birthday-market.ts";
import { designMarketFloor } from "../apps/web/src/market-floor-plan.ts";
import { marketNavigation } from "../apps/web/src/market-navigation.ts";

const market = worldById.get("market")!;
function assertRoute(world: World, from: Point, to: Point) {
  assert.ok(canStand(world, from));
  assert.ok(canStand(world, to));
  const trail = route(world, from, to, 0.11);
  assert.ok(distance(trail.at(-1) ?? from, to) <= 0.12);
  let at = from;
  for (const end of trail) {
    for (let i = 1; i <= 8; i++) {
      const x = at.x + ((end.x - at.x) * i) / 8;
      const y = at.y + ((end.y - at.y) * i) / 8;
      assert.ok(canStand(world, { x, y }), `collision at ${x},${y}`);
    }
    at = end;
  }
}

test("birthday market adds one stable table and does not mutate saved/base maps", () => {
  assert.equal(withLifeSunBirthdayMarket(market), market);
  const anotherMap = worldById.get("beihai")!;
  assert.equal(withLifeSunBirthdayMarket(anotherMap), anotherMap);
  for (const layout of [marketNavigation, designMarketFloor]) {
    const base = layout(market);
    const before = JSON.stringify(base);
    const added = withLifeSunBirthdayMarket(base);
    assert.equal(withLifeSunBirthdayMarket(base), added);
    assert.equal(withLifeSunBirthdayMarket(added), added);
    assert.equal(JSON.stringify(base), before);
    assert.equal(added.entities.length, base.entities.length + 1);
    assert.deepEqual(added.entities.slice(0, -1), base.entities);
    assert.deepEqual(added.entities.at(-1), {
      id: birthday.card,
      kind: "object",
      label: "Bàn làm thiệp sinh nhật",
      ...birthday.cardAt,
    });
    assert.ok(canStand(base, birthday.cardAt));
    assert.ok(!canStand(added, birthday.cardAt));
    assert.deepEqual(
      added.navigation!.approaches[birthday.card],
      birthday.cardApproach,
    );
  }
});

test("entrance and Sun can reach and leave the card table in both market layouts", () => {
  for (const layout of [marketNavigation, designMarketFloor]) {
    const base = layout(market);
    const next = withLifeSunBirthdayMarket(base);
    const sun = next.navigation!.approaches[birthday.npc]!;
    const approach = next.navigation!.approaches[birthday.card]!;
    assertRoute(next, next.spawn, sun);
    assertRoute(next, next.spawn, approach);
    assertRoute(next, sun, approach);
    assertRoute(next, approach, sun);
    assertRoute(next, approach, next.spawn);
    // Existing interactions and exits keep their anchor and reachability.
    for (const [id, at] of Object.entries(base.navigation!.approaches)) {
      assert.deepEqual(next.navigation!.approaches[id], at);
      const end = route(next, next.spawn, at, 0.11).at(-1) ?? next.spawn;
      assert.ok(
        canStand(next, at),
        `${id} approach remained physically usable`,
      );
      assert.ok(distance(end, at) <= 0.12, `${id} remained reachable`);
    }
  }
});
