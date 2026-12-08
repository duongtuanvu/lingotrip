import assert from "node:assert/strict";
import test from "node:test";
import { fresh } from "../packages/core/profile.ts";
import {
  inspectInventory,
  type InventoryState,
} from "../packages/core/inventory.ts";
import { marketHelperOwner } from "../packages/core/inventory-owners.ts";
import {
  openAdventureInventory,
  readAdventureInventory,
} from "../apps/web/src/experience-inventory.ts";

const legacyKey = "lingotrip:rpg:market:beijing:v1";
const beijingKey = "lingotrip:rpg:inventory:beijing:v1";
const londonKey = "lingotrip:rpg:inventory:london:v1";
function storage() {
  const m = new Map<string, string>();
  return {
    getItem: (key: string) => m.get(key) ?? null,
    setItem: (key: string, value: string) => m.set(key, value),
  };
}
function open(
  s: ReturnType<typeof storage>,
  journey: "beijing" | "london" = "beijing",
) {
  let stock: InventoryState;
  let available: boolean;
  const game = openAdventureInventory(
    fresh(journey === "beijing" ? "market" : "london-cafe"),
    journey,
    s,
    (current, ok) => {
      stock = current;
      available = ok;
    },
  )!;
  return { ...game, stock: () => stock, durable: () => available };
}
const bags = (g: ReturnType<typeof open>) =>
  inspectInventory(g.stock()).filter(({ line }) => line.item === "paperBag");

test("pickup and handoff are reconciled with in-world stage and persisted together", () => {
  const s = storage();
  let game = open(s);
  assert.equal(game.advanceMarket("return"), false);
  assert.ok(game.advanceMarket("search"));
  assert.equal(bags(game).length, 0);
  assert.ok(game.advanceMarket("return"));
  assert.equal(game.advanceMarket("return"), false);
  assert.equal(bags(game).length, 1);
  game = open(s);
  assert.equal(game.loadMarket().step, "return");
  assert.equal(bags(game).length, 1);
  assert.ok(game.advanceMarket("done"));
  assert.equal(game.advanceMarket("done"), false);
  assert.equal(bags(game).length, 0);
  assert.equal(inspectInventory(game.stock(), marketHelperOwner).length, 1);
  assert.equal(open(s).loadMarket().step, "done");
});

test("legacy pilot and balance migrate without changing old keys; London stays isolated", () => {
  for (const step of ["search", "return", "done"]) {
    const s = storage();
    const legacy = JSON.stringify({
      version: 1,
      world: "market",
      experience: "beijing",
      step,
    });
    s.setItem(legacyKey, legacy);
    const game = open(s);
    assert.equal(game.loadMarket().step, step);
    assert.equal(bags(game).length, step === "return" ? 1 : 0);
    const london = open(s, "london");
    assert.equal(london.loadMarket().step, "idle");
    assert.equal(london.stock().fen, 0);
    assert.equal(london.advanceMarket("search"), false);
    assert.equal(game.stock().fen, 30000);
    assert.equal(s.getItem(legacyKey), legacy);
    assert.equal(
      readAdventureInventory(JSON.parse(s.getItem(londonKey)!), "beijing"),
      undefined,
    );
  }
});

test("a corrupt save is preserved, and a stale tab does not overwrite a newer disk state", () => {
  const s = storage();
  s.setItem(beijingKey, "{broken");
  const corrupt = open(s);
  assert.ok(corrupt.advanceMarket("search"));
  assert.equal(corrupt.durable(), false);
  assert.equal(s.getItem(beijingKey), "{broken");

  const other = storage();
  const stale = open(other);
  const freshTab = open(other);
  assert.ok(freshTab.advanceMarket("search"));
  assert.ok(freshTab.advanceMarket("return"));
  assert.ok(stale.advanceMarket("search"));
  assert.equal(stale.durable(), false);
  assert.equal(open(other).loadMarket().step, "return");
});
