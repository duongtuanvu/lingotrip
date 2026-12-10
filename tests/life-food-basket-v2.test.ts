import assert from "node:assert/strict";
import test from "node:test";
import {
  decodeLifeFoodBasketOrderId,
  parseLifeFoodBasketQuote,
  quoteLifeFoodBasket,
} from "../packages/core/life-food-basket.ts";
import {
  decodeLifeFoodBasketV2OrderId,
  parseLifeFoodBasketV2Quote,
  quoteLifeFoodBasketV2,
} from "../packages/core/life-food-basket-v2.ts";

const context = { mode: "life", destination: "china", world: "market" };
const rice = (quantity: unknown) => ({ item: "rice", quantity });
const tomato = (quantity: unknown) => ({ item: "tomato", quantity });
const banana = (quantity: unknown) => ({ item: "banana", quantity });
const mix = () => quoteLifeFoodBasketV2(context, 42, [rice(5), tomato(2)])!;

test("v2 normalizes order and uses integer counts, rice 100 g increments, fen and grams", () => {
  const quote = mix();
  assert.equal(quote.orderId, "j01-food-v2-r42-t2-g5");
  assert.equal(quote.totalFen, 700);
  assert.equal(quote.totalWeightGrams, 760);
  assert.deepEqual(quote.lines, [
    {
      item: "tomato",
      quantity: 2,
      unit: "quả",
      unitFen: 150,
      lineFen: 300,
      gramsPerUnit: 130,
      weightGrams: 260,
    },
    {
      item: "rice",
      quantity: 5,
      unit: "100 g",
      unitFen: 80,
      lineFen: 400,
      gramsPerUnit: 100,
      weightGrams: 500,
    },
  ]);
  assert.equal("afterFen" in quote, false);
  assert.ok(Object.isFrozen(quote) && Object.isFrozen(quote.lines));
  assert.ok(quote.lines.every(Object.isFrozen));
  assert.deepEqual(
    quoteLifeFoodBasketV2(context, 42, [tomato(2), rice(5)]),
    quote,
  );
  assert.deepEqual(
    decodeLifeFoodBasketV2OrderId(context, quote.orderId),
    quote,
  );
  assert.deepEqual(
    parseLifeFoodBasketV2Quote(context, JSON.parse(JSON.stringify(quote))),
    quote,
  );
});

test("v1 banana stays on original codec; new single-SKU and three-SKU v2 orders work", () => {
  const v1 = quoteLifeFoodBasket(context, 42, [banana(2)])!;
  assert.equal(v1.orderId, "j01-food-v1-r42-b2");
  assert.deepEqual(v1.lines, [
    { item: "banana", quantity: 2, unit: "quả", unitFen: 200, lineFen: 400 },
  ]);
  assert.deepEqual(parseLifeFoodBasketQuote(context, v1), v1);
  assert.deepEqual(decodeLifeFoodBasketOrderId(context, v1.orderId), v1);
  assert.equal(quoteLifeFoodBasketV2(context, 42, [banana(2)]), undefined);
  assert.equal(decodeLifeFoodBasketV2OrderId(context, v1.orderId), undefined);
  assert.equal(
    decodeLifeFoodBasketV2OrderId(context, "j01-food-v2-r42-b2"),
    undefined,
  );
  assert.equal(decodeLifeFoodBasketOrderId(context, mix().orderId), undefined);
  assert.equal(
    quoteLifeFoodBasketV2(context, 0, [tomato(1)])?.orderId,
    "j01-food-v2-r0-t1",
  );
  assert.equal(
    quoteLifeFoodBasketV2(context, 0, [rice(1)])?.orderId,
    "j01-food-v2-r0-g1",
  );
  const all = quoteLifeFoodBasketV2(context, 4095, [
    rice(999),
    tomato(999),
    banana(999),
  ])!;
  assert.equal(all.orderId, "j01-food-v2-r4095-b999-t999-g999");
  assert.equal(all.orderId.length, 32);
  assert.match(all.orderId, /^[a-z0-9][a-z0-9-]{0,63}$/u);
  assert.equal(all.totalFen, 429_570);
  assert.equal(all.totalWeightGrams, 349_650);
  assert.deepEqual(decodeLifeFoodBasketV2OrderId(context, all.orderId), all);
});

