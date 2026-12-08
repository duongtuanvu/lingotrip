import assert from "node:assert/strict";
import test from "node:test";
import { fresh } from "../packages/core/profile.ts";
import { worldById } from "../packages/core/content.ts";
import {
  inventoryFromProfile,
  inspectInventory,
  inventoryGround,
  readInventory,
  transactInventory,
  type InventoryAction,
  type InventoryState,
} from "../packages/core/inventory.ts";

const merchant = "npc:market:sun" as const;
const paper = { kind: "instance", instanceId: "market-paper-bag" } as const;
const apples = (count: number) => ({
  kind: "stack" as const,
  item: "apple" as const,
  count,
});
const initial = (wallet = 300) => {
  const old = fresh("market");
  old.journey!.wallet = wallet;
  return inventoryFromProfile(old, "beijing")!;
};
function apply(state: InventoryState, action: InventoryAction) {
  const result = transactInventory(state, action);
  assert.ok(result.ok, JSON.stringify(result));
  return result.state;
}

test("the migration carries the old balance and starter items without mutating the profile", () => {
  const old = fresh("market");
  old.journey!.wallet = 181;
  old.name = "Du khách thử";
  old.settings.largeText = true;
  old.interactions.push("market-sun");
  const copy = structuredClone(old);
  const stock = inventoryFromProfile(old, "beijing")!;
  assert.equal(stock.fen, 18100);
  assert.equal(stock.openingFen, 18100);
  assert.deepEqual(stock.wallet, []);
  assert.deepEqual(
    inspectInventory(stock).map(({ line }) => line.item),
    ["passport", "travelBag"],
  );
  assert.deepEqual(old, copy);
  assert.equal(inventoryFromProfile(old, "london"), undefined);
  assert.equal(
    inventoryFromProfile(
      { ...old, journey: { ...old.journey, wallet: -1 } },
      "beijing",
    ),
    undefined,
  );
  assert.equal(inventoryFromProfile(fresh("london-cafe"), "london")?.fen, 0);
});

test("pick up, drop, give and receive keep one instance with stable ownership", () => {
  const world = worldById.get("market")!;
  const slot = inventoryGround("beijing", world.id, "lane-slot", {
    x: 6.7,
    y: 9.9,
  })!;
  assert.equal(slot, "ground:market:lane-slot");
  assert.equal(
    inventoryGround("beijing", world.id, "on-npc", { x: 6.5, y: 5.8 }),
    undefined,
  );
  let stock = apply(initial(), {
    id: "reveal-bag",
    type: "grant",
    line: { ...paper, item: "paperBag", owner: slot },
  });
  for (const [id, from, to] of [
    ["pickup-bag", slot, "player"],
    ["drop-bag", "player", slot],
    ["repick-bag", slot, "player"],
    ["give-bag", "player", merchant],
    ["receive-bag", merchant, "player"],
  ] as const) {
    const snapshot = structuredClone(stock);
    stock = apply(stock, { id, type: "move", from, to, item: paper });
    assert.equal(
      inspectInventory(stock, to).filter(
        (entry) => entry.line.item === "paperBag",
      ).length,
      1,
    );
    assert.equal(
      inspectInventory(stock, from).filter(
        (entry) => entry.line.item === "paperBag",
      ).length,
      0,
    );
    assert.notDeepEqual(stock, snapshot);
  }
  assert.deepEqual(
    readInventory(JSON.parse(JSON.stringify(stock)), "beijing"),
    stock,
  );
  assert.deepEqual(
    transactInventory(stock, {
      id: "give-bag",
      type: "move",
      from: "player",
      to: merchant,
      item: paper,
    }),
    { ok: false, reason: "duplicate" },
  );
  assert.deepEqual(
    transactInventory(stock, {
      id: "wrong-owner",
      type: "move",
      from: merchant,
      to: "player",
      item: paper,
    }),
    { ok: false, reason: "not-owned" },
  );
});

test("buy and sell adjust the stack and fen atomically, while use consumes only owned usable stock", () => {
  const seed = initial(10);
  const stock = apply(seed, {
    id: "stock-apples",
    type: "grant",
    line: { ...apples(5), owner: merchant },
  });
  const bought = apply(stock, {
    id: "buy-two",
    type: "buy",
    merchant,
    item: apples(2),
    priceFen: 375,
  });
  assert.equal(bought.fen, 625);
  assert.equal(inspectInventory(bought, merchant)[0].line.kind, "stack");
  const sold = apply(bought, {
    id: "sell-one",
    type: "sell",
    merchant,
    item: apples(1),
    priceFen: 125,
  });
  const used = apply(sold, { id: "eat-one", type: "use", item: apples(1) });
  assert.equal(used.fen, 750);
  assert.deepEqual(used.wallet, [
    { id: "buy-two", deltaFen: -375, afterFen: 625 },
    { id: "sell-one", deltaFen: 125, afterFen: 750 },
  ]);
  assert.equal(inspectInventory(used).length, 2);
  assert.equal(
    inspectInventory(used, merchant)[0].line.kind === "stack" &&
      inspectInventory(used, merchant)[0].line.item,
    "apple",
  );
  const old = structuredClone(used);
  assert.deepEqual(
    transactInventory(used, {
      id: "too-expensive",
      type: "buy",
      merchant,
      item: apples(1),
      priceFen: 751,
    }),
    { ok: false, reason: "balance" },
  );
  assert.deepEqual(
    transactInventory(used, {
      id: "negative",
      type: "buy",
      merchant,
      item: apples(1),
      priceFen: -1,
    }),
    { ok: false, reason: "invalid" },
  );
  assert.deepEqual(
    transactInventory(used, {
      id: "fraction",
      type: "buy",
      merchant,
      item: apples(1.5),
      priceFen: 2,
    }),
    { ok: false, reason: "invalid" },
  );
  assert.deepEqual(used, old);
});

