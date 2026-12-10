import assert from "node:assert/strict";
import test from "node:test";
import { beihaiPark } from "../apps/web/src/beihai-park.ts";
import { beihaiWeekend } from "../packages/core/life-beihai-weekend.ts";
import { worldById } from "../packages/core/content.ts";
import { planNpcPath } from "../packages/core/npc-path.ts";
import { canStand, distance, route } from "../packages/core/world.ts";

test("the authored outing uses the real Marta, real lookout and an unobstructed Beihai route", () => {
  const w = beihaiPark(worldById.get(beihaiWeekend.world)!);
  const marta = w.entities.find(({ id }) => id === beihaiWeekend.npc);
  assert.ok(marta && distance(marta, beihaiWeekend.start) < 0.001);
  assert.ok(
    w.entities.some(
      ({ id, kind }) => id === beihaiWeekend.lookout && kind === "object",
    ),
  );
  const npc = planNpcPath(
    w,
    beihaiWeekend.npc,
    beihaiWeekend.start,
    beihaiWeekend.arrival,
    1.38,
  );
  assert.ok(npc && npc.track.length > 5);
  assert.ok(canStand(w, beihaiWeekend.startApproach));
  const occupied = {
    ...w,
    entities: w.entities.map((e) =>
      e.id === beihaiWeekend.npc ? { ...e, ...beihaiWeekend.arrival } : e,
    ),
  };
  assert.ok(canStand(occupied, beihaiWeekend.arrivalApproach));
  const walk = route(
    occupied,
    beihaiWeekend.startApproach,
    beihaiWeekend.arrivalApproach,
    0.14,
  );
  assert.ok(
    walk.length > 0 &&
      distance(walk.at(-1)!, beihaiWeekend.arrivalApproach) < 0.16,
  );
});
