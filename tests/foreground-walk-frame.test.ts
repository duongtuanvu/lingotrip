import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceWorldWalk,
  ForegroundWalkClock,
} from "../apps/web/src/walk-frame.ts";
import {
  canStand,
  distance,
  interactionRoute,
  type World,
} from "../packages/core/world.ts";
import { worlds } from "../packages/core/content.ts";

const origin = { x: 2, y: 6 };
const open: World = {
  id: "flat",
  title: "",
  subtitle: "",
  width: 100,
  height: 20,
  tiles: [],
  entities: [],
  spawn: origin,
};
function near(a: number, b: number) {
  assert.ok(Math.abs(a - b) < 1e-8, a + " != " + b);
}
const right = { direction: { x: 1, y: 0 } };
for (const [wall, accepted] of [
  [16, 16],
  [40, 40],
  [100, 100],
  [450, 200],
]) {
  test(
    "visible frame " +
      wall +
      " ms uses " +
      accepted +
      " ms without unbounded catch-up",
    () => {
      const clock = new ForegroundWalkClock();
      assert.equal(clock.tick(1500, true), 0);
      const ms = clock.tick(1500 + wall, true);
      assert.equal(ms, accepted);
      near(
        advanceWorldWalk(open, origin, ms, false, right).x,
        origin.x + accepted * 0.0052,
      );
      near(
        advanceWorldWalk(open, origin, ms, true, right).x,
        origin.x + accepted * 0.0052 * 1.65,
      );
      near(
        distance(
          origin,
          advanceWorldWalk(open, origin, ms, false, {
            direction: { x: 1, y: 1 },
          }),
        ),
        accepted * 0.0052,
      );
    },
  );
}
test("pause, resume, hidden tab, long stalls and nonfinite times do not bank movement", () => {
  const c = new ForegroundWalkClock();
  for (const [t, on, n] of [
    [10, true, 0],
    [26, true, 16],
    [50, false, 0],
    [1800, true, 0],
    [1816, true, 16],
    [5016, true, 0],
    [5032, true, 16],
  ] as const)
    assert.equal(c.tick(t, on), n);
  c.reset();
  assert.equal(c.tick(5100, true), 0);
  assert.equal(c.tick(NaN, true), 0);
  assert.equal(c.tick(5300, true), 0);
  assert.equal(c.tick(5200, true), 0);
  assert.deepEqual(advanceWorldWalk(open, origin, 0, false, right), origin);
  assert.deepEqual(
    advanceWorldWalk(open, origin, Infinity, true, right),
    origin,
  );
});
test("a thin wall blocks keyboard and route, even when frames are late and running", () => {
  const w: World = {
    ...open,
    entities: [{ id: "wall", kind: "fence", x: 3.1, y: 6 }],
    navigation: {
      walkable: [{ left: 0, top: 0, right: 100, bottom: 20 }],
      footprints: { wall: { left: 3.1, right: 3.11, top: 4, bottom: 8 } },
      approaches: {},
    },
  };
  let a = origin,
    b = origin;
  const path = [{ x: 5, y: 6 }];
  for (let i = 0; i < 10; i++) {
    a = advanceWorldWalk(w, a, 450, true, right);
    b = advanceWorldWalk(w, b, 450, true, { path });
    assert.ok(canStand(w, a) && canStand(w, b));
    assert.ok(a.x < 3.1 && b.x < 3.1);
  }
});
test("a 100ms path frame matches 40+40+20 ms around an elbow without cutting the corner", () => {
  const path = [
    { x: 2.2, y: 6 },
    { x: 2.2, y: 6.8 },
  ];
  const clone = path.map((p) => ({ ...p }));
  const one = advanceWorldWalk(open, origin, 100, false, { path });
  let split = origin;
  for (const t of [40, 40, 20])
    split = advanceWorldWalk(open, split, t, false, { path: clone });
  assert.deepEqual(one, split);
  assert.deepEqual(path, clone);
  near(one.x, 2.2);
  assert.ok(one.y > 6 && one.y < 6.8);
});
test("a real airport route reaches the NPC once, without overshooting or stepping outside the world", () => {
  const w = worlds.find((x) => x.id === "pek-arrivals")!;
  const npc = w.entities.find((x) => x.id === "mei")!;
  const path = interactionRoute(w, w.spawn, npc);
  assert.ok(path.length);
  let state = w.spawn,
    completions = 0;
  for (let n = 0; n < 200; n++) {
    const had = path.length > 0;
    state = advanceWorldWalk(w, state, n % 2 ? 450 : 100, false, { path });
    assert.ok(canStand(w, state));
    if (had && !path.length) completions++;
  }
  assert.equal(completions, 1);
  assert.ok(distance(state, npc) < 1.28);
});
