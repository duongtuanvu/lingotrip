import assert from "node:assert/strict";
import test from "node:test";
import {
  commitLifeRainCardSession,
  lifeRainCardSessionKey,
  type LifeRainCardIntent,
} from "../apps/web/src/life-rain-card-session.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import { lifeRainCard } from "../packages/core/life-rain-route-card.ts";
const tick = 8 * 1440 + 720;
const live = {
  scope: {
    mode: "life",
    preview: true,
    destination: "china",
    world: "dongcheng",
  },
  busy: false,
  actor: {
    id: lifeRainCard.recipient,
    world: lifeRainCard.world,
    settled: true,
    at: lifeRainCard.shelter,
  },
  clock: createLifeClock(tick),
};
const locks = {
  request: async (_: string, callback: () => unknown) => callback(),
} as Pick<LockManager, "request">;
function fixture() {
  const records = new Map<string, string>([["travel", "unchanged"]]);
  const io = {
    getItem: (key: string) => records.get(key) ?? null,
    setItem: (key: string, value: string) => void records.set(key, value),
  };
  const act = (
    intent: LifeRainCardIntent,
    player = lifeRainCard.card,
    current = live,
  ) =>
    commitLifeRainCardSession(intent, io, locks, () => ({
      live: current,
      player,
    }));
  return { io, records, act };
}

test("one separately stored route-card journal resumes with idempotent receipts", async () => {
  const { act, records } = fixture();
  const first = await act({ kind: "prepare" });
  assert.equal(first.state, "active");
  if (first.state !== "active") return;
  const spawn = first.view.effect!;
  const stored = records.get(lifeRainCardSessionKey);
  const repeat = await act({ kind: "prepare" });
  assert.deepEqual(repeat, first);
  assert.equal(records.get(lifeRainCardSessionKey), stored);
  const read = await act({ kind: "receipt", id: spawn.id });
  assert.equal(read.state, "active");
  if (read.state !== "active") return;
  assert.equal(read.view.cursor, "read-card");
  assert.equal(
    (await act({ kind: "receipt", id: spawn.id })).state,
    "rejected",
  );
  assert.equal(
    (await act({ kind: "interact", action: { kind: "read" } })).state,
    "active",
  );
  assert.equal(
    (
      await act({
        kind: "interact",
        action: { kind: "answer", option: "lam-at-factory" },
      })
    ).state,
    "rejected",
  );
  const declined = await act({ kind: "interact", action: { kind: "decline" } });
  assert.equal(declined.state, "active");
  if (declined.state !== "active") return;
  assert.equal(declined.view.outcome, "cancelled");
  const cleanup = declined.view.effect!;
  assert.equal(cleanup.action.kind, "cleanup");
  const done = await act({ kind: "receipt", id: cleanup.id });
  const reopened = await act({ kind: "prepare" });
  assert.deepEqual(done, reopened);
  assert.equal(records.get("travel"), "unchanged");
});

test("reads actual presence after acquiring a lock; invalid records never silently reissue", async () => {
  const { act, io, records } = fixture();
  let now = live;
  const delay = {
    request: async (_: string, callback: () => unknown) => {
      now = { ...live, actor: { ...live.actor, settled: false } };
      return callback();
    },
  } as Pick<LockManager, "request">;
  assert.equal(
    (
      await commitLifeRainCardSession({ kind: "prepare" }, io, delay, () => ({
        live: now,
      }))
    ).state,
    "unavailable",
  );
  assert.deepEqual([...records.keys()], ["travel"]);
  io.setItem(lifeRainCardSessionKey, "{bad");
  assert.equal((await act({ kind: "prepare" })).state, "invalid-save");
  assert.equal(io.getItem(lifeRainCardSessionKey), "{bad");
  records.delete(lifeRainCardSessionKey);
  assert.equal(
    (
      await act({ kind: "prepare" }, lifeRainCard.card, {
        ...live,
        clock: createLifeClock(tick - 15),
      })
    ).state,
    "unavailable",
  );
});
