import assert from "node:assert/strict";
import test from "node:test";
import {
  createLifeClock,
  LIFE_MINUTES_PER_DAY,
} from "../packages/core/life-clock.ts";
import {
  lifeConvenienceHours,
  lifeRestaurantHours,
  lifeOfficeHours,
  readLifePlaceHours,
  resolveLifeShopEntry,
  type LifePlaceHoursScope,
} from "../packages/core/life-place-hours.ts";
import { worldById } from "../packages/core/content.ts";
import { readLifeSchedule } from "../packages/core/life-schedule.ts";

const shop: LifePlaceHoursScope = {
  mode: "life",
  destination: "china",
  world: lifeConvenienceHours.world,
  portal: lifeConvenienceHours.portal,
  target: lifeConvenienceHours.target,
  preview: true,
  layered: true,
};
const hours = (min: number) => readLifePlaceHours(shop, createLifeClock(min));

test("open at 08:00 inclusive, close at 20:00 exclusive without gating", () => {
  assert.deepEqual(hours(479), {
    state: "closed",
    access: "unchanged",
    nextOpening: { day: 1, minuteOfDay: 480, minutesUntil: 1 },
  });
  for (const at of [480, 719, 720, 1199])
    assert.deepEqual(hours(at), {
      state: "open",
      access: "unchanged",
      closesAt: 1200,
    });
  assert.deepEqual(hours(1200), {
    state: "closed",
    access: "unchanged",
    nextOpening: { day: 2, minuteOfDay: 480, minutesUntil: 720 },
  });
  assert.deepEqual(hours(1440), {
    state: "closed",
    access: "unchanged",
    nextOpening: { day: 2, minuteOfDay: 480, minutesUntil: 480 },
  });
});
test("weekend customers use daily hours, not the employee shift", () => {
  const saturday = 5 * LIFE_MINUTES_PER_DAY + 540;
  assert.equal(
    readLifeSchedule("retail", createLifeClock(saturday)).dayStatus,
    "off",
  );
  assert.equal(hours(saturday).state, "open");
});
test("only layered Beijing Life preview reports hours; invalid clocks and exit don't block", () => {
  for (const bad of [
    { mode: "travel" },
    { destination: "uk" },
    { preview: false },
    { layered: false },
    { world: "convenience", portal: "back-shop", target: "dongcheng" },
    { portal: "to-hotel" },
    { target: "hotel" },
  ])
    assert.deepEqual(
      readLifePlaceHours({ ...shop, ...bad }, createLifeClock(1200)),
      { state: "unsupported", access: "unchanged" },
    );
  for (const bad of [
    undefined,
    null,
    { version: 2, elapsedMinutes: 480 },
    { version: 1, elapsedMinutes: NaN },
    { version: 1, elapsedMinutes: -1 },
  ])
    assert.deepEqual(readLifePlaceHours(shop, bad), {
      state: "unknown",
      access: "unchanged",
    });
  const end = hours(Number.MAX_SAFE_INTEGER);
  if (end.state === "closed")
    assert.ok(
      Number.isSafeInteger(end.nextOpening.day) &&
        end.nextOpening.minutesUntil > 0,
    );
});

test("the real convenience entrance has an independent return to Dongcheng", () => {
  const outbound = worldById
    .get(shop.world)
    ?.entities.find(({ id }) => id === shop.portal);
  const back = worldById
    .get(shop.target)
    ?.entities.find(({ id }) => id === "back-shop");
  assert.equal(outbound?.target, shop.target);
  assert.equal(back?.target, shop.world);
});

test("only known-closed customer ingress is denied; staff and unknown hours pass", () => {
  assert.deepEqual(resolveLifeShopEntry(hours(479), false), {
    allowed: false,
    nextOpening: { day: 1, minuteOfDay: 480, minutesUntil: 1 },
  });
  assert.deepEqual(resolveLifeShopEntry(hours(479), true), { allowed: true });
  assert.deepEqual(resolveLifeShopEntry(hours(480), false), { allowed: true });
  assert.deepEqual(
    resolveLifeShopEntry(readLifePlaceHours(shop, undefined), false),
    { allowed: true },
  );
  assert.deepEqual(
    resolveLifeShopEntry(
      readLifePlaceHours(
        { ...shop, world: "convenience" },
        createLifeClock(1380),
      ),
      false,
    ),
    { allowed: true },
  );
});

test("restaurant service is distinct from shop hours and restaurant worker shifts", () => {
  const venue = { ...shop, ...lifeRestaurantHours };
  const at = (min: number) => readLifePlaceHours(venue, createLifeClock(min));
  assert.equal(
    readLifeSchedule("restaurant", createLifeClock(480)).dayStatus,
    "active",
  );
  assert.deepEqual(at(480), {
    state: "closed",
    access: "unchanged",
    nextOpening: { day: 1, minuteOfDay: 600, minutesUntil: 120 },
  });
  assert.deepEqual(at(600), {
    state: "open",
    access: "unchanged",
    closesAt: 1260,
  });
  assert.deepEqual(at(1260), {
    state: "closed",
    access: "unchanged",
    nextOpening: { day: 2, minuteOfDay: 600, minutesUntil: 780 },
  });
  const door = worldById
    .get(venue.world)
    ?.entities.find(({ id }) => id === venue.portal);
  assert.equal(door?.target, venue.target);
  assert.equal(
    worldById.get(venue.target)?.entities.find(({ id }) => id === "leave-food")
      ?.target,
    venue.world,
  );
});

test("office visitor hours skip the weekend without changing its worker schedule", () => {
  const venue = { ...shop, ...lifeOfficeHours };
  const at = (minute: number) =>
    readLifePlaceHours(venue, createLifeClock(minute));
  assert.deepEqual(at(539), {
    state: "closed",
    access: "unchanged",
    nextOpening: { day: 1, minuteOfDay: 540, minutesUntil: 1 },
  });
  assert.deepEqual(at(540), {
    state: "open",
    access: "unchanged",
    closesAt: 1020,
  });
  assert.deepEqual(at(4 * 1440 + 1020), {
    state: "closed",
    access: "unchanged",
    nextOpening: { day: 8, minuteOfDay: 540, minutesUntil: 3840 },
  });
  assert.equal(at(6 * 1440 + 540).state, "closed");
  assert.equal(at(7 * 1440 + 540).state, "open");
});
