import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  commitLifeTransitRecovery,
  lifeTransitRecoveryKey,
  viewLifeTransitRecovery,
} from "../apps/web/src/life-transit-recovery-session.ts";

const scope = {
  mode: "life",
  destination: "china",
  world: "dongzhimen",
  preview: true,
  layered: true,
};
const board = {
  scope,
  clock: createLifeClock(22 * 60 + 55),
  board: true,
  agent: false,
  busy: false,
};
const he = {
  ...board,
  clock: createLifeClock(23 * 60 + 10),
  board: false,
  agent: true,
};
const both = { ...he, board: true };
const locks = { request: async (_: string, fn: () => unknown) => fn() } as Pick<
  LockManager,
  "request"
>;
const pin = {
  type: "pin",
  at: "train-board",
  departure: { day: 1, minuteOfDay: 1380 },
} as const;
const confirm = {
  type: "confirm",
  at: "he",
  next: { day: 2, minuteOfDay: 360 },
} as const;
function storage() {
  const map = new Map([
    ["travel", "fixed"],
    ["wallet", "fixed"],
  ]);
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
  };
}

test("the live physical board and He are required; accepted following-day hour survives reload", async () => {
  const io = storage();
  assert.equal(
    (
      await commitLifeTransitRecovery(pin, io, locks, () => ({
        ...board,
        board: false,
      }))
    ).state,
    "unavailable",
  );
  assert.equal(
    (await commitLifeTransitRecovery(pin, io, locks, () => board)).state,
    "saved",
  );
  assert.equal(
    (
      await commitLifeTransitRecovery(confirm, io, locks, () => ({
        ...he,
        agent: false,
      }))
    ).state,
    "unavailable",
  );
  const { state } = await commitLifeTransitRecovery(
    confirm,
    io,
    locks,
    () => he,
  );
  assert.equal(state, "saved");
  assert.deepEqual(viewLifeTransitRecovery(he, io), {
    state: "confirmed",
    next: { day: 2, minuteOfDay: 360 },
  });
  assert.equal(io.getItem("travel"), "fixed");
  assert.equal(io.getItem("wallet"), "fixed");
});

test("leaving resolves only the pinned snapshot captured at the real portal", async () => {
  const io = storage();
  assert.equal(
    (await commitLifeTransitRecovery(pin, io, locks, () => board)).state,
    "saved",
  );
  const leave = { type: "leave-platform", portal: "east-street" } as const;
  assert.equal(
    (
      await commitLifeTransitRecovery(
        leave,
        io,
        locks,
        () => both,
        "other-state",
      )
    ).state,
    "stale",
  );
  assert.equal(viewLifeTransitRecovery(he, io).state, "missed");
  assert.equal(
    (
      await commitLifeTransitRecovery(
        leave,
        io,
        locks,
        () => board,
        io.getItem(lifeTransitRecoveryKey),
      )
    ).state,
    "saved",
  );
  assert.equal(viewLifeTransitRecovery(he, io).state, "dismissed");
});
