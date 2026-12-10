import assert from "node:assert/strict";
import { test } from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  transactInventory,
  type InventoryState,
} from "../packages/core/inventory.ts";
import {
  applyLogisticsWeeklyPay,
  quoteLogisticsWeeklyPay,
} from "../packages/core/life-logistics-weekly-pay.ts";

const scope = { destination: "china", world: "market", role: "logistics" };
const wallet = (): InventoryState => ({
  version: 1,
  journey: "beijing",
  fen: 0,
  openingFen: 0,
  lines: [],
  applied: [],
  wallet: [],
});
const now = createLifeClock(14 * 1440 + 500);

test("group oldest closed week, skip prior receipts, append exact canonical per-day wages", () => {
  const initial = transactInventory(wallet(), {
    id: "life-wage-logistics-day-2",
    type: "credit",
    fen: 600,
  });
  assert.ok(initial.ok);
  const accrued = [1, 2, 3, 4, 5, 8, 15];
  const current = quoteLogisticsWeeklyPay(scope, initial.state, now, accrued);
  assert.equal(current.state, "ready");
  assert.ok(current.state === "ready");
  assert.deepEqual(current.quote.days, [1, 3, 4, 5]);
  assert.equal(current.quote.amountFen, 2400);
  const result = applyLogisticsWeeklyPay(
    scope,
    initial.state,
    now,
    accrued,
    current.quote,
  );
  assert.ok(result.ok);
  assert.equal(result.state.fen, 3000);
  assert.deepEqual(
    result.state.wallet.map((row) => row.id),
    [2, 1, 3, 4, 5].map((day) => `life-wage-logistics-day-${day}`),
  );
  assert.deepEqual(result.state.wallet.slice(0, 1), initial.state.wallet);
  const next = quoteLogisticsWeeklyPay(scope, result.state, now, accrued);
  assert.ok(next.state === "ready");
  assert.deepEqual(next.quote.days, [8]);
  assert.deepEqual(
    applyLogisticsWeeklyPay(scope, result.state, now, accrued, current.quote),
    { ok: false, reason: "changed" },
  );
});

test("week only closes at Monday midnight and empty evidence never retroactively pays", () => {
  const previous = createLifeClock(7 * 1440 - 1);
  const monday = createLifeClock(7 * 1440);
  assert.deepEqual(quoteLogisticsWeeklyPay(scope, wallet(), previous, [1, 5]), {
    state: "none",
  });
  assert.equal(
    quoteLogisticsWeeklyPay(scope, wallet(), monday, [1, 5]).state,
    "ready",
  );
  assert.deepEqual(quoteLogisticsWeeklyPay(scope, wallet(), now, []), {
    state: "none",
  });
  assert.deepEqual(quoteLogisticsWeeklyPay(scope, wallet(), now, undefined), {
    state: "invalid",
  });
});

test("rejects weekend, future, repeated and unordered days, and invalid game scope", () => {
  for (const evidence of [[6], [16], [2, 1], [1, 1], [1.5]]) {
    assert.deepEqual(quoteLogisticsWeeklyPay(scope, wallet(), now, evidence), {
      state: "invalid",
    });
  }
  assert.deepEqual(
    quoteLogisticsWeeklyPay({ ...scope, role: "office" }, wallet(), now, [1]),
    { state: "invalid" },
  );
  assert.deepEqual(
    quoteLogisticsWeeklyPay(scope, wallet(), createLifeClock(14 * 1440 + 479), [
      15,
    ]),
    { state: "invalid" },
  );
});

test("fails closed on corrupt wage markers or amount", () => {
  const bad = transactInventory(wallet(), {
    id: "life-wage-logistics-day-1",
    type: "credit",
    fen: 599,
  });
  assert.ok(bad.ok);
  assert.deepEqual(quoteLogisticsWeeklyPay(scope, bad.state, now, [1]), {
    state: "invalid",
  });
  assert.deepEqual(
    quoteLogisticsWeeklyPay(
      scope,
      { ...wallet(), applied: ["life-wage-logistics-day-1"] },
      now,
      [1],
    ),
    { state: "invalid" },
  );
});

test("stale minute, exact H04 evidence, days and wallet revision must all match", () => {
  const initial = wallet();
  const current = quoteLogisticsWeeklyPay(scope, initial, now, [1, 5, 8]);
  assert.ok(current.state === "ready");
  const topped = transactInventory(initial, {
    id: "unrelated-credit",
    type: "credit",
    fen: 1,
  });
  assert.ok(topped.ok);
  for (const result of [
    applyLogisticsWeeklyPay(
      scope,
      initial,
      createLifeClock(now.elapsedMinutes + 1),
      [1, 5, 8],
      current.quote,
    ),
    applyLogisticsWeeklyPay(scope, initial, now, [1, 5, 9], current.quote),
    applyLogisticsWeeklyPay(scope, initial, now, [1, 5, 8], {
      ...current.quote,
      days: [5, 1],
    }),
    applyLogisticsWeeklyPay(scope, topped.state, now, [1, 5, 8], current.quote),
  ])
    assert.deepEqual(result, { ok: false, reason: "changed" });
});

test("no partial payout if all wages and reserved returns cannot fit", () => {
  const funded = transactInventory(wallet(), {
    id: "other-income",
    type: "credit",
    fen: 9_998_900,
  });
  assert.ok(funded.ok);
  assert.deepEqual(quoteLogisticsWeeklyPay(scope, funded.state, now, [1, 2]), {
    state: "capacity",
  });
  assert.equal(funded.state.fen, 9_998_900);
  assert.deepEqual(funded.state.applied, ["other-income"]);
  const nearFull = {
    ...wallet(),
    applied: Array.from({ length: 4095 }, (_, i) => `old-${i}`),
  };
  assert.deepEqual(quoteLogisticsWeeklyPay(scope, nearFull, now, [1, 2]), {
    state: "capacity",
  });
});
