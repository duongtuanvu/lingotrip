import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import { deliveryLabel } from "../packages/core/life-logistics-destination.ts";
import {
  marketUrgent as m,
  startMarketUrgent,
  readMarketUrgent,
  signalMarketUrgent,
  type MarketUrgentLive,
  type MarketUrgentJournal,
} from "../packages/core/life-market-urgent.ts";

const receipt = "life-wage-logistics-day-1";
const live: MarketUrgentLive = {
  scope: {
    mode: "life",
    destination: "china",
    world: "market",
    role: "logistics",
    preview: true,
  },
  clock: createLifeClock(540),
  wallet: {
    version: 1,
    journey: "beijing",
    openingFen: 0,
    fen: 600,
    lines: [],
    wallet: [{ id: receipt, deltaFen: 600, afterFen: 600 }],
    applied: [receipt],
  },
  ticket: {
    version: 1,
    label: deliveryLabel.id,
    startedDay: 1,
    stage: "confirmed",
  },
  authenticatedHistory: true,
  busy: false,
  appointment: false,
  player: m.sun,
};
const start = () => {
  const j = startMarketUrgent(live, null);
  assert.ok(j);
  return j;
};
const record = (
  q: ReturnType<typeof signalMarketUrgent>,
): MarketUrgentJournal => {
  if (q?.state !== "saved") assert.fail(JSON.stringify(q));
  return q.value;
};
test("only an existing staged handoff and paid logistics role can opt in without interrupting another activity", () => {
  assert.ok(start());
  for (const bad of [
    { wallet: undefined },
    { ticket: undefined },
    { authenticatedHistory: false },
    { busy: true },
    { appointment: true },
    { player: m.packing },
    { clock: createLifeClock(701) },
  ])
    assert.equal(startMarketUrgent({ ...live, ...bad }, null), undefined);
  for (const bad of [
    { mode: "travel" },
    { world: "dongcheng" },
    { destination: "uk" },
    { role: "office" },
    { preview: false },
  ])
    assert.equal(
      startMarketUrgent({ ...live, scope: { ...live.scope, ...bad } }, null),
      undefined,
    );
  assert.equal(startMarketUrgent(live, {}), undefined);
});
test("actual inspect and correct label precede a single Sun handoff", () => {
  const j = start(),
    bench = { ...live, player: m.packing };
  assert.equal(
    signalMarketUrgent(live, j, { kind: "handoff", at: "sun" }),
    undefined,
  );
  assert.equal(
    signalMarketUrgent(live, j, { kind: "inspect", at: "packing-station" }),
    undefined,
  );
  const reading = record(
    signalMarketUrgent(bench, j, { kind: "inspect", at: "packing-station" }),
  );
  assert.deepEqual(
    signalMarketUrgent(bench, reading, {
      kind: "answer",
      at: "packing-station",
      option: "yellow",
    }),
    { state: "wrong" },
  );
  const ready = record(
    signalMarketUrgent(bench, reading, {
      kind: "answer",
      at: "packing-station",
      option: "blue",
    }),
  );
  assert.equal(
    signalMarketUrgent(bench, ready, { kind: "handoff", at: "sun" }),
    undefined,
  );
  const done = record(
    signalMarketUrgent(live, JSON.parse(JSON.stringify(ready)), {
      kind: "handoff",
      at: "sun",
    }),
  );
  assert.equal(readMarketUrgent(live, done)?.state, "completed");
  assert.equal(
    signalMarketUrgent(live, done, { kind: "handoff", at: "sun" }),
    undefined,
  );
});
test("pause, decline, expiry and later opt-in have no surprise payout or reset", () => {
  const j = start(),
    bench = { ...live, player: m.packing };
  assert.equal(
    readMarketUrgent({ ...bench, appointment: true }, j)?.state,
    "paused",
  );
  assert.equal(
    signalMarketUrgent({ ...bench, busy: true }, j, {
      kind: "inspect",
      at: "packing-station",
    }),
    undefined,
  );
  const closed = record(signalMarketUrgent(live, j, { kind: "decline" }));
  assert.equal(readMarketUrgent(live, closed)?.state, "cancelled");
  const after = { ...bench, clock: createLifeClock(585) };
  assert.equal(readMarketUrgent(after, j)?.state, "expired");
  assert.equal(
    signalMarketUrgent(after, j, { kind: "inspect", at: "packing-station" }),
    undefined,
  );
  assert.equal(startMarketUrgent(live, j), undefined);
  assert.equal(
    startMarketUrgent({ ...live, clock: createLifeClock(1440 + 584) }, closed),
    undefined,
  );
  assert.ok(
    startMarketUrgent({ ...live, clock: createLifeClock(1440 + 585) }, closed),
  );
});
