import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  isLifeBadmintonOpen,
  lifeBadmintonHours,
  lifeBadmintonRallies,
  lifeBadmintonReturnCue,
  lifeBadmintonReturnSide,
  restLifeBadminton,
  returnLifeBadminton,
  startLifeBadminton,
  type LifeBadmintonPresence,
  type LifeBadmintonSide,
} from "../apps/web/src/life-beihai-badminton.ts";
import { lifeBadmintonCourt as court } from "../apps/web/src/life-beihai-badminton-court.ts";

const atPartner: LifeBadmintonPresence = {
  mode: "life",
  destination: "china",
  world: court.world,
  preview: true,
  layered: true,
  active: true,
  visible: true,
  navigating: false,
  player: court.npcApproach,
  target: { ...court.partner, id: court.npc, visible: true },
};

function at(side: LifeBadmintonSide): LifeBadmintonPresence {
  return { ...atPartner, target: undefined, player: court.receive[side] };
}

function start() {
  const result = startLifeBadminton(
    createLifeClock(lifeBadmintonHours.opensAt),
    atPartner,
  );
  assert.ok(result);
  return result;
}

test("badminton opens at 08:00 exactly and closes at 19:00 on each in-game day", () => {
  for (const day of [0, 1, 6, 7, 21]) {
    for (const [minute, open] of [
      [479, false],
      [480, true],
      [1139, true],
      [1140, false],
    ] as const) {
      const clock = createLifeClock(day * 1440 + minute);
      assert.equal(isLifeBadmintonOpen(clock), open);
      assert.equal(!!startLifeBadminton(clock, atPartner), open);
    }
  }
  for (const bad of [
    undefined,
    null,
    NaN,
    true,
    { elapsedMinutes: 480 },
    { version: 2, elapsedMinutes: 480 },
    { version: 1, elapsedMinutes: 480.5 },
  ]) {
    assert.equal(isLifeBadmintonOpen(bad), false);
  }
});

test("starting demands the authored visible NPC, walkable approach and stationary opt-in Life scene", () => {
  const clock = createLifeClock(12 * 60);
  const malformed: Partial<LifeBadmintonPresence>[] = [
    { mode: "travel" },
    { destination: "london" },
    { world: "market" },
    { preview: false },
    { layered: false },
    { active: false },
    { visible: false },
    { navigating: true },
    { target: undefined },
    { target: { ...atPartner.target!, id: "marta" } },
    { target: { ...atPartner.target!, x: court.partner.x + 0.5 } },
    { target: { ...atPartner.target!, visible: false } },
    { player: { x: NaN, y: 9 } },
    { player: court.partner },
    { player: court.receive.left },
  ];
  for (const patch of malformed)
    assert.equal(
      startLifeBadminton(clock, { ...atPartner, ...patch }),
      undefined,
    );
  assert.equal(startLifeBadminton(clock, undefined), undefined);
  assert.deepEqual(startLifeBadminton(clock, atPartner), {
    phase: "playing",
    rallyIndex: 0,
    side: "left",
    score: 0,
    attempts: 0,
  });
});

test("deterministic three spatial returns score L/R/L and are pure, without a reflex deadline", () => {
  const first = start();
  const initial = JSON.stringify(first);
  let next = first;
  for (let i = 0; i < lifeBadmintonRallies.length; i++) {
    const side = lifeBadmintonRallies[i];
    assert.equal(next.side, side);
    assert.equal(lifeBadmintonReturnSide(court.receive[side]), side);
    assert.match(
      lifeBadmintonReturnCue[side].vi,
      /Bạn hãy sang vạch bên (?:trái|phải) để đón cầu nhé\./u,
    );
    next = returnLifeBadminton(next, i, at(side));
    assert.equal(next.score, i + 1);
    assert.equal(next.outcome, "returned");
    assert.equal(next.attempts, i + 1);
    assert.equal(
      returnLifeBadminton(next, i, at(side)),
      next,
      "stale duplicate does not score",
    );
  }
  assert.equal(JSON.stringify(first), initial);
  assert.deepEqual(next, {
    phase: "completed",
    attempts: 3,
    rallyIndex: 3,
    score: 3,
    outcome: "returned",
  });
  assert.equal(returnLifeBadminton(next, 3, at("left")), next);
});

test("wrong receiving mark consumes a rally but invalid scene and off-court actions do not", () => {
  const match = start();
  for (const patch of [
    { mode: "travel" },
    { world: "hutong" },
    { visible: false },
    { navigating: true },
    { player: court.npcApproach },
  ]) {
    assert.equal(
      returnLifeBadminton(match, 0, { ...at("left"), ...patch }),
      match,
    );
  }
  assert.equal(returnLifeBadminton(match, 1, at("left")), match);
  assert.equal(returnLifeBadminton(match, 0, undefined), match);
  assert.equal(lifeBadmintonReturnSide({ x: Infinity, y: 0 }), undefined);
  const miss = returnLifeBadminton(match, 0, at("right"));
  assert.equal(miss.attempts, 1);
  assert.equal(miss.score, 0);
  assert.equal(miss.outcome, "missed-zone");
  assert.equal(miss.side, "right");
  const recover = returnLifeBadminton(miss, 1, at("right"));
  assert.equal(recover.score, 1);
  assert.equal(recover.rallyIndex, 2);
});

test("rest ends immediately without a reward or extra attempt and allows a fresh training run", () => {
  const first = start();
  const attempted = returnLifeBadminton(first, 0, at("left"));
  const rested = restLifeBadminton(attempted);
  assert.deepEqual(rested, {
    phase: "rested",
    rallyIndex: 1,
    score: 1,
    attempts: 1,
    outcome: "returned",
  });
  assert.equal(restLifeBadminton(rested), rested);
  assert.equal(returnLifeBadminton(rested, 1, at("right")), rested);
  assert.deepEqual(start(), first);
});
