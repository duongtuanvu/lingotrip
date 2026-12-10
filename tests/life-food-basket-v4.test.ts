import test from "node:test";
import assert from "node:assert/strict";
import { quoteLifeFoodBasket } from "../packages/core/life-food-basket.ts";
import { quoteLifeFoodBasketV2 } from "../packages/core/life-food-basket-v2.ts";
import { quoteLifeFoodBasketV3 } from "../packages/core/life-food-basket-v3.ts";
import {
  decodeLifeFoodBasketV4OrderId as decode,
  parseLifeFoodBasketV4Quote as parse,
  quoteLifeFoodBasketV4 as quote,
  lifeFoodFreshOffers as offers,
} from "../packages/core/life-food-basket-v4.ts";

const life = { mode: "life", destination: "china", world: "market" } as const;
const all = [
  { item: "banana", quantity: 1 },
  { item: "tomato", quantity: 2 },
  { item: "rice", quantity: 3 },
  { item: "garlic", quantity: 4 },
  { item: "egg", quantity: 5 },
  { item: "chicken-pack", quantity: 2 },
];
test("sorted six-SKU quote, opaque canonical ID and exact integer units", () => {
  const v4 = quote(life, 5, [...all].reverse());
  assert.ok(v4);
  const old = quoteLifeFoodBasketV3(life, 5, all.slice(0, 4));
  assert.ok(old);
  assert.deepEqual(v4.lines.slice(0, 4), old.lines);
  assert.equal(v4.orderId, "j01-food-v4-r5-b1-t2-g3-a4-e5-c2");
  assert.deepEqual(
    v4.lines
      .slice(4)
      .map(({ item, unit, lineFen, weightGrams }) => [
        item,
        unit,
        lineFen,
        weightGrams,
      ]),
    [
      ["egg", "quả", 500, 275],
      ["chicken-pack", "khay", 2400, 600],
    ],
  );
  assert.equal(v4.totalFen, 4120);
  assert.equal(v4.totalWeightGrams, 1735);
  assert.ok(
    Object.isFrozen(v4) &&
      Object.isFrozen(v4.lines) &&
      v4.lines.every(Object.isFrozen),
  );
  assert.deepEqual(decode(life, v4.orderId), v4);
  assert.deepEqual(parse(life, JSON.parse(JSON.stringify(v4))), v4);
});
test("single fresh product and old basket version boundaries", () => {
  assert.equal(offers.egg.shelf, "market-egg-tray");
  assert.equal(offers["chicken-pack"].shelf, "market-meat-case");
  const e = quote(life, 0, [{ item: "egg", quantity: 1 }]);
  const c = quote(life, 4095, [{ item: "chicken-pack", quantity: 2 }]);
  assert.equal(e?.orderId, "j01-food-v4-r0-e1");
  assert.equal(c?.orderId, "j01-food-v4-r4095-c2");
  assert.equal(c?.lines[0]?.weightGrams, 600);
  const revisions = [
    quoteLifeFoodBasket(life, 0, all.slice(0, 1)),
    quoteLifeFoodBasketV2(life, 0, all.slice(0, 2)),
    quoteLifeFoodBasketV3(life, 0, all.slice(0, 4)),
  ];
  for (const [i, old] of revisions.entries()) {
    assert.equal(old?.version, i + 1);
    assert.equal(decode(life, old!.orderId), undefined);
    assert.equal(parse(life, old), undefined);
  }
  assert.equal(quote(life, 0, all.slice(0, 4)), undefined);
  assert.deepEqual(quote(life, 1, [all[0], all[4]])?.lines[0], {
    item: "banana",
    quantity: 1,
    unit: "quả",
    unitFen: 200,
    lineFen: 200,
    gramsPerUnit: 120,
    weightGrams: 120,
  });
});
test("invalid scope, duplicate packs, non-integers, ads and accessors reject", () => {
  assert.equal(quote({ ...life, mode: "travel" }, 0, all), undefined);
  assert.equal(quote({ ...life, world: "convenience" }, 0, all), undefined);
  assert.equal(quote(life, 4096, all), undefined);
  assert.equal(quote(life, -0, all), undefined);
  assert.equal(quote(life, 0, [all[4], all[4]]), undefined);
  assert.equal(quote(life, 0, Array(1)), undefined);
  assert.equal(
    quote(life, 0, [
      {
        item: "egg",
        get quantity() {
          throw Error("accessor");
        },
      },
    ]),
    undefined,
  );
  assert.equal(
    quote(life, 0, [{ item: "egg", quantity: 1, grams: 55 }]),
    undefined,
  );
  assert.equal(
    quote(life, 0, [{ item: "chicken-pack", quantity: 1, grams: 300 }]),
    undefined,
  );
  for (const quantity of [0, "2", 1.5, Infinity, 1000]) {
    assert.equal(
      quote(life, 0, [{ item: "chicken-pack", quantity }]),
      undefined,
    );
  }
});
test("reversed tokens, leading zeroes and malformed IDs never normalize", () => {
  for (const id of [
    "j01-food-v4-r5-c1-e1",
    "j01-food-v4-r05-e1",
    "j01-food-v4-r5-e01",
    "j01-food-v4-r5-e1\n",
    "j01-food-v4-r5-e0",
    "j01-food-v4-r5-e1-e1",
    "j01-food-v4-r5-b1-t1-g1-a1",
    "j01-food-v4-r5-C1",
  ])
    assert.equal(decode(life, id), undefined, id);
});
test("tampered quote unit, totals, mass, price, line ordering or fake receipt cannot parse", () => {
  const expected = quote(life, 5, all)!;
  assert.equal(
    parse(life, { ...expected, totalFen: expected.totalFen + 1 }),
    undefined,
  );
  assert.equal(
    parse(life, {
      ...expected,
      totalWeightGrams: expected.totalWeightGrams - 1,
    }),
    undefined,
  );
  assert.equal(parse(life, { ...expected, afterFen: 500 }), undefined);
  assert.equal(
    parse(life, { ...expected, merchant: "npc:convenience:qiao" }),
    undefined,
  );
  assert.equal(
    parse(life, { ...expected, lines: [...expected.lines].reverse() }),
    undefined,
  );
  assert.equal(
    parse(life, {
      ...expected,
      lines: expected.lines.map((line) =>
        line.item === "chicken-pack" ? { ...line, gramsPerUnit: 200 } : line,
      ),
    }),
    undefined,
  );
  assert.equal(
    parse(life, {
      ...expected,
      lines: expected.lines.map((line) =>
        line.item === "egg" ? { ...line, unit: "kg" } : line,
      ),
    }),
    undefined,
  );
  assert.equal(
    parse(life, {
      ...expected,
      lines: expected.lines.map((line) =>
        line.item === "egg" ? { ...line, unitFen: 1 } : line,
      ),
    }),
    undefined,
  );
});
