import assert from "node:assert/strict";
import test from "node:test";
import {
  applyLogistics,
  claimLogisticsWage,
  claimLogisticsWeeklyPay,
  inspectLogisticsWeeklyPay,
  inspectLogisticsDeparture,
  legacyLogisticsKey,
  logisticsKey,
} from "../apps/web/src/life-logistics-storage.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";

const scope = { destination: "china", world: "market", role: "logistics" };
const clockKey = "lingotrip:life:clock:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const wageId = "life-wage-logistics-day-1";

function fixture() {
  const values = new Map<string, string>();
  const writes: string[] = [];
  const set = (key: string, value: unknown) =>
    values.set(key, JSON.stringify(value));
  const io = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      writes.push(key);
      values.set(key, value);
    },
  };
  const clock = (minute: number) =>
    set(clockKey, {
      version: 1,
      destination: "china",
      clock: createLifeClock(minute),
    });
  const shift = (phase: string, earnedDays: number[] = [], day = 1) =>
    set(logisticsKey, {
      version: 2,
      day,
      phase,
      product: "sugar",
      paidShift: true,
      earnedDays,
    });
  const wallet = (deltaFen: number, markerOnly = false) =>
    set(walletKey, {
      version: 1,
      destination: "china",
      inventory: {
        version: 1,
        journey: "beijing",
        openingFen: 0,
        fen: markerOnly ? 0 : deltaFen,
        lines: [],
        wallet: markerOnly
          ? []
          : [{ id: wageId, deltaFen, afterFen: deltaFen }],
        applied: [wageId],
      },
    });
  return { values, writes, io, clock, shift, wallet };
}

test("empty, expired shifts and completed legacy practice do not trap the player or write", () => {
  const { values, writes, clock, shift, io } = fixture();
  assert.equal(inspectLogisticsDeparture({ getItem: io.getItem }), "clear");
  shift("weighed");
  assert.equal(inspectLogisticsDeparture(io), "unfinished-shift");
  clock(719);
  assert.equal(inspectLogisticsDeparture(io), "unfinished-shift");
  clock(720);
  assert.equal(inspectLogisticsDeparture(io), "clear");
  clock(1440 + 480);
  assert.equal(inspectLogisticsDeparture(io), "clear");
  values.delete(logisticsKey);
  values.set(
    legacyLogisticsKey,
    JSON.stringify({ version: 1, day: 1, phase: "handed-off" }),
  );
  assert.equal(inspectLogisticsDeparture(io), "clear");
  assert.deepEqual(writes, []);
});

test("unfinished current stages block and genuine unpaid wages outlive the shift", () => {
  const { clock, shift, io, writes, wallet } = fixture();
  for (const phase of ["accepted", "labeled", "weighed"]) {
    shift(phase);
    assert.equal(inspectLogisticsDeparture(io), "unfinished-shift");
  }
  shift("handed-off", [1]);
  assert.equal(inspectLogisticsDeparture(io), "unpaid");
  clock(1440 + 480);
  assert.equal(inspectLogisticsDeparture(io), "unpaid");
  wallet(600);
  assert.equal(inspectLogisticsDeparture(io), "clear");
  assert.deepEqual(writes, []);
});

test("unreadable records and impossible days or mismatched receipts fail closed", () => {
  for (const key of [walletKey, clockKey, logisticsKey]) {
    const { values, io } = fixture();
    values.set(key, "broken");
    assert.equal(inspectLogisticsDeparture(io), "unavailable");
  }
  const { clock, shift, wallet, io, writes } = fixture();
  shift("handed-off", [1]);
  wallet(599);
  assert.equal(inspectLogisticsDeparture(io), "unavailable");
  wallet(600, true);
  assert.equal(inspectLogisticsDeparture(io), "unavailable");
  wallet(600);
  clock(7 * 1440 + 480);
  shift("handed-off", [6], 8);
  assert.equal(inspectLogisticsDeparture(io), "unavailable");
  shift("handed-off", [9], 9);
  assert.equal(inspectLogisticsDeparture(io), "unavailable");
  assert.deepEqual(writes, []);
});

test("story guard rejects stale apply and claim within the shared career lock", async () => {
  const { clock, io, shift, writes } = fixture();
  let insideCareer = false;
  const locks = {
    async request(key: string, callback: () => unknown) {
      const insideBefore = insideCareer;
      if (key === legacyLogisticsKey) insideCareer = true;
      try {
        return await callback();
      } finally {
        insideCareer = insideBefore;
      }
    },
  } as Pick<LockManager, "request">;
  const exited = () => {
    assert.ok(insideCareer);
    return false;
  };
  assert.deepEqual(
    await applyLogistics(
      scope,
      { type: "accept", at: "sun" },
      1,
      io,
      locks,
      exited,
    ),
    { state: "unavailable" },
  );
  assert.deepEqual(writes, []);
  assert.equal(
    (await applyLogistics(scope, { type: "accept", at: "sun" }, 1, io, locks))
      .state,
    "saved",
  );
  shift("handed-off", [1]);
  const before = [...writes];
  assert.equal(
    await claimLogisticsWage(scope, 1, io, locks, exited),
    "unavailable",
  );
  assert.deepEqual(writes, before);

  clock(7 * 1440 + 480);
  const weeklyScope = { ...scope, preview: true };
  const weekly = inspectLogisticsWeeklyPay(weeklyScope, io);
  assert.equal(weekly.state, "ready");
  if (weekly.state !== "ready") throw new Error("Missing weekly quote");
  assert.deepEqual(
    await claimLogisticsWeeklyPay(
      weeklyScope,
      {
        quote: weekly.quote,
        sceneEpoch: 1,
        getPresence: () => ({
          ...weeklyScope,
          mode: "life",
          active: true,
          layered: true,
          navigating: false,
          sceneEpoch: 1,
          player: { x: 6.5, y: 6.75 },
          approach: { x: 6.5, y: 6.75 },
          target: { id: "sun", x: 6.5, y: 5.8, visible: true, settled: true },
        }),
      },
      io,
      locks,
      exited,
    ),
    { state: "changed" },
  );
  assert.deepEqual(writes, before);
});
