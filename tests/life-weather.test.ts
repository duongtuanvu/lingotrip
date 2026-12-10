import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import {
  createLifeClock,
  LIFE_MINUTES_PER_DAY,
} from "../packages/core/life-clock.ts";
import { readLifeWeather } from "../packages/core/life-weather.ts";

const street = {
  mode: "life",
  preview: true,
  destination: "china",
  world: "dongcheng",
} as const;
const at = (day: number, minute = 0) =>
  createLifeClock((day - 1) * LIFE_MINUTES_PER_DAY + minute);

test("Beijing outdoor maps share one stable episode until the next logical block", () => {
  const clock = at(2, 375);
  const sample = readLifeWeather(street, clock);
  assert.deepEqual(
    sample,
    readLifeWeather(street, JSON.parse(JSON.stringify(clock))),
  );
  assert.deepEqual(sample, readLifeWeather(street, at(2, 360)));
  assert.deepEqual(sample, readLifeWeather(street, at(2, 719)));
  assert.notEqual(
    sample?.episode,
    readLifeWeather(street, at(2, 720))?.episode,
  );
  assert.notEqual(
    readLifeWeather(street, at(2, 1439))?.episode,
    readLifeWeather(street, at(3))?.episode,
  );
  for (const id of ["dongcheng", "hutong", "market", "beihai", "palace"]) {
    assert.ok(worldById.has(id));
    assert.deepEqual(sample, readLifeWeather({ ...street, world: id }, clock));
  }
});

test("simulation changes season at explicit 84-day boundaries and samples rain, clouds, and clear weather", () => {
  for (const [day, season] of [
    [1, "spring"],
    [84, "spring"],
    [85, "summer"],
    [168, "summer"],
    [169, "autumn"],
    [253, "winter"],
    [337, "spring"],
  ] as const)
    assert.equal(readLifeWeather(street, at(day))?.season, season);
  const conditions = new Set();
  for (let d = 1; d <= 336; d += 1) {
    for (const time of [0, 360, 720, 1080]) {
      const result = readLifeWeather(street, at(d, time));
      assert.ok(result);
      conditions.add(result.condition);
    }
  }
  assert.deepEqual(conditions, new Set(["clear", "cloudy", "rain"]));
});

test("no forecast or effects for unscoped, indoor, or invalid-clock sessions", () => {
  for (const scope of [
    { ...street, preview: false },
    { ...street, mode: "travel" },
    { ...street, destination: "uk" },
    ...[
      "hotel-guest-room",
      "dongzhimen",
      "dongzhimen-train-vestibule",
      "convenience",
      "beijing-life-apartment",
      "unknown",
    ].map((world) => ({ ...street, world })),
  ])
    assert.equal(readLifeWeather(scope, at(1)), undefined);
  for (const clock of [
    null,
    undefined,
    {},
    { version: 2, elapsedMinutes: 240 },
    { version: 1, elapsedMinutes: -1 },
  ])
    assert.equal(readLifeWeather(street, clock), undefined);
  assert.ok(readLifeWeather(street, createLifeClock(Number.MAX_SAFE_INTEGER)));
});

test("authored demo checkpoint crosses from clear to rain and back to clouds on game day nine", () => {
  assert.equal(
    readLifeWeather(street, at(9, 11 * 60 + 45))?.condition,
    "clear",
  );
  assert.equal(readLifeWeather(street, at(9, 12 * 60))?.condition, "rain");
  assert.equal(readLifeWeather(street, at(9, 18 * 60))?.condition, "cloudy");
});
