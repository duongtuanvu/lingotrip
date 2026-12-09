import assert from "node:assert/strict";
import { test } from "node:test";
import { designMarketFloor } from "../apps/web/src/market-floor-plan.ts";
import { marketFloorPosition } from "../apps/web/src/market-floor-position.ts";
import { worldById } from "../packages/core/content.ts";
import { fresh, readProfile } from "../packages/core/profile.ts";
import { canStand, distance, route } from "../packages/core/world.ts";

const base = worldById.get("market")!;
const plan = designMarketFloor(base);
const legacyKey = "lingotrip:profile:v1";

function local() {
  const records = new Map<string, string>();
  return {
    records,
    getItem: (key: string) => records.get(key) ?? null,
    setItem: (key: string, value: string) => {
      records.set(key, value);
    },
  };
}

test("preview stores and restores beyond the legacy map without altering profile or progress", () => {
  const storage = local();
  const profile = fresh("market");
  profile.name = "Hoàng";
  profile.interactions.push("market-fruit-crate");
  profile.journey!.wallet = 241;
  const original = JSON.stringify(profile);
  storage.setItem(legacyKey, original);
  const preview = marketFloorPosition(plan, storage);
  assert.deepEqual(preview.load(), plan.spawn);
  const outsideLegacy = { x: 18.75, y: 9.75 };
  assert.equal(readProfile({ ...profile, position: outsideLegacy }), null);
  assert.equal(preview.move(outsideLegacy), true);
  assert.deepEqual(marketFloorPosition(plan, storage).load(), outsideLegacy);
  assert.equal(storage.getItem(legacyKey), original);
  assert.deepEqual(readProfile(JSON.parse(original)), profile);
  assert.throws(
    () => marketFloorPosition(base, storage),
    /versioned market floor/,
  );
});

test("corrupt, stale, blocked and out-of-bounds layout records cannot invalidate the original save", () => {
  const storage = local();
  marketFloorPosition(plan, storage).move({ x: 18.75, y: 9.75 });
  const [layoutKey] = storage.records.keys();
  for (const invalid of [
    "{",
    JSON.stringify({ version: 2, position: { x: 12, y: 10 } }),
    JSON.stringify({ version: 1, position: { x: 999, y: 9.75 } }),
    JSON.stringify({ version: 1, position: { x: "12", y: 10 } }),
  ]) {
    storage.setItem(layoutKey, invalid);
    assert.deepEqual(marketFloorPosition(plan, storage).load(), plan.spawn);
  }
  const blocked = { x: 6.75, y: 7.25 };
  storage.setItem(layoutKey, JSON.stringify({ version: 1, position: blocked }));
  const recovered = marketFloorPosition(plan, storage).load();
  assert.notDeepEqual(recovered, blocked);
  assert.ok(canStand(plan, recovered));
  assert.ok(
    distance(
      route(plan, plan.spawn, recovered, 0.11).at(-1) ?? plan.spawn,
      recovered,
    ) <= 0.11,
  );
});

test("storage failures and denied movement leave in-memory preview usable", () => {
  const deny = () => {
    throw Error("storage unavailable");
  };
  const preview = marketFloorPosition(plan, { getItem: deny, setItem: deny });
  const point = { x: 18.75, y: 9.75 };
  assert.equal(preview.move(point), true);
  point.x = 100;
  const returned = preview.load();
  returned.x = 100;
  assert.equal(preview.move({ x: 6.75, y: 7.25 }), false);
  assert.deepEqual(preview.load(), { x: 18.75, y: 9.75 });
});