test("cap, purchase restrictions, and duplicate rewards are fail-closed", () => {
  let stock = apply(initial(), { id: "funded", type: "credit", fen: 50 });
  assert.deepEqual(
    transactInventory(stock, { id: "funded", type: "credit", fen: 50 }),
    { ok: false, reason: "duplicate" },
  );
  assert.deepEqual(
    transactInventory(stock, {
      id: "overflow",
      type: "credit",
      fen: 10_000_000,
    }),
    { ok: false, reason: "balance" },
  );
  stock = apply(stock, {
    id: "grant-paper",
    type: "grant",
    line: { ...paper, item: "paperBag", owner: "player" },
  });
  assert.deepEqual(
    transactInventory(stock, {
      id: "sell-paper",
      type: "sell",
      merchant,
      priceFen: 10,
      item: paper,
    }),
    { ok: false, reason: "not-tradable" },
  );
  assert.deepEqual(
    transactInventory(stock, { id: "eat-paper", type: "use", item: paper }),
    { ok: false, reason: "not-usable" },
  );
  stock = apply(stock, {
    id: "full-stack",
    type: "grant",
    line: { ...apples(999), owner: "player" },
  });
  stock = apply(stock, {
    id: "merchant-apples",
    type: "grant",
    line: { ...apples(1), owner: merchant },
  });
  const old = structuredClone(stock);
  assert.deepEqual(
    transactInventory(stock, {
      id: "too-many",
      type: "buy",
      merchant,
      priceFen: 1,
      item: apples(1),
    }),
    { ok: false, reason: "capacity" },
  );
  assert.deepEqual(old, stock);
});

test("corrupt saves, wrong-world ownership and forged balance logs are rejected", () => {
  const base = initial();
  assert.equal(readInventory({ ...base, version: 2 }, "beijing"), undefined);
  assert.equal(readInventory(base, "london"), undefined);
  assert.equal(
    readInventory(
      { ...base, lines: [...base.lines, base.lines[0]] },
      "beijing",
    ),
    undefined,
  );
  assert.equal(
    readInventory({ ...base, fen: base.fen + 1 }, "beijing"),
    undefined,
  );
  assert.equal(
    readInventory(
      {
        ...base,
        wallet: [{ id: "not-applied", deltaFen: 1, afterFen: base.fen + 1 }],
      },
      "beijing",
    ),
    undefined,
  );
  const wrongWorld = transactInventory(base, {
    id: "outside",
    type: "grant",
    line: { ...apples(2), owner: "npc:london-cafe:sam" },
  });
  assert.deepEqual(wrongWorld, { ok: false, reason: "invalid" });
});

test("seeded buy/sell traces conserve stock and preserve wallet arithmetic", () => {
  for (let seed = 1; seed <= 24; seed++) {
    let random = seed;
    const draw = () =>
      (random = (Math.imul(random, 1664525) + 1013904223) >>> 0) >>> 16;
    let stock = apply(initial(100), {
      id: "stock",
      type: "grant",
      line: { ...apples(25), owner: merchant },
    });
    let expectedFen = 10000;
    for (let i = 0; i < 35; i++) {
      const buy = draw() % 2 === 0;
      const count = (draw() % 5) + 1;
      const action = {
        id: "trade-" + i,
        type: buy ? ("buy" as const) : ("sell" as const),
        merchant,
        item: apples(count),
        priceFen: count * 150,
      };
      const result = transactInventory(stock, action);
      if (!result.ok) {
        assert.equal(result.reason, "not-owned");
        continue;
      }
      stock = result.state;
      expectedFen += (buy ? -1 : 1) * action.priceFen;
      assert.equal(stock.fen, expectedFen);
      assert.equal(
        stock.lines.reduce(
          (sum, line) => sum + (line.kind === "stack" ? line.count : 0),
          0,
        ),
        25,
      );
      assert.deepEqual(readInventory(stock, "beijing"), stock);
    }
  }
});
