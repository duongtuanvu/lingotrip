import assert from "node:assert/strict";
import test from "node:test";
import {
  readInventory,
  transactInventory,
  type InventoryState,
} from "../packages/core/inventory.ts";
import { quoteLifeFoodBasketV2 } from "../packages/core/life-food-basket-v2.ts";
import { quoteLifeFoodBasketV4 } from "../packages/core/life-food-basket-v4.ts";
import {
  confirmLifeFoodPurchaseV2,
  readLifeFoodReceiptV2,
} from "../packages/core/life-food-purchase-v2.ts";
import {
  confirmLifeFoodPurchaseV4,
  readLifeFoodReceiptV4,
} from "../packages/core/life-food-purchase-v4.ts";
import {
  advanceLifeHomeMeal,
  readLifeHomeMeal,
  lifeHomeMealReservedEntries,
} from "../packages/core/life-home-meal.ts";
import { lifeHome } from "../packages/core/life-worlds.ts";

const home = { mode: "life", destination: "china", world: lifeHome.world };
const market = { ...home, world: "market" };
function groceries() {
  const empty: InventoryState = {
    version: 1,
    journey: "beijing",
    openingFen: 0,
    fen: 0,
    applied: [],
    lines: [],
    wallet: [],
  };
  const paid = transactInventory(empty, {
    type: "credit",
    id: "life-wage-j02-test",
    fen: 3000,
  });
  assert.ok(paid.ok);
  const tomato = quoteLifeFoodBasketV2(market, paid.state.applied.length, [
    { item: "tomato", quantity: 4 },
  ])!;
  const tomatoes = confirmLifeFoodPurchaseV2(market, paid.state, tomato);
  assert.ok(tomatoes.ok);
  const egg = quoteLifeFoodBasketV4(market, tomatoes.state.applied.length, [
    { item: "egg", quantity: 4 },
  ])!;
  const eggs = confirmLifeFoodPurchaseV4(market, tomatoes.state, egg);
  assert.ok(eggs.ok);
  return { state: eggs.state, tomato: tomatoes.receipt, egg: eggs.receipt };
}
type Request = Parameters<typeof advanceLifeHomeMeal>[2];
const order = (
  state: InventoryState,
  base: number,
  action: Request["action"],
): Request => ({
  base,
  action,
  expectedRevision: state.applied.length,
  target:
    action === "serve" || action === "eat" ? lifeHome.table : lifeHome.kitchen,
});

test("a meal consumes only two raw tomatoes and eggs at cook; interleaving and reload preserve receipts", () => {
  const { state: starting, tomato, egg } = groceries();
  const base = starting.applied.length;
  assert.deepEqual(readLifeHomeMeal(home, starting), {});
  let state = starting;
  let cook: Request | undefined;
  for (const action of ["prep", "cook", "serve", "eat", "clean"] as const) {
    const cmd = order(state, base, action);
    const result = advanceLifeHomeMeal(home, state, cmd);
    assert.ok(result.ok);
    assert.equal(result.replay, false);
    assert.deepEqual(result.state.wallet, state.wallet);
    assert.equal(result.state.applied.length, state.applied.length + 1);
    if (action === "cook") cook = cmd;
    else assert.deepEqual(result.state.lines, state.lines);
    state = JSON.parse(JSON.stringify(result.state));
    if (action === "cook") {
      const other = transactInventory(state, {
        type: "credit",
        id: "life-unrelated-credit-after-cook",
        fen: 100,
      });
      assert.ok(other.ok);
      state = other.state;
    }
  }
  assert.ok(cook);
  assert.deepEqual(readLifeHomeMeal(home, state), {
    current: { base, stage: "cleaned" },
  });
  assert.equal(state.fen, 2100);
  assert.deepEqual(
    state.lines
      .filter((x) => x.owner === "player")
      .map((x) => (x.kind === "stack" ? [x.item, x.count] : []))
      .sort(),
    [
      ["egg", 2],
      ["tomato", 2],
    ],
  );
  assert.deepEqual(
    readLifeFoodReceiptV2(market, state, tomato.orderId),
    tomato,
  );
  assert.deepEqual(readLifeFoodReceiptV4(market, state, egg.orderId), egg);
  assert.deepEqual(advanceLifeHomeMeal(home, state, cook), {
    ok: true,
    state,
    replay: true,
  });
  assert.equal(readLifeHomeMeal(home, starting)?.current, undefined);
});

test("missing second ingredient, stale revisions, wrong world and wrong station do not mutate anything", () => {
  const { state } = groceries();
  const base = state.applied.length;
  const prep = advanceLifeHomeMeal(home, state, order(state, base, "prep"));
  assert.ok(prep.ok);
  const noEgg = {
    ...prep.state,
    lines: prep.state.lines.filter(
      (l) => l.owner !== "player" || l.item !== "egg",
    ),
  };
  const before = structuredClone(noEgg);
  assert.deepEqual(
    advanceLifeHomeMeal(home, noEgg, order(noEgg, base, "cook")),
    { ok: false, reason: "ingredients" },
  );
  assert.deepEqual(noEgg, before);
  const cook = order(prep.state, base, "cook");
  assert.deepEqual(
    advanceLifeHomeMeal(home, prep.state, { ...cook, expectedRevision: base }),
    { ok: false, reason: "changed" },
  );
  assert.deepEqual(
    advanceLifeHomeMeal(home, prep.state, { ...cook, target: lifeHome.table }),
    { ok: false, reason: "invalid" },
  );
  assert.deepEqual(advanceLifeHomeMeal(market, prep.state, cook), {
    ok: false,
    reason: "invalid",
  });
  assert.deepEqual(
    advanceLifeHomeMeal(home, prep.state, order(prep.state, base, "eat")),
    { ok: false, reason: "changed" },
  );
});

test("bad reserved IDs, overlaps, malformed transitions and a meal ID with money fail closed", () => {
  const { state } = groceries();
  const base = state.applied.length;
  const root = `j02-meal-v1-te-r${base}`;
  const prep = `${root}-prep`;
  for (const junk of [
    [`${root}-eat`],
    [prep, `${root}-serve`],
    [prep, `j02-meal-v1-te-r${base + 1}-prep`],
    [`j02-meal-v1-te-r0${base}-prep`],
    [`j02-meal-v2-te-r${base}-prep`],
  ]) {
    const bad = { ...state, applied: [...state.applied, ...junk] };
    assert.ok(readInventory(bad, "beijing"));
    assert.equal(readLifeHomeMeal(home, bad), undefined);
  }
  const bad = transactInventory(
    { ...state },
    { type: "credit", id: prep, fen: 1 },
  );
  assert.ok(bad.ok);
  assert.equal(readLifeHomeMeal(home, bad.state), undefined);
});

test("never starts a meal without five open journal slots", () => {
  const { state } = groceries();
  function atRevision(target: number) {
    return {
      ...state,
      applied: [
        ...state.applied,
        ...Array.from(
          { length: target - state.applied.length },
          (_, i) => `other-test-${i}`,
        ),
      ],
    };
  }
  const full = atRevision(4092);
  assert.deepEqual(advanceLifeHomeMeal(home, full, order(full, 4092, "prep")), {
    ok: false,
    reason: "capacity",
  });
  const enough = atRevision(4091);
  const started = advanceLifeHomeMeal(
    home,
    enough,
    order(enough, 4091, "prep"),
  );
  assert.ok(started.ok);
  assert.equal(lifeHomeMealReservedEntries(home, started.state), 4);
});
