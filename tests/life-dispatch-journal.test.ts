import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  deliveryLabel,
  logisticsDestinationTargets as targets,
} from "../packages/core/life-logistics-destination.ts";
import { readDispatchJournal } from "../apps/web/src/life-dispatch-journal.ts";
import { lifeClockStorageKey } from "../apps/web/src/life-clock-storage.ts";
import { advanceLogisticsCareer } from "../apps/web/src/life-logistics-career.ts";
import {
  inspectLogisticsDestination,
  logisticsDestinationKey,
  writeLogisticsDestination,
} from "../apps/web/src/life-logistics-destination-storage.ts";
import {
  advanceLogisticsException,
  exceptionKey,
} from "../apps/web/src/life-logistics-exception.ts";
import {
  applyLogistics,
  claimLogisticsWage,
} from "../apps/web/src/life-logistics-storage.ts";

const scope = {
  destination: "china",
  world: "market",
  role: "logistics",
} as const;
const clockKey = lifeClockStorageKey(scope)!;
const locks = {
  request: async (_: string, callback: () => unknown) => callback(),
} as Pick<LockManager, "request">;

function fixture(data = new Map<string, string>()) {
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
  const clock = (minutes: number) =>
    data.set(
      clockKey,
      JSON.stringify({
        version: 1,
        destination: "china",
        clock: createLifeClock(minutes),
      }),
    );
  return {
    data,
    storage,
    clock,
    journal: () => readDispatchJournal(scope, { getItem: storage.getItem }),
  };
}

async function approved() {
  const f = fixture();
  const io = f.storage;
  await applyLogistics(scope, { type: "accept", at: "sun" }, 1, io, locks);
  await applyLogistics(
    scope,
    { type: "label", at: "packing-station", choice: "daily-salt" },
    1,
    io,
    locks,
  );
  await applyLogistics(scope, { type: "handoff", at: "sun" }, 1, io, locks);
  assert.equal(await claimLogisticsWage(scope, 1, io, locks), "paid");
  assert.equal(
    await advanceLogisticsCareer(scope, "sun", "accept", undefined, io, locks),
    "saved",
  );
  assert.equal(
    await advanceLogisticsCareer(
      scope,
      "market-scale",
      "confirm",
      "order",
      io,
      locks,
    ),
    "saved",
  );
  assert.equal(
    await advanceLogisticsCareer(scope, "sun", "finish", undefined, io, locks),
    "saved",
  );
  assert.equal(
    await advanceLogisticsException(
      scope,
      "sun",
      "accept",
      undefined,
      io,
      locks,
    ),
    "saved",
  );
  assert.equal(
    await advanceLogisticsException(
      scope,
      "packing-station",
      "hold",
      "weight",
      io,
      locks,
    ),
    "saved",
  );
  assert.equal(
    await advanceLogisticsException(
      scope,
      "market-scale",
      "check",
      "500",
      io,
      locks,
    ),
    "saved",
  );
  assert.equal(
    await advanceLogisticsException(
      scope,
      "sun",
      "approve",
      undefined,
      io,
      locks,
    ),
    "saved",
  );
  return f;
}

test("outside this career the H16 journal never reads; an older H05 approval cannot count as H16 completion", async () => {
  const forbidden = {
    getItem() {
      assert.fail("unrelated scope read");
    },
  };
  for (const other of [
    { destination: "uk", role: "logistics" },
    { destination: "china", role: "office" },
  ])
    assert.equal(readDispatchJournal(other, forbidden).state, "hidden");
  assert.equal(fixture().journal().state, "hidden");
  const f = await approved();
  assert.equal(f.journal().state, "available");
  f.clock(720);
  assert.equal(f.journal().state, "not-started");
  assert.equal(inspectLogisticsDestination(scope, f.storage).state, "closed");
});

test("H16 journal reads real gameplay transitions and never claims a confirmed shipment was delivered", async () => {
  const f = await approved();
  const act = (action: Parameters<typeof writeLogisticsDestination>[2]) =>
    writeLogisticsDestination(scope, 1, action, f.storage, locks);
  assert.equal(
    (await act({ at: targets.manager, type: "receive" })).state,
    "saved",
  );
  assert.match((f.journal() as { next: string }).next, /bàn đóng gói/);
  assert.equal(
    (
      await act({
        at: targets.bench,
        type: "verify",
        choice: "dongsi-02-zhou-li",
      })
    ).state,
    "wrong-recipient",
  );
  assert.match((f.journal() as { next: string }).next, /bàn đóng gói/);
  assert.equal(
    (
      await act({
        at: targets.bench,
        type: "verify",
        choice: deliveryLabel.correct,
      })
    ).state,
    "saved",
  );
  assert.match((f.journal() as { next: string }).next, /xe hàng/);
  assert.equal(
    (
      await act({
        at: targets.cart,
        type: "stage",
        position: targets.cartApproach,
      })
    ).state,
    "saved",
  );
  assert.match((f.journal() as { next: string }).next, /Tôn Mỹ/);
  f.clock(720);
  const paused = f.journal();
  assert.equal(paused.state, "in-progress");
  assert("next" in paused);
  assert.match(paused.next, /ca tiếp theo/);
  f.clock(24 * 60 + 480);
  assert.equal(
    (
      await writeLogisticsDestination(
        scope,
        2,
        { at: targets.manager, type: "confirm" },
        f.storage,
        locks,
      )
    ).state,
    "saved",
  );
  f.clock(5 * 24 * 60 + 1000);
  const complete = f.journal();
  assert.equal(complete.state, "completed");
  assert("detail" in complete);
  assert.match(complete.detail, /chờ bàn giao.*chưa giao đến người nhận/);
  assert(!("day" in complete));
  assert.equal(inspectLogisticsDestination(scope, f.storage).state, "closed");
});

test("future, invalid and orphan tickets fail read-only instead of resetting or inventing progress", async () => {
  const f = await approved();
  const ticket = {
    version: 1,
    label: deliveryLabel.id,
    startedDay: 1,
    stage: "confirmed",
  };
  for (const record of [
    "{",
    "null",
    JSON.stringify({ ...ticket, version: 2 }),
    JSON.stringify({ ...ticket, startedDay: 2 }),
    JSON.stringify({ ...ticket, startedDay: 1.5 }),
    JSON.stringify({ ...ticket, label: "wrong" }),
    JSON.stringify({ ...ticket, stage: "delivered" }),
  ]) {
    f.data.set(logisticsDestinationKey, record);
    const before = [...f.data];
    assert.equal(f.journal().state, "unavailable");
    assert.deepEqual([...f.data], before);
  }
  f.data.set(logisticsDestinationKey, JSON.stringify(ticket));
  f.data.delete(exceptionKey);
  assert.equal(f.journal().state, "unavailable");
  f.data.delete(logisticsDestinationKey);
  assert.equal(f.journal().state, "hidden");
  f.data.set(clockKey, '{"version":999}');
  assert.equal(f.journal().state, "unavailable");
  assert.equal(
    readDispatchJournal(scope, {
      getItem() {
        throw new Error("storage blocked");
      },
    }).state,
    "unavailable",
  );
});
