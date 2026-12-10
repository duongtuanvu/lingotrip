import assert from "node:assert/strict";
import test from "node:test";
import { planNpcPath, pulseNpcPath } from "../packages/core/npc-path.ts";
import { npcRoutine } from "../packages/core/npc-routine.ts";
import { canStand, distance, type World } from "../packages/core/world.ts";

const from = { x: 1.25, y: 2.25 };
const finish = { x: 4.25, y: 2.25 };
const room: World = {
  id: "sample",
  title: "sample",
  subtitle: "sample",
  width: 6,
  height: 5,
  tiles: Array<number>(30).fill(0),
  spawn: from,
  entities: [],
};
const self = { id: "actor", kind: "npc", label: "Actor", ...from } as const;
const dynamic = {
  id: "crate",
  kind: "object",
  label: "Crate",
  x: 2.25,
  y: 2.25,
} as const;

test("finite NPC path excludes only its own footprint and arrives at the exact endpoint", () => {
  const occupied = { ...room, entities: [self] };
  assert(!canStand(occupied, from));
  const path = planNpcPath(occupied, self.id, from, finish, 2);
  assert(path);
  let ms = 0;
  for (let i = 0; i < 30; i++) {
    const step = pulseNpcPath(path, occupied, ms, 1_000)!;
    assert(step.elapsedMs - ms <= 100);
    assert.notEqual(step.state, "blocked");
    ms = step.elapsedMs;
    if (step.state === "arrived") break;
  }
  assert.equal(ms, path.track.ms);
  assert.deepEqual(pulseNpcPath(path, occupied, ms, 100)?.at, finish);
  assert.equal(
    planNpcPath(
      { ...room, entities: [self, { ...self, id: "second" }] },
      self.id,
      from,
      finish,
      2,
    ),
    undefined,
  );
  assert.equal(planNpcPath(occupied, self.id, from, finish, 999), undefined);
});

test("dynamic obstacles and players block without movement or accumulated elapsed time", () => {
  const path = planNpcPath(room, self.id, from, finish, 4)!;
  const started = pulseNpcPath(path, room, 0, 100)!;
  assert.equal(started.state, "moving");
  const player = { x: started.at.x + 0.56, y: started.at.y };
  const blocked = pulseNpcPath(path, room, started.elapsedMs, 100, { player });
  assert.deepEqual(blocked, {
    state: "blocked",
    at: started.at,
    elapsedMs: 100,
  });
  const withObstacle = {
    ...room,
    entities: [dynamic],
    navigation: {
      walkable: [{ left: 0.3, right: 5.7, top: 0.3, bottom: 4.7 }],
      footprints: { crate: { left: 2.1, right: 2.5, top: 2.1, bottom: 2.5 } },
      approaches: {},
    },
  };
  assert.deepEqual(
    pulseNpcPath(path, withObstacle, started.elapsedMs, 100),
    blocked,
  );
  assert.deepEqual(
    pulseNpcPath(path, room, started.elapsedMs, 2000, { paused: true }),
    { state: "paused", at: started.at, elapsedMs: 100 },
  );
  assert.equal(
    pulseNpcPath(path, room, started.elapsedMs, 10000)?.elapsedMs,
    200,
  );
  assert.equal(
    pulseNpcPath(path, { ...room, id: "different" }, 100, 100)?.state,
    "blocked",
  );
});

test("one-way planner rejects blocked destinations and finds an unobstructed walk around tables", () => {
  const obstacles = {
    ...room,
    entities: [dynamic],
    navigation: {
      walkable: [{ left: 0.3, right: 5.7, top: 0.3, bottom: 4.7 }],
      footprints: {
        crate: { left: 1.9, right: 2.55, top: 1.65, bottom: 2.85 },
      },
      approaches: {},
    },
  };
  assert.equal(planNpcPath(obstacles, self.id, from, dynamic, 4), undefined);
  const path = planNpcPath(obstacles, self.id, from, finish, 4)!;
  assert(path.track.length > distance(from, finish));
  let elapsedMs = 0;
  for (let i = 0; i < 50; i++) {
    const step = pulseNpcPath(path, obstacles, elapsedMs, 100)!;
    assert.notEqual(step.state, "blocked");
    elapsedMs = step.elapsedMs;
    if (step.state === "arrived") break;
  }
  assert.equal(elapsedMs, path.track.ms);
});

test("existing Travel routine stays reversible, pauseable and reloads its legacy snapshot", () => {
  const routine = npcRoutine(room, {
    work: from,
    rest: finish,
    workMs: 300,
    restMs: 350,
    tilesPerSecond: 2,
  })!;
  for (let i = 0; i < 6; i++) routine.advance(100);
  assert.equal(routine.view().activity, "walking");
  const snapshot = routine.snapshot();
  assert.deepEqual(routine.advance(1000, true), routine.view());
  assert.deepEqual(routine.snapshot(), snapshot);
  const reload = npcRoutine(
    room,
    { work: from, rest: finish, workMs: 300, restMs: 350, tilesPerSecond: 2 },
    snapshot,
  )!;
  assert.deepEqual(reload.view(), routine.view());
  reload.react("market-tasting-opened");
  assert.equal(reload.view().activity, "helping");
});