test("invalid scope, revision, quantities and invalid drafts reject without coercion", () => {
  for (const scope of [
    null,
    Object.create(context),
    { ...context, mode: "travel" },
    { ...context, destination: "uk" },
    { ...context, world: "convenience" },
    {
      ...context,
      get world() {
        throw new Error("do not invoke");
      },
    },
  ])
    assert.equal(quoteLifeFoodBasketV2(scope, 0, [rice(1)]), undefined);
  for (const revision of [-0, -1, 4096, 1.1, "2", Infinity, NaN])
    assert.equal(
      quoteLifeFoodBasketV2(context, revision, [rice(1)]),
      undefined,
    );
  for (const quantity of [0, -0, -1, 1000, "5", 0.5, Infinity, NaN])
    assert.equal(
      quoteLifeFoodBasketV2(context, 0, [rice(quantity)]),
      undefined,
    );
  for (const raw of [
    [],
    Array(1),
    [tomato(1), tomato(2)],
    [{ item: "water", quantity: 1 }],
    [{ item: "rice", quantity: 5, unitFen: 1 }],
    Object.assign([rice(1)], { afterFen: 0 }),
    Object.defineProperty([rice(1)], "0", {
      get: () => {
        throw new Error("do not invoke");
      },
    }),
  ])
    assert.equal(quoteLifeFoodBasketV2(context, 0, raw), undefined);
});

test("noncanonical order identity rejects instead of normalizing input", () => {
  for (const id of [
    "j01-food-v2-r42",
    "j01-food-v2-r42-g5-t2",
    "j01-food-v2-r42-t2-t3",
    "j01-food-v2-r042-t2",
    "j01-food-v2-r42-t02",
    "j01-food-v2-r+1-g2",
    "j01-food-v2-r42-t2\n",
    "j01-food-v2-r42-t2-",
    "j01-food-v2-r42-r2",
    "j01-food-v2-r4096-t2",
    "j01-food-v2-r0-t1000",
    "x".repeat(65),
  ])
    assert.equal(decodeLifeFoodBasketV2OrderId(context, id), undefined, id);
});

test("tampered pricing, weights, order, merchant and presentation fields cannot validate", () => {
  const quote = mix();
  const [first, second] = quote.lines;
  for (const input of [
    { ...quote, version: 1 },
    { ...quote, expectedRevision: 43 },
    { ...quote, orderId: "j01-food-v2-r42-t3-g5" },
    { ...quote, merchant: "npc:convenience:qiao" },
    { ...quote, totalFen: "700" },
    { ...quote, totalFen: 701 },
    { ...quote, totalWeightGrams: 759 },
    { ...quote, paid: true },
    { ...quote, lines: [first] },
    { ...quote, lines: [second, first] },
    { ...quote, lines: [{ ...first, item: "banana" }, second] },
    { ...quote, lines: [{ ...first, unit: "gam" }, second] },
    { ...quote, lines: [{ ...first, quantity: 3 }, second] },
    { ...quote, lines: [{ ...first, unitFen: 149 }, second] },
    { ...quote, lines: [{ ...first, lineFen: 299 }, second] },
    { ...quote, lines: [{ ...first, gramsPerUnit: 129 }, second] },
    { ...quote, lines: [{ ...first, weightGrams: 261 }, second] },
    { ...quote, lines: [first, { ...second, paid: true }] },
    {
      ...quote,
      get totalFen() {
        throw new Error("do not invoke");
      },
    },
    Object.create(quote),
  ])
    assert.equal(parseLifeFoodBasketV2Quote(context, input), undefined);
});
