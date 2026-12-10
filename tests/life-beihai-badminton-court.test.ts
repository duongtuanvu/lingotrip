import assert from "node:assert/strict";
import test from "node:test";
import { beihaiArrival, beihaiPark } from "../apps/web/src/beihai-park.ts";
import { layerProject } from "../apps/web/src/layered-market.ts";
import {
  beihaiBadmintonCourt,
  lifeBadmintonCourt as court,
} from "../apps/web/src/life-beihai-badminton-court.ts";
import { projectBeihaiWalker } from "../apps/web/src/life-beihai-weekend-motion.ts";
import { worldById } from "../packages/core/content.ts";
import { beihaiWeekend } from "../packages/core/life-beihai-weekend.ts";
import {
  canStand,
  distance,
  route,
  type Point,
  type World,
} from "../packages/core/world.ts";

const park = () => beihaiPark(worldById.get(court.world)!);
const arrivals = () => [
  beihaiArrival("dongcheng", court.world, "")!,
  beihaiArrival("palace", court.world, "")!,
];
function walk(world: World, start: Point, end: Point) {
  assert.ok(canStand(world, start), "route starts on the walkable floor");
  assert.ok(canStand(world, end), "route ends on the walkable floor");
  const path = route(world, start, end, 0.11);
  assert.ok(distance(path.at(-1) ?? start, end) <= 0.12);
  let from = start;
  for (const to of path) {
    for (let i = 1; i <= 8; i++) {
      const at = {
        x: from.x + ((to.x - from.x) * i) / 8,
        y: from.y + ((to.y - from.y) * i) / 8,
      };
      assert.ok(
        canStand(world, at),
        `collision along route at ${at.x}, ${at.y}`,
      );
    }
    from = to;
  }
}

test("badminton court is an isolated, idempotent overlay on layered Beihai", () => {
  const original = worldById.get(court.world)!;
  const base = park();
  const before = JSON.stringify(base);
  const world = beihaiBadmintonCourt(base);
  assert.strictEqual(beihaiBadmintonCourt(original), original);
  assert.strictEqual(
    beihaiBadmintonCourt(worldById.get("market")!),
    worldById.get("market"),
  );
  assert.strictEqual(beihaiBadmintonCourt(world), world);
  assert.strictEqual(beihaiBadmintonCourt(base), world);
  assert.equal(JSON.stringify(base), before);
  assert.equal(world.entities.length, base.entities.length + 2);
  for (const item of base.entities) assert.ok(world.entities.includes(item));
  assert.equal(
    world.entities.find(({ id }) => id === court.npc)?.label,
    "Lâm Ninh",
  );
  assert.ok(!canStand(world, court.netCenter));
  assert.ok(!canStand(world, court.partner));
});

test("the court can be played from both entrances and either return side", () => {
  const world = beihaiBadmintonCourt(park());
  assert.deepEqual(world.navigation?.approaches[court.npc], court.npcApproach);
  assert.ok(
    layerProject(court.receive.left).x < layerProject(court.receive.right).x,
  );
  assert.ok(distance(court.receive.left, court.receive.right) > 0.9);
  for (const start of arrivals())
    for (const anchor of [court.npcApproach, ...Object.values(court.receive)]) {
      walk(world, start, anchor);
      walk(world, anchor, start);
    }
  walk(world, court.npcApproach, court.receive.left);
  walk(world, court.npcApproach, court.receive.right);
  walk(world, court.receive.left, court.receive.right);
  walk(world, court.receive.right, court.receive.left);
});

test("Marta's existing route and real park doors remain available with the court", () => {
  const base = park();
  const initial = beihaiBadmintonCourt(base);
  const withWalker = projectBeihaiWalker(initial, beihaiWeekend.arrival);
  assert.ok(withWalker);
  for (const [id, point] of Object.entries(base.navigation!.approaches)) {
    assert.deepEqual(initial.navigation!.approaches[id], point);
    walk(initial, initial.spawn, point);
  }
  for (const anchor of [court.npcApproach, ...Object.values(court.receive)]) {
    walk(withWalker, withWalker.spawn, anchor);
    walk(withWalker, anchor, withWalker.navigation!.approaches["back-park"]);
    walk(withWalker, anchor, withWalker.navigation!.approaches["go-palace"]);
    walk(withWalker, anchor, beihaiWeekend.arrivalApproach);
  }
});
