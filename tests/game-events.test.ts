import assert from "node:assert/strict";
import test from "node:test";
import {
  gameEventBus,
  type GameEventInput,
} from "../packages/core/game-events.ts";
import { gameRandom } from "../packages/core/game-random.ts";

const scoped = { experience: "beijing", session: "trip-a" } as const;
const interaction = (id: string, world = "market", tick = 0) => ({
  type: "PLAYER_INTERACT" as const,
  id,
  world,
  tick,
  payload: { entityId: "sun" },
});

test("typed subscribers get only the correct journey, world and session; unsubscribe and dispose clean up", () => {
  const a = gameEventBus(scoped);
  const b = gameEventBus({ experience: "london", session: "trip-b" });
  const seen: string[] = [];
  const off = a.subscribe(
    "PLAYER_INTERACT",
    (event) => {
      // @ts-expect-error An interaction does not provide a quest ID.
      assert.equal(event.payload.questId, undefined);
      seen.push(event.session + "/" + event.payload.entityId);
    },
    "market",
  );
  assert.equal(a.publish(interaction("one", "hutong")), "accepted");
  assert.equal(a.publish(interaction("two")), "accepted");
  assert.equal(b.publish(interaction("two")), "invalid");
  assert.throws(() => b.subscribeAll(() => {}, "market"));
  off();
  assert.equal(a.publish(interaction("three")), "accepted");
  assert.deepEqual(seen, ["trip-a/sun"]);
  assert.equal(b.publish(interaction("two", "london-cafe")), "accepted");
  assert.equal(b.snapshot().events[0].session, "trip-b");
  a.dispose();
  assert.equal(a.publish(interaction("x")), "disposed");
  assert.deepEqual(a.snapshot().events, []);
});

test("sequence, tick, payload copy, and bounded duplicate window are deterministic", () => {
  const bus = gameEventBus(scoped, { capacity: 2 });
  const source = interaction("old");
  assert.equal(bus.publish(source), "accepted");
  source.payload.entityId = "unrelated";
  assert.equal(
    bus.snapshot().events[0].payload &&
      JSON.stringify(bus.snapshot().events[0].payload),
    '{"entityId":"sun"}',
  );
  assert.equal(bus.publish(source), "duplicate");
  assert.equal(bus.publish(interaction("new", "market", 4)), "accepted");
  assert.equal(bus.publish(interaction("backdated", "market", 3)), "invalid");
  assert.equal(bus.publish(interaction("newer", "market", 4)), "accepted");
  assert.deepEqual(
    bus.snapshot().events.map((e) => [e.id, e.sequence]),
    [
      ["new", 2],
      ["newer", 3],
    ],
  );
  assert.equal(bus.publish(interaction("old", "market", 5)), "accepted");
  assert.deepEqual(
    bus.snapshot().events.map((e) => e.id),
    ["newer", "old"],
  );
});

test("listener chains are FIFO and bounded; errors cannot prevent other listeners from running", () => {
  const errors: string[] = [];
  const bus = gameEventBus(scoped, {
    maxBurst: 3,
    onListenerError: (e) => errors.push(String(e)),
  });
  const delivered: string[] = [];
  const outcomes: string[] = [];
  bus.subscribeAll((e) => {
    delivered.push(e.id);
    outcomes.push(
      bus.publish(interaction("next-" + e.sequence, "market", e.tick + 1)),
    );
  });
  bus.subscribeAll(() => {
    throw Error("observer fail");
  });
  assert.equal(bus.publish(interaction("initial")), "accepted");
  assert.deepEqual(delivered, ["initial", "next-1", "next-2"]);
  assert.deepEqual(outcomes, ["accepted", "accepted", "burst-limit"]);
  assert.equal(errors.length, 3);
  assert.equal(bus.publish(interaction("later", "market", 20)), "accepted");
  assert.equal(bus.snapshot().sequence, 6);
});

test("cross-journey transitions and unsupported payload fields are rejected", () => {
  const bus = gameEventBus(scoped);
  const send = (input: unknown) => bus.publish(input as GameEventInput);
  assert.equal(
    send({
      ...interaction("wrong"),
      payload: { entityId: "sun", userAnswer: "not retained" },
    }),
    "invalid",
  );
  assert.equal(send({ ...interaction("wrong"), payload: {} }), "invalid");
  assert.equal(
    send({
      ...interaction("wrong"),
      type: "PLAYER_EXIT_ZONE",
      payload: { nextWorld: "london-cafe" },
    }),
    "invalid",
  );
  assert.equal(
    send({
      ...interaction("time"),
      type: "WORLD_TIME_CHANGED",
      payload: { minute: 1440 },
    }),
    "invalid",
  );
  assert.equal(
    send({ ...interaction("enter"), type: "PLAYER_ENTER_ZONE", payload: {} }),
    "accepted",
  );
  assert.equal(bus.snapshot().events.length, 1);
});

test("seeded outcomes and resume produce identical event traces", () => {
  const play = (seed: string) => {
    const bus = gameEventBus(scoped);
    const dice = gameRandom(seed);
    for (let tick = 1; tick <= 16; tick++) {
      const take = dice.integer(3);
      bus.publish({
        id: "tick-" + tick,
        tick,
        world: "market",
        type: "WEATHER_CHANGED",
        payload: {
          previous: "clear",
          current: ["rain", "wind", "cloud"][take],
        },
      });
    }
    return bus.snapshot();
  };
  assert.deepEqual(play("one"), play("one"));
  assert.notDeepEqual(play("one"), play("two"));
  const original = gameRandom("sample");
  original.integer(7);
  const resumed = gameRandom("not-used-with-a-snapshot", original.snapshot());
  for (let i = 0; i < 20; i++)
    assert.equal(resumed.integer(17), original.integer(17));
  assert.throws(() => gameRandom("x", { version: 0, state: 5 }));
  assert.throws(() => resumed.integer(0));
});
