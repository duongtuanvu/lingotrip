import assert from "node:assert/strict";
import test from "node:test";
import { decodeLifeFoodBasketOrderId } from "../packages/core/life-food-basket.ts";
import { decodeLifeFoodBasketV2OrderId } from "../packages/core/life-food-basket-v2.ts";
import {
  decodeLifeFoodBasketV3OrderId as decode,
  parseLifeFoodBasketV3Quote as parse,
  quoteLifeFoodBasketV3 as quote,
} from "../packages/core/life-food-basket-v3.ts";

const ctx = { mode: "life", destination: "china", world: "market" };
const garlic = { item: "garlic", quantity: 2 };
const rice = { item: "rice", quantity: 5 };

test("v3 quotes actual garlic and rice in canonical order with exact simulated price and mass", () => {
  const mixed = quote(ctx, 42, [garlic, rice]);
  assert.ok(mixed);
  assert.equal(mixed.orderId, "j01-food-v3-r42-g5-a2");
  assert.deepEqual(
    mixed.lines.map((l) => l.item),
    ["rice", "garlic"],
  );
  assert.equal(mixed.totalFen, 640);
  assert.equal(mixed.totalWeightGrams, 590);
  assert.deepEqual(quote(ctx, 42, [rice, garlic]), mixed);
  assert.deepEqual(parse(ctx, JSON.parse(JSON.stringify(mixed))), mixed);
  assert.deepEqual(decode(ctx, mixed.orderId), mixed);
  assert.equal(quote(ctx, 0, [garlic])?.totalFen, 240);
  assert.equal(
    quote(ctx, 1, [garlic, { item: "banana", quantity: 1 }])?.totalWeightGrams,
    210,
  );
});

test("v1/v2 remain exact and never admit garlic", () => {
  const earlier = ["j01-food-v1-r0-b2", "j01-food-v2-r0-t1-g5"];
  assert.equal(decodeLifeFoodBasketOrderId(ctx, earlier[0])?.totalFen, 400);
  assert.equal(decodeLifeFoodBasketV2OrderId(ctx, earlier[1])?.totalFen, 550);
  for (const id of earlier) assert.equal(decode(ctx, id), undefined);
  const v3 = "j01-food-v3-r0-b1-a2";
  assert.equal(decodeLifeFoodBasketOrderId(ctx, v3), undefined);
  assert.equal(decodeLifeFoodBasketV2OrderId(ctx, v3), undefined);
  assert.equal(quote(ctx, 1, [rice]), undefined);
});
test("v3 quantity, scope and identity validate without coercion", () => {
  for (const quantity of [-1, 0, 1.25, "2", NaN, Infinity, 1000])
    assert.equal(quote(ctx, 0, [{ item: "garlic", quantity }]), undefined);
  assert.equal(quote(ctx, 4096, [garlic]), undefined);
  assert.equal(quote({ ...ctx, mode: "travel" }, 0, [garlic]), undefined);
  assert.equal(quote(ctx, 0, [garlic, garlic]), undefined);
  for (const id of [
    "j01-food-v3-r01-a2",
    "j01-food-v3-r1-a2-g1",
    "j01-food-v3-r1-g1",
    "j01-food-v3-r1-a0",
    "j01-food-v3-r1-a2\n",
  ])
    assert.equal(decode(ctx, id), undefined);
  const max = quote(
    ctx,
    4095,
    ["banana", "tomato", "rice", "garlic"].map((item) => ({
      item,
      quantity: 999,
    })),
  );
  assert.ok(max);
  assert.equal(max.orderId.length, 37);
  assert.deepEqual(decode(ctx, max.orderId), max);
});

test("a tampered or marked-paid quote never yields a valid quote", () => {
  const good = quote(ctx, 2, [rice, garlic]);
  assert.ok(good);
  for (const forged of [
    { ...good, paid: true },
    { ...good, totalFen: 1 },
    { ...good, totalWeightGrams: 0 },
    { ...good, lines: [...good.lines].reverse() },
    { ...good, lines: good.lines.map((line) => ({ ...line, unit: "quả" })) },
  ])
    assert.equal(parse(ctx, forged), undefined);
});
