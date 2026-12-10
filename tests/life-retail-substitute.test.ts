import assert from "node:assert/strict";
import { test } from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  advanceRetailSubstitute,
  readRetailSubstitute,
  type RetailSubstituteAction,
} from "../packages/core/life-retail.ts";
import {
  inspectRetailSubstitute,
  retailKey,
  retailSubstituteKey,
  writeRetailSubstitute,
} from "../apps/web/src/life-retail-storage.ts";

const context = { destination: "china", world: "convenience", role: "retail" };
const regular = { version: 1, day: 1, stage: "handed-over" };
const day1 = createLifeClock(480);
const day2 = createLifeClock(1440 + 480);
const request = { type: "request", at: "qiao" } as const;
const check = { type: "check-stock", at: "labels" } as const;
const offer = {
  type: "offer",
  at: "cashier-board",
  choice: "two-water",
} as const;
const pack = { type: "pack", at: "labels" } as const;
const handoff = { type: "handoff", at: "cashier-board" } as const;

test("a second ticket needs ordinary handoff evidence, correct location and an active retail shift", () => {
  assert.equal(readRetailSubstitute(1, null, null).state, "locked");
  assert.equal(
    readRetailSubstitute(1, { ...regular, stage: "packed" }, null).state,
    "locked",
  );
  assert.equal(
    readRetailSubstitute(1, { ...regular, day: 2 }, null).state,
    "locked",
  );
  assert.equal(readRetailSubstitute(2, regular, null).state, "offered");
  assert.equal(
    advanceRetailSubstitute(
      { ...context, role: "hospitality" },
      day1,
      1,
      regular,
      null,
      request,
    ).state,
    "closed",
  );
  assert.equal(
    advanceRetailSubstitute(
      context,
      createLifeClock(720),
      1,
      regular,
      null,
      request,
    ).state,
    "closed",
  );
  assert.equal(
    advanceRetailSubstitute(context, day2, 1, regular, null, request).state,
    "closed",
  );
  assert.equal(
    advanceRetailSubstitute(context, day1, 1, regular, null, {
      ...request,
      at: "labels",
    }).state,
    "stale",
  );
});

test("stock and quantity errors cannot reserve goods; explicit consent precedes physical packing and one handoff", () => {
  let ticket: unknown = null;
  const act = (action: RetailSubstituteAction) => {
    const r = advanceRetailSubstitute(
      context,
      day1,
      1,
      regular,
      ticket,
      action,
    );
    if (r.state === "saved") ticket = r.value;
    return r.state;
  };
  assert.equal(act(request), "saved");
  assert.equal(act(offer), "stale");
  assert.equal(act({ ...check, at: "cashier-board" }), "stale");
  assert.equal(act(check), "saved");
  assert.equal(act(pack), "stale");
  assert.equal(act({ ...offer, choice: "milk-in-stock" }), "wrong-stock");
  assert.equal(act({ ...offer, choice: "one-water" }), "wrong-quantity");
  assert.equal((ticket as { stage: string }).stage, "stock-checked");
  assert.equal(act({ ...offer, at: "labels" }), "stale");
  assert.equal(act(offer), "saved");
  assert.equal(act(handoff), "stale");
  assert.equal(act(pack), "saved");
  assert.equal(act(handoff), "saved");
  assert.equal(act(handoff), "stale");
  assert.equal(act(request), "stale");
});

test("a current ticket survives continuation on the next day, and future and corrupt saves fail closed", () => {
  const saved = advanceRetailSubstitute(
    context,
    day1,
    1,
    regular,
    null,
    request,
  );
  assert(saved.state === "saved");
  assert.equal(
    advanceRetailSubstitute(
      context,
      day2,
      2,
      { ...regular, day: 2, stage: "requested" },
      saved.value,
      check,
    ).state,
    "saved",
  );
  assert.equal(
    readRetailSubstitute(2, regular, { ...saved.value, startedDay: 3 }).state,
    "unavailable",
  );
  assert.equal(
    readRetailSubstitute(2, regular, { ...saved.value, qualifiedDay: 2 }).state,
    "unavailable",
  );
  assert.equal(
    readRetailSubstitute(2, regular, { ...saved.value, stage: "paid" }).state,
    "unavailable",
  );
  assert.equal(
    readRetailSubstitute(2, regular, { ...saved.value, version: 2 }).state,
    "unavailable",
  );
});

test("storage only writes exception ticket; no wallet, stock, regular retail or Travel writes", async () => {
  const values = new Map([
    [retailKey, JSON.stringify(regular)],
    ["lingotrip:life:wallet:v1:china", "untouched-wallet"],
    ["lingotrip:rpg:inventory:beijing:v1", "untouched-travel"],
  ]);
  const original = new Map(values);
  const io = {
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => void values.set(k, v),
  };
  const ids: string[] = [];
  const locks = {
    request: async (key: string, callback: () => unknown) => {
      ids.push(key);
      return callback();
    },
  } as Pick<LockManager, "request">;
  assert.equal(inspectRetailSubstitute(context, io).state, "offered");
  assert.equal(
    (await writeRetailSubstitute(context, 1, request, io, undefined)).state,
    "unavailable",
  );
  for (const action of [request, check, offer, pack, handoff])
    assert.equal(
      (await writeRetailSubstitute(context, 1, action, io, locks)).state,
      "saved",
    );
  assert.deepEqual(
    ids,
    Array.from({ length: 5 }, () => [
      "lingotrip:life:clock:v1:china",
      retailKey,
    ]).flat(),
  );
  const view = inspectRetailSubstitute(context, io);
  assert(view.state === "active" && view.ticket.stage === "handed-over");
  values.delete(retailSubstituteKey);
  assert.deepEqual(values, original);
  values.set(retailSubstituteKey, "not-json");
  assert.equal(
    (await writeRetailSubstitute(context, 1, request, io, locks)).state,
    "unavailable",
  );
  assert.equal(values.get(retailSubstituteKey), "not-json");
});
