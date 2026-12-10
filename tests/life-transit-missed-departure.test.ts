import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  advanceMissedDeparture,
  decodeMissedDeparture,
  missedDepartureTargets as at,
  readMissedDeparture,
  type MissedDepartureAction,
} from "../packages/core/life-transit-missed-departure.ts";
import { missedDepartureReading } from "../packages/language/life-transit-missed-departure.ts";

const scope = {
  mode: "life",
  destination: "china",
  world: at.world,
  preview: true,
  layered: true,
};
const t = (day: number, hour: number, minute = 0) =>
  createLifeClock((day - 1) * 1440 + hour * 60 + minute);
const pick = {
  type: "pin",
  at: at.board,
  departure: { day: 1, minuteOfDay: 600 },
} as const;
const doAction = (
  clock: ReturnType<typeof t>,
  input: unknown,
  action: MissedDepartureAction,
) => advanceMissedDeparture(scope, clock, input, action);
function saved(result: ReturnType<typeof doAction>) {
  assert.equal(result.state, "saved");
  if (result.state !== "saved") throw new Error("Expected fixture to save");
  return JSON.parse(JSON.stringify(result.value));
}

test("explicitly pins only the current simulation board quote, and exact departure is not yet missed", () => {
  assert.equal(
    readMissedDeparture(scope, t(1, 9, 55), null).state,
    "available",
  );
  assert.equal(doAction(t(1, 10, 1), null, pick).state, "stale-departure");
  const entry = saved(doAction(t(1, 9, 55), null, pick));
  assert.equal(readMissedDeparture(scope, t(1, 10), entry).state, "pinned");
  const view = readMissedDeparture(scope, t(1, 10, 1), entry);
  assert(view.state === "missed");
  assert.deepEqual(view.next, { day: 1, minuteOfDay: 615 });
});

test("finishing at He validates live information and stale next trains never close the event", () => {
  const entry = saved(doAction(t(1, 9, 55), null, pick));
  const report = {
    type: "confirm",
    at: at.attendant,
    next: { day: 1, minuteOfDay: 615 },
  } as const;
  assert.equal(doAction(t(1, 10, 16), entry, report).state, "stale-departure");
  const updated = { ...report, next: { day: 1, minuteOfDay: 630 } };
  const finished = saved(doAction(t(1, 10, 16), entry, updated));
  assert.equal(finished.outcome, "confirmed");
  assert.equal(doAction(t(1, 10, 16), finished, updated).state, "stale");
  assert.equal(
    readMissedDeparture(scope, t(1, 10, 17), finished).state,
    "confirmed",
  );
});

test("after the last 23:00 fixture the same board rolls to 06:00 the following logical day", () => {
  const entry = saved(
    doAction(t(1, 22, 55), null, {
      ...pick,
      departure: { day: 1, minuteOfDay: 1380 },
    }),
  );
  const view = readMissedDeparture(scope, t(1, 23, 10), entry);
  assert(view.state === "missed");
  assert.deepEqual(view.next, { day: 2, minuteOfDay: 360 });
  assert.match(missedDepartureReading.nextDay.vi, /06:00 sáng mai/u);
  const next = saved(
    doAction(t(1, 23, 10), entry, {
      type: "confirm",
      at: at.attendant,
      next: view.next,
    }),
  );
  assert.equal(next.outcome, "confirmed");
});

test("Travel, wrong map, malformed or future snapshots fail; ignoring or dismissal is optional", () => {
  const entry = saved(doAction(t(1, 9, 55), null, pick));
  assert.equal(
    readMissedDeparture({ ...scope, mode: "travel" }, t(1, 10, 16), entry)
      .state,
    "closed",
  );
  assert.equal(
    readMissedDeparture({ ...scope, world: "dongcheng" }, t(1, 10, 16), entry)
      .state,
    "closed",
  );
  assert.equal(readMissedDeparture(scope, t(1, 8), entry).state, "unavailable");
  assert.equal(
    decodeMissedDeparture({
      ...entry,
      departure: { day: 1, minuteOfDay: 604 },
    }),
    undefined,
  );
  assert.equal(
    readMissedDeparture(scope, t(1, 10, 16), null).state,
    "available",
  );
  const dismissed = saved(
    doAction(t(1, 10, 16), entry, { type: "dismiss", at: at.board }),
  );
  assert.equal(
    readMissedDeparture(scope, t(1, 11), dismissed).state,
    "dismissed",
  );
});

test("a real platform departure before the pinned time suppresses false missed-train offers on return", () => {
  const entry = saved(doAction(t(1, 9, 55), null, pick));
  const gone = saved(
    doAction(t(1, 9, 56), entry, {
      type: "leave-platform",
      portal: "station-train-board",
    }),
  );
  assert.equal(
    readMissedDeparture(scope, t(1, 10, 5), gone).state,
    "dismissed",
  );
  assert.equal(
    readMissedDeparture(scope, t(2, 9, 55), gone).state,
    "available",
  );
});
