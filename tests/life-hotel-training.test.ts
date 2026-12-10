import assert from "node:assert/strict";
import test from "node:test";
import {
  createLifeClock,
  LIFE_MINUTES_PER_DAY,
} from "../packages/core/life-clock.ts";
import {
  completeLifeHotelTraining,
  getLifeHotelTrainingOffer,
  lifeHotelTrainingTarget,
} from "../packages/core/life-hotel-training.ts";

const context = {
  mode: "life",
  destination: "china",
  world: lifeHotelTrainingTarget.world,
  npc: lifeHotelTrainingTarget.npc,
  role: "hospitality",
};
const at = (day: number, hour: number, minute = 0) =>
  createLifeClock((day - 1) * LIFE_MINUTES_PER_DAY + hour * 60 + minute);
const active = at(3, 14);
const choices = ["reserved", "by-name"];

test("the offer is for the active desk training shift, not every interaction", () => {
  assert.equal(getLifeHotelTrainingOffer(context, at(3, 13, 59)), undefined);
  assert.deepEqual(getLifeHotelTrainingOffer(context, active), {
    shiftId: "hotel-wang-training-d3-s840",
    day: 3,
    startMinuteOfDay: 840,
    amountFen: 800,
    scenarioId: "hotel-check-in-v1",
  });
  assert.equal(getLifeHotelTrainingOffer(context, at(3, 18)), undefined);
  assert.equal(getLifeHotelTrainingOffer(context, at(1, 14)), undefined);
  assert.equal(getLifeHotelTrainingOffer(context, at(8, 14)), undefined);
});

test("both authored successful conversation routes return the identical wage command", () => {
  const expected = {
    kind: "wage",
    shiftId: "hotel-wang-training-d3-s840",
    amountFen: 800,
  };
  assert.deepEqual(
    completeLifeHotelTraining(context, active, choices),
    expected,
  );
  assert.deepEqual(
    completeLifeHotelTraining(context, active, ["reserved", "by-email"]),
    expected,
  );
  assert.deepEqual(
    completeLifeHotelTraining(context, at(3, 17, 59), choices),
    expected,
  );
  assert.equal(
    completeLifeHotelTraining(context, at(10, 14), choices)?.shiftId,
    "hotel-wang-training-d10-s840",
  );
});

test("incomplete, unknown, retry and extra choices never grant eligibility", () => {
  for (const input of [
    undefined,
    true,
    "complete",
    {},
    [],
    ["reserved"],
    ["checkout"],
    ["by-name"],
    ["reserved", "unknown"],
    ["reserved", "by-name", "by-email"],
    ["reserved", 1],
  ])
    assert.equal(completeLifeHotelTraining(context, active, input), undefined);
});

test("wrong context and invalid clock envelopes fail closed", () => {
  for (const wrong of [
    undefined,
    {},
    Object.create(context),
    { ...context, mode: "travel" },
    { ...context, destination: "uk" },
    { ...context, world: "hotel-guest-room" },
    { ...context, npc: "sun" },
    { ...context, role: "student" },
    { ...context, role: "logistics" },
  ])
    assert.equal(completeLifeHotelTraining(wrong, active, choices), undefined);
  for (const clock of [
    undefined,
    {},
    { ...active, version: 2 },
    { ...active, elapsedMinutes: -1 },
    { ...active, elapsedMinutes: NaN },
  ])
    assert.equal(completeLifeHotelTraining(context, clock, choices), undefined);
});
