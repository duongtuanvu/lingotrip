import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  decodeLifeFoodBasketOrderId,
  lifeFoodCatalog,
  parseLifeFoodBasketQuote,
  quoteLifeFoodBasket,
} from "../packages/core/life-food-basket.ts";

const context = { mode: "life", destination: "china", world: "market" };
const banana = (quantity: unknown) => ({ item: "banana", quantity });
const firstOrder = () => quoteLifeFoodBasket(context, 0, [banana(2)])!;

test("the frozen banana catalog binds an existing seller and physical shelf", () => {
  const { banana: offer } = lifeFoodCatalog;
  assert.ok(Object.isFrozen(lifeFoodCatalog) && Object.isFrozen(offer));
  const world = JSON.parse(
    readFileSync(
      new URL("../content/worlds/beijing/market.json", import.meta.url),
      "utf8",
    ),
  ) as {
    layers: { objects?: { name: string; type: string; visible: boolean }[] }[];
  };
  const entities = world.layers.flatMap(({ objects = [] }) => objects);
  assert.ok(
    entities.some(
      (e) => e.name === offer.seller && e.type === "npc" && e.visible,
    ),
  );
  assert.ok(
    entities.some(
      (e) => e.name === offer.shelf && e.type === "object" && e.visible,
    ),
  );
  const vocab = JSON.parse(
    readFileSync(
      new URL("../content/learning/dining-phrases.json", import.meta.url),
      "utf8",
    ),
  ) as { point: string; id: string; zh: string }[];
  assert.ok(
    vocab.some(
      (entry) =>
        entry.point === `market/${offer.shelf}` &&
        entry.id === offer.vocabulary &&
        entry.zh === "香蕉",
    ),
  );
  assert.equal(offer.merchant, "npc:market:sun");
});

test("two bananas cost 400 integer fen; quotes are immutable and do not spend", () => {
  const selections = [banana(2)];
  const quote = firstOrder();
  assert.deepEqual(quoteLifeFoodBasket(context, 0, selections), quote);
  assert.deepEqual(quote, {
    version: 1,
    orderId: "j01-food-v1-r0-b2",
    expectedRevision: 0,
    merchant: "npc:market:sun",
    lines: [
      {
        item: "banana",
        quantity: 2,
        unit: "quả",
        unitFen: 200,
        lineFen: 400,
      },
    ],
    totalFen: 400,
  });
  assert.ok(Object.isFrozen(quote));
  assert.ok(Object.isFrozen(quote.lines));
  assert.ok(Object.isFrozen(quote.lines[0]));
  assert.deepEqual(selections, [banana(2)]);
  assert.deepEqual(
    parseLifeFoodBasketQuote(context, JSON.parse(JSON.stringify(quote))),
    quote,
  );
  assert.deepEqual(decodeLifeFoodBasketOrderId(context, quote.orderId), quote);
});

test("basket validation rejects invalid scope, revisions, quantities and catalog items", () => {
  for (const bad of [
    {},
    { ...context, mode: "travel" },
    { ...context, destination: "uk" },
    { ...context, world: "convenience" },
    Object.create(context),
  ])
    assert.equal(quoteLifeFoodBasket(bad, 0, [banana(1)]), undefined);
  for (const revision of [-1, -0, "0", 1.1, NaN, Infinity, 4096])
    assert.equal(
      quoteLifeFoodBasket(context, revision, [banana(1)]),
      undefined,
    );
  for (const quantity of [0, -1, "2", 1.1, NaN, Infinity, 1000])
    assert.equal(
      quoteLifeFoodBasket(context, 0, [banana(quantity)]),
      undefined,
    );
  for (const lines of [
    [],
    Array(1),
    [banana(1), banana(2)],
    [{ item: "water", quantity: 1 }],
    [{ item: "umbrella", quantity: 1 }],
    [{ ...banana(1), unitFen: 1 }],
    Object.assign([banana(1)], { note: "extra" }),
  ])
    assert.equal(quoteLifeFoodBasket(context, 0, lines), undefined);
});

test("malformed and noncanonical IDs cannot represent a purchase", () => {
  for (const id of [
    "life-expense-water-qiao-r0",
    "j01-food-v1-r00-b2",
    "j01-food-v1-r0-b02",
    "j01-food-v1-r0-b0",
    "j01-food-v1-r4096-b2",
    "j01-food-v2-r0-b2",
    "j01-food-v1-r0-b2\n",
    "j01-food-v1-r0-b2-",
    "j01-food-v1-r0-b1000",
    "x".repeat(65),
  ])
    assert.equal(decodeLifeFoodBasketOrderId(context, id), undefined);
  const largest = quoteLifeFoodBasket(context, 4095, [banana(999)])!;
  assert.equal(largest.totalFen, 199_800);
  assert.match(largest.orderId, /^[a-z0-9][a-z0-9-]{0,63}$/);
  assert.deepEqual(
    decodeLifeFoodBasketOrderId(context, largest.orderId),
    largest,
  );
  assert.notEqual(largest.orderId, firstOrder().orderId);
});

test("quote validation rejects forged fields, IDs, quantities, prices and hidden overrides", () => {
  const quote = firstOrder();
  const [line] = quote.lines;
  for (const input of [
    { ...quote, version: 2 },
    { ...quote, orderId: "j01-food-v1-r0-b3" },
    { ...quote, expectedRevision: 1 },
    { ...quote, expectedRevision: -0 },
    { ...quote, merchant: "npc:convenience:qiao" },
    { ...quote, totalFen: 0 },
    { ...quote, totalFen: "400" },
    { ...quote, totalFen: Number.MAX_SAFE_INTEGER },
    { ...quote, lines: [] },
    { ...quote, lines: [line, line] },
    { ...quote, lines: [{ ...line, item: "water" }] },
    { ...quote, lines: [{ ...line, quantity: 1 }] },
    { ...quote, lines: [{ ...line, unit: "gam" }] },
    { ...quote, lines: [{ ...line, unitFen: 100 }], totalFen: 200 },
    { ...quote, lines: [{ ...line, lineFen: 399 }] },
    { ...quote, paid: true },
    { ...quote, [Symbol("paid")]: true },
    {
      ...quote,
      get totalFen() {
        throw new Error("must not invoke getter");
      },
    },
    Object.create(quote),
    null,
  ])
    assert.equal(parseLifeFoodBasketQuote(context, input), undefined);
});
