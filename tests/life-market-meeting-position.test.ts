import assert from "node:assert/strict";
import test from "node:test";
import { designMarketFloor } from "../apps/web/src/market-floor-plan.ts";
import {
  positionMarketMeetingSun,
  safeMarketMeetingPose,
} from "../apps/web/src/life-market-meeting-position.ts";
import { worldById } from "../packages/core/content.ts";
import { marketAppointment as m } from "../packages/core/life-market-appointment.ts";
import { planNpcPath, pulseNpcPath } from "../packages/core/npc-path.ts";
import { canStand, route, type Point } from "../packages/core/world.ts";

const base = designMarketFloor(worldById.get("market")!);
const home = base.entities.find((e) => e.id === m.npc)!;
test("one NPC and separate authored approach move without mutating the base market", () => {
  const before = JSON.stringify(base);
  assert.equal(
    positionMarketMeetingSun(base, { x: 8.25, y: 8.25 }).navigation!.approaches
      .sun,
    undefined,
  );
  const settled = positionMarketMeetingSun(base, m.actor);
  assert.equal(settled.entities.filter((e) => e.id === m.npc).length, 1);
  assert.deepEqual(
    settled.entities.find((e) => e.id === m.npc),
    { ...home, ...m.actor },
  );
  assert.deepEqual(settled.navigation!.approaches.sun, m.player);
  assert.equal(canStand(settled, m.player), true);
  assert.deepEqual(route(settled, base.spawn, m.player, 0.11).at(-1), m.player);
  assert.equal(positionMarketMeetingSun(base, home), base);
  assert.equal(JSON.stringify(base), before);
});
test("translates an explicit footprint only if it exists", () => {
  const authored = {
    ...base,
    navigation: {
      ...base.navigation!,
      footprints: {
        ...base.navigation!.footprints,
        sun: { left: 8, right: 8.6, top: 7, bottom: 7.3 },
      },
    },
  };
  const footprint = positionMarketMeetingSun(authored, m.actor).navigation!
    .footprints.sun;
  const dx = m.actor.x - home.x,
    dy = m.actor.y - home.y;
  assert.deepEqual(footprint, {
    left: 8 + dx,
    right: 8.6 + dx,
    top: 7 + dy,
    bottom: 7.3 + dy,
  });
});
test("walks the actual paths and yields instead of displacing the player", () => {
  const replay = (from: Point, to: Point, player: Point) => {
    const path = planNpcPath(base, m.npc, from, to, 1.2)!;
    assert.ok(path);
    let elapsedMs = 0;
    let last = positionMarketMeetingSun(base, from);
    for (let i = 0; i < 100; i++) {
      const step = pulseNpcPath(path, base, elapsedMs, 50, { player })!;
      const pose = safeMarketMeetingPose(base, step.at, player);
      if (!pose) {
        assert.ok(canStand(last, player));
        return "blocked";
      }
      last = pose;
      assert.ok(canStand(last, player));
      if (step.state === "arrived" || step.state === "blocked")
        return step.state;
      elapsedMs = step.elapsedMs;
    }
    return "timeout";
  };
  assert.equal(replay(home, m.actor, m.player), "arrived");
  assert.equal(replay(m.actor, home, { x: 6.75, y: 8.75 }), "blocked");
  assert.equal(replay(m.actor, home, { x: 9.25, y: 9.85 }), "arrived");
});
