import assert from "node:assert/strict";
import test from "node:test";
import {
  readRestaurantInvitation,
  writeRestaurantInvitation,
} from "../apps/web/src/life-restaurant-invitation-storage.ts";
import {
  marketAppointmentKey,
  type MarketMeetingPresence,
} from "../apps/web/src/life-market-appointment-storage.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  advanceMarketAppointment,
  marketAppointment,
  type MarketAppointmentInput,
} from "../packages/core/life-market-appointment.ts";
import { restaurantInvitation } from "../packages/core/life-restaurant-invitation.ts";

const scope = {
  mode: "life",
  destination: "china",
  role: "logistics",
  world: "market",
  preview: true,
} as const;
const invitationKey = "lingotrip:life:event:v1:china:sun-restaurant-invitation";
const clockKey = "lingotrip:life:clock:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const visibility = {
  actor: marketAppointment.actor,
  player: marketAppointment.player,
  settled: true,
} satisfies MarketMeetingPresence;

function savedClock(minuteOfDay: number) {
  return JSON.stringify({
    version: 1,
    destination: "china",
    clock: createLifeClock(1440 + minuteOfDay),
  });
}
function confirmedI08() {
  const before: MarketAppointmentInput = {
    scope,
    clock: createLifeClock(1440 + 700),
    memory: {
      id: "market-first-paid-handoff",
      npc: "sun",
      firstWorkDay: 1,
      relationship: "work-acquaintance",
    },
    record: null,
  };
  const scheduled = advanceMarketAppointment(before, {
    type: "accept",
    day: 2,
    slot: 735,
  });
  assert.ok(scheduled);
  const met = advanceMarketAppointment(
    {
      ...before,
      clock: createLifeClock(1440 + 735),
      record: scheduled,
      player: marketAppointment.player,
      actor: {
        id: "sun",
        world: "market",
        at: marketAppointment.actor,
        settled: true,
      },
    },
    { type: "meet", day: 2, expectedSlot: 735 },
  );
  assert.ok(met?.stage === "met");
  return { scheduled, met };
}

function fixture(wageFen = 600) {
  const id = "life-wage-logistics-day-1";
  const { scheduled, met } = confirmedI08();
  const records = new Map([
    [clockKey, savedClock(740)],
    [
      walletKey,
      JSON.stringify({
        version: 1,
        destination: "china",
        inventory: {
          version: 1,
          journey: "beijing",
          openingFen: 0,
          fen: wageFen,
          applied: [id],
          wallet: [{ id, deltaFen: wageFen, afterFen: wageFen }],
          lines: [],
        },
      }),
    ],
    [marketAppointmentKey, JSON.stringify(met)],
    ["another-profile-slot", "unchanged"],
  ]);
  const writes: string[] = [];
  const queue = new Map<string, Promise<unknown>>();
  const locks = {
    request(name: string, callback: (lock: unknown) => unknown) {
      const result = (queue.get(name) ?? Promise.resolve())
        .catch(() => undefined)
        .then(() => callback(undefined));
      queue.set(name, result);
      return result;
    },
  } as Pick<LockManager, "request">;
  const storage = {
    getItem: (key: string) => records.get(key) ?? null,
    setItem(key: string, value: string) {
      writes.push(key);
      records.set(key, value);
    },
  };
  const read = () => readRestaurantInvitation(scope, storage);
  function offer() {
    const view = read();
    assert.ok(view.state === "offered");
    return view.offer;
  }
  const write = (
    action: Parameters<typeof writeRestaurantInvitation>[1],
    getPresence: () => MarketMeetingPresence | undefined = () => visibility,
  ) => writeRestaurantInvitation(scope, action, storage, locks, getPresence);
  return { records, scheduled, storage, writes, read, offer, write };
}

test("restaurant invitation needs genuine H handoff pay and persisted I08 attendance", () => {
  const complete = fixture();
  assert.equal(complete.offer().day, 2);
  complete.records.set(
    marketAppointmentKey,
    JSON.stringify(complete.scheduled),
  );
  assert.notEqual(complete.read().state, "offered");
  assert.notEqual(fixture(599).read().state, "offered");
  assert.deepEqual(complete.writes, []);
});

test("same offer across tabs writes once and leaves the Life wallet, clock and I08 raw bytes intact", async () => {
  const f = fixture();
  const earlier = new Map(f.records);
  const command = { type: "accept", offer: f.offer() } as const;
  const [first, replay] = await Promise.all([
    f.write(command),
    f.write(command),
  ]);
  assert.ok(first.state === "saved");
  assert.equal(first.record.stage, "planned");
  assert.notEqual(replay.state, "saved");
  assert.equal(f.read().state, "planned");
  assert.deepEqual(f.writes, [invitationKey]);
  assert.deepEqual(
    new Map([...f.records].filter(([key]) => key !== invitationKey)),
    earlier,
  );
});

test("a moved, unsettled, malformed or absent Sun interaction cannot save the invitation", async () => {
  const f = fixture();
  const command = { type: "accept", offer: f.offer() } as const;
  for (const supplied of [
    undefined,
    { ...visibility, settled: false },
    { ...visibility, player: { x: 0, y: 0 } },
    { ...visibility, actor: { x: NaN, y: 8 } },
  ]) {
    assert.notEqual((await f.write(command, () => supplied)).state, "saved");
  }
  assert.deepEqual(f.writes, []);
});

test("clock moving past dinner invalidates a stale offer instead of changing its day silently", async () => {
  const f = fixture();
  const original = f.offer();
  f.records.set(clockKey, savedClock(restaurantInvitation.startsAt));
  const tomorrow = f.offer();
  assert.equal(tomorrow.day, original.day + 1);
  assert.notEqual(
    (await f.write({ type: "accept", offer: original })).state,
    "saved",
  );
  assert.deepEqual(f.writes, []);
});
