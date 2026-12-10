import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  advanceBeihaiWeekend,
  beihaiWeekend as at,
  readBeihaiWeekend,
  type BeihaiWeekendContext,
} from "../packages/core/life-beihai-weekend.ts";

const day = (n: number, min: number) => createLifeClock((n - 1) * 1440 + min);
const setup = (position: "start" | "arrival"): BeihaiWeekendContext => ({
  mode: "life",
  destination: "china",
  world: at.world,
  role: "logistics",
  preview: true,
  layered: true,
  busy: false,
  player: position === "start" ? at.startApproach : at.arrivalApproach,
  actors: [{ id: at.npc, visible: true, ...at[position] }],
});
const accept = { type: "accept", at: at.npc, week: 1 } as const;
const done = { type: "complete", at: at.lookout, week: 1 } as const;
const dismiss = { type: "dismiss", at: at.npc, week: 1 } as const;
function saved(result: ReturnType<typeof advanceBeihaiWeekend>) {
  assert.equal(result.state, "saved");
  if (result.state !== "saved") throw new Error("Expected valid save");
  return JSON.parse(JSON.stringify(result.value));
}

test("only this preview Life park offers the walk at the weekend hours", () => {
  const ctx = setup("start");
  for (const [date, min] of [
    [5, 600],
    [6, 599],
    [6, 780],
    [7, 840],
    [8, 600],
  ])
    assert.equal(readBeihaiWeekend(ctx, day(date, min), null).state, "closed");
  for (const [date, min] of [
    [6, 600],
    [6, 779],
    [7, 600],
    [13, 650],
  ])
    assert.deepEqual(readBeihaiWeekend(ctx, day(date, min), null), {
      state: "offered",
      canAccept: true,
      week: Math.floor((date - 1) / 7) + 1,
    });
  assert.equal(
    readBeihaiWeekend({ ...ctx, role: "hospitality" }, day(6, 840), null).state,
    "closed",
  );
  assert.equal(
    readBeihaiWeekend({ ...ctx, mode: "travel" }, day(6, 600), null).state,
    "closed",
  );
  assert.equal(
    readBeihaiWeekend({ ...ctx, role: "unknown" }, day(6, 600), null).state,
    "closed",
  );
});
test("explicit acceptance needs visible real Marta; walking only progresses on joint arrival and real target", () => {
  const ctx = setup("start");
  const morning = day(6, 600);
  assert.equal(
    advanceBeihaiWeekend(ctx, morning, null, { ...accept, week: 2 }).state,
    "stale",
  );
  assert.equal(
    advanceBeihaiWeekend({ ...ctx, actors: [] }, morning, null, accept).state,
    "stale",
  );
  assert.equal(
    advanceBeihaiWeekend(
      { ...ctx, actors: [...ctx.actors, ...ctx.actors] },
      morning,
      null,
      accept,
    ).state,
    "stale",
  );
  const entry = saved(advanceBeihaiWeekend(ctx, morning, null, accept));
  assert.deepEqual(readBeihaiWeekend(ctx, morning, entry), {
    state: "walking",
    week: 1,
    target: at.arrival,
    canComplete: false,
  });
  assert.equal(
    advanceBeihaiWeekend(ctx, morning, entry, done).state,
    "not-together",
  );
  const arrived = setup("arrival");
  assert.equal(
    advanceBeihaiWeekend(
      { ...arrived, player: at.startApproach },
      morning,
      entry,
      done,
    ).state,
    "not-together",
  );
  assert.equal(
    advanceBeihaiWeekend({ ...arrived, busy: true }, morning, entry, done)
      .state,
    "paused",
  );
  const ended = saved(advanceBeihaiWeekend(arrived, morning, entry, done));
  assert.equal(readBeihaiWeekend(arrived, morning, ended).state, "completed");
  assert.equal(
    advanceBeihaiWeekend(arrived, morning, ended, done).state,
    "stale",
  );
  assert.equal(ended.run.journal.at(-1).kind, "receipt");
});
test("skip is optional, no replay that weekend, and malformed/future journals fail closed", () => {
  const ctx = setup("start");
  const sat = day(6, 600);
  const skipped = saved(advanceBeihaiWeekend(ctx, sat, null, dismiss));
  assert.equal(readBeihaiWeekend(ctx, day(7, 600), skipped).state, "dismissed");
  assert.equal(readBeihaiWeekend(ctx, day(13, 600), skipped).state, "offered");
  const active = saved(advanceBeihaiWeekend(ctx, sat, null, accept));
  assert.equal(readBeihaiWeekend(ctx, day(7, 600), active).state, "expired");
  assert.equal(
    readBeihaiWeekend(ctx, day(6, 600), {
      ...active,
      run: { ...active.run, journal: [] },
    }).state,
    "unavailable",
  );
  assert.equal(
    readBeihaiWeekend(ctx, day(6, 600), { ...active, day: 7 }).state,
    "unavailable",
  );
});

test("a moved weekend record or backward time cannot replay an occurrence", () => {
  const ctx = setup("start");
  const active = saved(advanceBeihaiWeekend(ctx, day(6, 630), null, accept));
  assert.equal(
    readBeihaiWeekend(ctx, day(6, 615), active).state,
    "unavailable",
  );
  assert.equal(
    readBeihaiWeekend(ctx, day(7, 645), { ...active, day: 7 }).state,
    "unavailable",
  );
});
