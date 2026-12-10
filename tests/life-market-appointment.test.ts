import assert from "node:assert/strict";
import test from "node:test";
import {
  createLifeClock,
  LIFE_MINUTES_PER_DAY,
} from "../packages/core/life-clock.ts";
import {
  advanceMarketAppointment,
  decodeMarketAppointment,
  marketAppointment as m,
  readMarketAppointment,
  type MarketAppointmentInput,
  type MarketAppointmentRecord,
} from "../packages/core/life-market-appointment.ts";
const clock = (day: number, minute: number) =>
  createLifeClock((day - 1) * LIFE_MINUTES_PER_DAY + minute);
const input = (
  day = 2,
  minute = 700,
  record: MarketAppointmentRecord | null = null,
): MarketAppointmentInput => ({
  scope: {
    mode: "life",
    destination: "china",
    world: "market",
    role: "logistics",
    preview: true,
  },
  clock: clock(day, minute),
  memory: {
    id: "market-first-paid-handoff",
    npc: "sun",
    firstWorkDay: 1,
    relationship: "work-acquaintance",
  },
  record,
});
const accept = () =>
  advanceMarketAppointment(input(), { type: "accept", day: 2, slot: 735 })!;

test("offer only future weekday slots, including Friday to Monday", () => {
  assert.deepEqual(readMarketAppointment(input()), {
    state: "offered",
    day: 2,
    sourceDay: 1,
    slots: [735, 765],
  });
  assert.deepEqual(readMarketAppointment(input(2, 735)), {
    state: "offered",
    day: 2,
    sourceDay: 1,
    slots: [765],
  });
  assert.deepEqual(readMarketAppointment(input(5, 765)), {
    state: "offered",
    day: 8,
    sourceDay: 1,
    slots: [735, 765],
  });
  assert.equal(readMarketAppointment(input(1)).state, "unavailable");
  const wrong = input();
  for (const bad of [
    { mode: "travel" },
    { destination: "uk" },
    { world: "hutong" },
    { role: "office" },
    { preview: false },
  ])
    assert.equal(
      readMarketAppointment({ ...wrong, scope: { ...wrong.scope, ...bad } })
        .state,
      "unavailable",
    );
});

test("schedule once, optionally change once, and persist terminal decisions", () => {
  const saved = accept();
  assert.deepEqual(
    decodeMarketAppointment(JSON.parse(JSON.stringify(saved))),
    saved,
  );
  assert.equal(
    advanceMarketAppointment(input(2, 735), {
      type: "accept",
      day: 2,
      slot: 735,
    }),
    undefined,
  );
  assert.equal(
    advanceMarketAppointment(input(2, 720, saved), {
      type: "accept",
      day: 2,
      slot: 765,
    }),
    undefined,
  );
  const changed = advanceMarketAppointment(input(2, 720, saved), {
    type: "reschedule",
    day: 2,
    expectedSlot: 735,
    slot: 765,
  })!;
  assert.equal(
    advanceMarketAppointment(input(2, 721, changed), {
      type: "reschedule",
      day: 2,
      expectedSlot: 765,
      slot: 735,
    }),
    undefined,
  );
  assert.equal(
    advanceMarketAppointment(input(2, 721, changed), {
      type: "cancel",
      day: 2,
      expectedSlot: 735,
    }),
    undefined,
  );
  const cancel = advanceMarketAppointment(input(2, 721, changed), {
    type: "cancel",
    day: 2,
    expectedSlot: 765,
  })!;
  assert.equal(readMarketAppointment(input(8, 721, cancel)).state, "cancelled");
  const decline = advanceMarketAppointment(input(), {
    type: "decline",
    day: 2,
  })!;
  assert.equal(readMarketAppointment(input(8, 721, decline)).state, "declined");
  assert.equal(decodeMarketAppointment({ ...saved, slot: 740 }), undefined);
});

test("a meeting requires the actual same-ID NPC, anchors and the half-open attendance window", () => {
  const saved = accept();
  const at = (minute: number) => ({
    ...input(2, minute, saved),
    actor: { id: m.npc, world: m.world, at: m.actor, settled: true },
    player: m.player,
  });
  const meet = { type: "meet", day: 2, expectedSlot: 735 } as const;
  assert.equal(advanceMarketAppointment(at(734), meet), undefined);
  assert.equal(advanceMarketAppointment(at(750), meet), undefined);
  assert.equal(readMarketAppointment(at(750)).state, "expired");
  const ok = at(735);
  for (const patch of [
    { player: { x: 8, y: 7 } },
    { actor: { ...ok.actor, id: "dyn:market-helper" } },
    { actor: { ...ok.actor, world: "hutong" } },
    { actor: { ...ok.actor, settled: false } },
    { actor: { ...ok.actor, at: { x: 8.3, y: 7.15 } } },
  ])
    assert.equal(
      advanceMarketAppointment({ ...ok, ...patch }, meet),
      undefined,
    );
  const met = advanceMarketAppointment(ok, meet)!;
  assert.equal(met.stage, "met");
  assert.equal(
    advanceMarketAppointment({ ...ok, record: met }, meet),
    undefined,
  );
});
