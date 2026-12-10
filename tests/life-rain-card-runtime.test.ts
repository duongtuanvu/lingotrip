import assert from "node:assert/strict";
import test from "node:test";
import { dongchengStreet } from "../apps/web/src/dongcheng-street.ts";
import {
  positionStreetRainActor,
  streetRainActor,
} from "../apps/web/src/life-street-rain-actor.ts";
import { createLifeRainCardRuntime } from "../apps/web/src/life-rain-card-runtime.ts";
import { worldById } from "../packages/core/content.ts";
import { lifeRainCard } from "../packages/core/life-rain-route-card.ts";
import { canStand } from "../packages/core/world.ts";

test("one non-solid card is registered on actual rain-actor geometry and cleans up idempotently", () => {
  const street = dongchengStreet(worldById.get("dongcheng")!, true);
  const world = positionStreetRainActor(street, streetRainActor.waitingPoint)!;
  const before = JSON.stringify(world);
  const runtime = createLifeRainCardRuntime(world)!;
  assert.equal(runtime.show(), true);
  const first = runtime.item();
  assert.equal(runtime.show(), true);
  assert.deepEqual(runtime.item(), first);
  assert.equal(runtime.item()?.solid, false);
  assert.equal(runtime.target()?.id, lifeRainCard.objectId);
  assert.ok(canStand(world, lifeRainCard.card));
  assert.equal(runtime.hide(), true);
  assert.equal(runtime.hide(), true);
  assert.equal(runtime.target(), undefined);
  assert.equal(JSON.stringify(world), before);
  assert.equal(createLifeRainCardRuntime(worldById.get("market")!), undefined);
});
