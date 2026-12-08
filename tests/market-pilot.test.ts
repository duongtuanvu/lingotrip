import assert from "node:assert/strict";
import test from "node:test";
import { canStand } from "../packages/core/world.ts";
import { worldById } from "../packages/core/content.ts";
import {
  createMarketPilot,
  marketPilotStorage,
  readMarketStep,
} from "../apps/web/src/market-pilot.ts";

const market = worldById.get("market")!;
const helper = "dyn:market-helper";
const bag = "dyn:market-paper-bag";

test("market interaction removes the bag and moves the helper, then restores and ends once", () => {
  const storage = marketPilotStorage(undefined);
  const event = createMarketPilot(market, storage.load(), storage.save);
  const first = event.registry.get(helper)!;
  assert.equal(event.registry.get(bag), undefined);
  assert.match(
    event.interact(event.registry.interactionTargets()[0])!.message!,
    /tìm chiếc túi giấy/,
  );
  assert.equal(readMarketStep(storage.load()), "search");
  assert.equal(
    canStand(event.registry.collisionSurface(), { x: 6.7, y: 9.9 }),
    false,
  );
  const object = event.registry.interactionTargets().find((e) => e.id === bag)!;
  assert.match(event.interact(object)!.message!, /mang chiếc túi/);
  assert.equal(event.registry.get(bag), undefined);
  assert.equal(
    canStand(event.registry.collisionSurface(), { x: 6.7, y: 9.9 }),
    true,
  );
  assert.notDeepEqual(event.registry.get(helper), first);
  assert.equal(event.interact(object), undefined);
  const reopened = createMarketPilot(market, storage.load(), storage.save);
  assert.equal(reopened.registry.get(bag), undefined);
  assert.equal(reopened.registry.get(helper)?.emotion, "happy");
  const host = reopened.registry
    .interactionTargets()
    .find((e) => e.id === helper)!;
  assert.match(reopened.interact(host)!.message!, /Cảm ơn/);
  assert.deepEqual(reopened.registry.interactionTargets(), []);
  assert.equal(reopened.interact(host), undefined);
  assert.deepEqual(
    createMarketPilot(market, storage.load(), storage.save).registry.visible(),
    [],
  );
});

test("pilot save ignores a corrupt or incorrectly scoped state", () => {
  assert.equal(
    readMarketStep({
      version: 1,
      world: "market",
      experience: "london",
      step: "done",
    }),
    "idle",
  );
  assert.equal(
    readMarketStep({
      version: 2,
      world: "market",
      experience: "beijing",
      step: "done",
    }),
    "idle",
  );
  assert.equal(readMarketStep(null), "idle");
  const memory = marketPilotStorage({
    getItem: () => "{corrupt",
    setItem: () => {
      throw new Error("storage disabled");
    },
  });
  assert.equal(readMarketStep(memory.load()), "idle");
  memory.save("return");
  assert.equal(readMarketStep(memory.load()), "return");
});

test("an old save may stand on the new spot without being trapped", () => {
  const at = { x: 6.7, y: 9.9 };
  const pilot = createMarketPilot(
    market,
    { version: 1, world: "market", experience: "beijing", step: "search" },
    () => {},
    at,
  );
  assert.equal(pilot.registry.get(bag)?.solid, false);
  assert.ok(canStand(pilot.registry.collisionSurface(), at));
});
