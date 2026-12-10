import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  advanceRetailRefusal,
  decodeRetailRefusal,
  retailRefusalId,
  retailRefusalTargets as at,
  type RetailRefusalAction,
} from "../packages/core/life-retail-refusal.ts";

const ctx = { destination: "china", role: "retail", world: at.world };
const original = Object.freeze({
  version: 1,
  qualifiedDay: 1,
  startedDay: 1,
  stage: "handed-over",
});
const clock = createLifeClock(10 * 60);
const receive = { type: "receive", at: at.manager } as const;
const check = { type: "check-stock", at: at.shelf } as const;
const offer = { type: "offer", at: at.counter, choice: "two-water" } as const;
const confirm = { type: "confirm", at: at.counter, choice: "confirm" } as const;
const act = (input: unknown, action: RetailRefusalAction) =>
  advanceRetailRefusal(ctx, clock, 1, original, input, action);
function save(result: ReturnType<typeof act>) {
  assert.equal(result.state, "saved");
  if (result.state !== "saved") throw new Error("No save");
  return JSON.parse(JSON.stringify(result.value));
}

test("canonical completed H11 unlocks a second customer only in an active retail shift", () => {
  assert.equal(act(null, receive).state, "saved");
  assert.equal(
    advanceRetailRefusal(
      ctx,
      clock,
      1,
      { ...original, stage: "consented" },
      null,
      receive,
    ).state,
    "prerequisite",
  );
  assert.equal(
    advanceRetailRefusal(ctx, clock, 2, original, null, receive).state,
    "closed",
  );
  assert.equal(
    advanceRetailRefusal(
      { ...ctx, role: "factory" },
      clock,
      1,
      original,
      null,
      receive,
    ).state,
    "closed",
  );
  assert.equal(
    advanceRetailRefusal(ctx, createLifeClock(0), 1, original, null, receive)
      .state,
    "closed",
  );
});

test("truthful two-bottle offer records decline, never consent or handoff", () => {
  const first = save(act(null, receive));
  assert.equal(act(first, offer).state, "stale");
  const stock = save(act(first, check));
  assert.equal(
    act(stock, { ...offer, choice: "milk-in-stock" }).state,
    "wrong-stock",
  );
  assert.equal(
    act(stock, { ...offer, choice: "one-water" }).state,
    "wrong-quantity",
  );
  const declined = save(act(stock, offer));
  assert.deepEqual(declined, {
    version: 1,
    caseId: retailRefusalId,
    day: 1,
    stage: "declined",
  });
  assert.equal(act(declined, offer).state, "stale");
});

test("resume supports both natural no-sale responses, not packing or billing", () => {
  const declined = save(act(save(act(save(act(null, receive)), check)), offer));
  assert.equal(act(declined, { ...confirm, at: at.shelf }).state, "stale");
  for (const choice of ["pack-water", "charge-water"] as const)
    assert.deepEqual(act(declined, { ...confirm, choice }), {
      state: "customer-declined",
    });
  assert.deepEqual(act(declined, { ...confirm, choice: "confirm-one-water" }), {
    state: "wrong-quantity",
  });
  const completed = save(act(declined, confirm));
  assert.deepEqual(
    completed,
    save(act(declined, { ...confirm, choice: "alternateConfirm" })),
  );
  assert.equal(completed.stage, "closed-no-sale");
  assert.deepEqual(act(completed, confirm), { state: "already-closed" });
  assert.equal(original.stage, "handed-over");
});

test("bad saves fail closed; unresolved previous-day cases cannot quietly close in a new shift", () => {
  const declined = {
    version: 1,
    caseId: retailRefusalId,
    day: 1,
    stage: "declined",
  };
  for (const invalid of [
    { ...declined, caseId: "substitute" },
    { ...declined, day: 6 },
    { ...declined, stage: "consented" },
  ]) {
    assert.equal(decodeRetailRefusal(invalid), undefined);
    assert.equal(act(invalid, confirm).state, "unavailable");
  }
  assert.equal(act({ ...declined, day: 2 }, confirm).state, "unavailable");
  assert.equal(
    advanceRetailRefusal(
      ctx,
      createLifeClock(1440 + 600),
      2,
      original,
      declined,
      confirm,
    ).state,
    "stale",
  );
  assert.equal(
    advanceRetailRefusal(
      ctx,
      createLifeClock(1440 + 600),
      2,
      original,
      declined,
      receive,
    ).state,
    "saved",
  );
});
