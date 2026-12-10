import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  advanceMissedDeparture,
  missedDepartureTargets,
} from "../packages/core/life-transit-missed-departure.ts";
import {
  openStationRecoveryEvent,
  stationRecoveryExercise,
} from "../packages/core/life-transit-recovery-event.ts";

const scope = {
  mode: "life",
  destination: "china",
  world: missedDepartureTargets.world,
  preview: true,
  layered: true,
};
test("missed simulated departure opens the shared rules only while eligible, then asks He and verifies the next train", () => {
  const pinned = advanceMissedDeparture(
    scope,
    createLifeClock(22 * 60 + 55),
    null,
    {
      type: "pin",
      at: "train-board",
      departure: { day: 1, minuteOfDay: 23 * 60 },
    },
  );
  assert.equal(pinned.state, "saved");
  if (pinned.state !== "saved") return;
  const clock = createLifeClock(23 * 60 + 10);
  assert.equal(
    openStationRecoveryEvent(
      scope,
      createLifeClock(23 * 60),
      pinned.value,
      false,
    ),
    undefined,
  );
  assert.equal(
    openStationRecoveryEvent(
      { ...scope, mode: "travel" },
      clock,
      pinned.value,
      false,
    ),
    undefined,
  );
  assert.equal(
    openStationRecoveryEvent(scope, clock, pinned.value, true),
    undefined,
  );
  const lesson = openStationRecoveryEvent(scope, clock, pinned.value, false)!;
  assert.ok(lesson);
  assert.deepEqual(lesson.next, { day: 2, minuteOfDay: 360 });
  assert.equal(lesson.run.view().cursor, "ask-attendant");
  assert.equal(
    lesson.run.accept({
      kind: "signal",
      signal: "correct-answer",
      ref: stationRecoveryExercise,
      context: lesson.context,
    }),
    false,
  );
  assert.equal(
    lesson.run.accept({
      kind: "signal",
      signal: "interaction",
      ref: "he",
      context: lesson.context,
    }),
    true,
  );
  assert.equal(
    lesson.run.accept({ kind: "advance", context: lesson.context }),
    true,
  );
  const restored = openStationRecoveryEvent(
    scope,
    clock,
    pinned.value,
    false,
    lesson.run.snapshot(),
  )!;
  assert.equal(restored.run.view().cursor, "check-board");
  assert.equal(
    restored.run.accept({
      kind: "signal",
      signal: "correct-answer",
      ref: stationRecoveryExercise,
      context: restored.context,
    }),
    true,
  );
  assert.equal(
    restored.run.accept({ kind: "advance", context: restored.context }),
    true,
  );
  assert.equal(restored.run.view().outcome, "completed");
  assert.equal(restored.run.view().effect, undefined);
});
