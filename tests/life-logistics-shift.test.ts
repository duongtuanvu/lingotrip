import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  advanceLogistics,
  logisticsDay,
} from "../packages/core/life-logistics-shift.ts";
import {
  applyLogistics,
  inspectLogistics,
  logisticsKey,
} from "../apps/web/src/life-logistics-storage.ts";

const scope = {
  destination: "china",
  world: "market",
  role: "logistics",
} as const;
const accept = { type: "accept", at: "sun" } as const;
const label = {
  type: "label",
  at: "packing-station",
  choice: "daily-salt",
} as const;
const handoff = { type: "handoff", at: "sun" } as const;
const start = createLifeClock(480);
const clockKey = "lingotrip:life:clock:v1:china";

test("the logistics work shift uses the in-game schedule and correct market/role", () => {
  assert.equal(logisticsDay(scope, start), 1);
  assert.equal(logisticsDay(scope, createLifeClock(479)), undefined);
  assert.equal(logisticsDay(scope, createLifeClock(720)), undefined);
  assert.equal(logisticsDay(scope, createLifeClock(5 * 1440 + 480)), undefined);
  assert.equal(logisticsDay({ ...scope, role: "student" }, start), undefined);
  assert.equal(logisticsDay({ ...scope, world: "hotel" }, start), undefined);
  assert.equal(logisticsDay({ ...scope, destination: "uk" }, start), undefined);
});
test("physical order is accept, label, handoff; mistakes can be corrected, no repeat", () => {
  assert.deepEqual(advanceLogistics(scope, start, null, handoff), {
    state: "stale",
  });
  const accepted = advanceLogistics(scope, start, null, accept);
  assert.equal(accepted.state, "saved");
  if (accepted.state !== "saved") return;
  assert.deepEqual(
    advanceLogistics(scope, start, accepted.record, {
      ...label,
      choice: "daily-sugar",
    }),
    { state: "wrong-label" },
  );
  const labeled = advanceLogistics(scope, start, accepted.record, label);
  assert.equal(labeled.state, "saved");
  if (labeled.state !== "saved") return;
  const done = advanceLogistics(scope, start, labeled.record, handoff);
  assert.equal(done.state, "saved");
  if (done.state !== "saved") return;
  assert.equal(done.record.phase, "handed-off");
  assert.deepEqual(advanceLogistics(scope, start, done.record, handoff), {
    state: "stale",
  });
  assert.equal(
    advanceLogistics(scope, createLifeClock(1440 + 480), done.record, accept)
      .state,
    "saved",
  );
});
test("desktop and tab writes do not overwrite invalid or stale Life records", async () => {
  const data = new Map<string, string>();
  const io = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
  const lockOrder: string[] = [];
  const locks = {
    request: async (name: string, work: () => unknown) => {
      lockOrder.push(name);
      return work();
    },
  } as Pick<LockManager, "request">;
  assert.deepEqual(inspectLogistics(scope, io), {
    state: "open",
    day: 1,
    phase: undefined,
  });
  assert.equal(
    (await applyLogistics(scope, accept, 1, io, undefined)).state,
    "unavailable",
  );
  assert.equal(
    (await applyLogistics(scope, accept, 1, io, locks)).state,
    "saved",
  );
  assert.deepEqual(lockOrder, [clockKey, logisticsKey]);
  assert.equal(
    (await applyLogistics(scope, accept, 1, io, locks)).state,
    "stale",
  );
  data.set(
    clockKey,
    JSON.stringify({
      version: 1,
      destination: "china",
      clock: createLifeClock(1920),
    }),
  );
  assert.equal(
    (await applyLogistics(scope, label, 1, io, locks)).state,
    "closed",
  );
  data.set(logisticsKey, "bad");
  assert.equal(
    (await applyLogistics(scope, accept, 2, io, locks)).state,
    "unavailable",
  );
  assert.equal(data.get(logisticsKey), "bad");
});
