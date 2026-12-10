import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import { worldById } from "../packages/core/content.ts";
import {
  lifeStationDemo,
  readLifeStationDeparture,
  type LifeStationScope,
} from "../packages/core/life-station-departures.ts";
const board: LifeStationScope = {
  mode: "life",
  destination: "china",
  world: lifeStationDemo.world,
  board: lifeStationDemo.board,
  preview: true,
  layered: true,
};

test("daily authored departures include exact boundaries and wrap past the last train", () => {
  for (const [source, day, minuteOfDay, minutesUntil] of [
    [0, 1, 360, 360],
    [359, 1, 360, 1],
    [360, 1, 360, 0],
    [361, 1, 375, 14],
    [1379, 1, 1380, 1],
    [1380, 1, 1380, 0],
    [1381, 2, 360, 419],
    [1439, 2, 360, 361],
    [1440, 2, 360, 360],
    [6 * 1440 + 1381, 8, 360, 419],
  ])
    assert.deepEqual(readLifeStationDeparture(board, createLifeClock(source)), {
      state: "scheduled",
      day,
      minuteOfDay,
      minutesUntil,
      access: "unchanged",
    });
});
test("only the exact real board supports the preview; corrupt clock is neutral", () => {
  assert.equal(
    worldById.get(board.world)?.entities.find(({ id }) => id === board.board)
      ?.kind,
    "object",
  );
  for (const bad of [
    { mode: "travel" },
    { destination: "uk" },
    { world: "pek-arrivals" },
    { board: "ticket-machine" },
    { preview: false },
    { layered: false },
  ])
    assert.deepEqual(
      readLifeStationDeparture({ ...board, ...bad }, createLifeClock(360)),
      { state: "unsupported", access: "unchanged" },
    );
  for (const bad of [
    null,
    { version: 2, elapsedMinutes: 360 },
    { version: 1, elapsedMinutes: NaN },
  ])
    assert.deepEqual(readLifeStationDeparture(board, bad), {
      state: "unknown",
      access: "unchanged",
    });
});
