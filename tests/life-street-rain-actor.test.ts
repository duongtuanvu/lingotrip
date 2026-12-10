import assert from "node:assert/strict";
import test from "node:test";
import { dongchengStreet } from "../apps/web/src/dongcheng-street.ts";
import {
  factoryStreetRestPoint,
  positionFactoryStreetSupervisor,
} from "../apps/web/src/life-factory-street-npc.ts";
import {
  moveStreetRainActor,
  positionStreetRainActor,
  streetRainActor,
} from "../apps/web/src/life-street-rain-actor.ts";
import { worldById } from "../packages/core/content.ts";
import { lifeFactory } from "../packages/core/life-factory-world.ts";
import { canStand, distance, type Point } from "../packages/core/world.ts";
import type { LifeWeather } from "../packages/core/life-weather.ts";

const original = dongchengStreet(worldById.get("dongcheng")!, true);
const base = positionFactoryStreetSupervisor(original, factoryStreetRestPoint);
const home = base.entities.find(({ id }) => id === streetRainActor.id)!;
const shelter = streetRainActor.waitingPoint;
const witness = { x: 2, y: 5.1 };
const wet: LifeWeather = {
  condition: "rain",
  episode: "wet",
  season: "spring",
};
const dry: LifeWeather = {
  condition: "cloudy",
  episode: "dry",
  season: "spring",
};

test("Lý Văn and Lâm remain unique and can be composed without changing either original or player approaches", () => {
  const snapshot = JSON.stringify(original);
  const liFirst = positionFactoryStreetSupervisor(
    positionStreetRainActor(original, shelter)!,
    factoryStreetRestPoint,
  );
  const lamFirst = positionStreetRainActor(base, shelter)!;
  assert.deepEqual(liFirst, lamFirst);
  assert.equal(JSON.stringify(original), snapshot);
  assert.equal(lamFirst.entities.filter(({ id }) => id === "li").length, 1);
  assert.equal(
    lamFirst.entities.filter(({ id }) => id === lifeFactory.supervisor).length,
    1,
  );
  assert.deepEqual(
    lamFirst.navigation?.approaches.li,
    streetRainActor.nearbyPlayer,
  );
  assert.ok(distance(lamFirst.navigation!.approaches.li, shelter) < 1.1);
  const closeToHome = positionStreetRainActor(lamFirst, home)!;
  assert.deepEqual(
    closeToHome.navigation?.approaches.li,
    base.navigation?.approaches.li,
  );
  const withoutLam = positionFactoryStreetSupervisor(lamFirst);
  assert.ok(
    distance(withoutLam.entities.find(({ id }) => id === "li")!, shelter) <
      1e-6,
  );
  for (const target of [
    streetRainActor.shelter,
    lifeFactory.door,
    "life-office-door",
    "to-hotel",
  ]) {
    const at = lamFirst.navigation?.approaches[target];
    if (at) assert.ok(canStand(lamFirst, at), target);
  }
});

test("same actor leaves, yields, reaches the shelter and returns when rain stops", () => {
  let world = base;
  let motion: Parameters<typeof moveStreetRainActor>[4] = {
    point: home,
    elapsed: 0,
  };
  function pulse(
    phase: LifeWeather,
    player: Point,
    frames: number,
    paused = false,
  ) {
    const trace: Point[] = [];
    for (let i = 0; i < frames; i++) {
      const next = moveStreetRainActor(
        world,
        home,
        phase,
        player,
        motion,
        50,
        paused,
      );
      if (next.world) assert.ok(canStand(next.world, player));
      world = next.world ?? world;
      motion = next.motion;
      trace.push(motion.point);
    }
    return trace;
  }
  pulse(wet, witness, 30, true);
  assert.equal(distance(motion.point, home), 0);
  // The authored office approach lies close enough to interrupt his path.
  pulse(wet, { x: 8.24, y: 4.7 }, 150);
  assert.ok(
    distance(motion.point, home) > 0.3 && distance(motion.point, shelter) > 0.3,
  );
  assert.ok(
    new Set(pulse(wet, witness, 200).map((p) => JSON.stringify(p))).size > 10,
  );
  assert.ok(distance(motion.point, shelter) < 1e-6);
  const resting = world.entities.find(
    ({ id }) => id === lifeFactory.supervisor,
  );
  pulse(dry, witness, 200);
  assert.ok(distance(motion.point, home) < 1e-6);
  assert.deepEqual(
    world.entities.find(({ id }) => id === lifeFactory.supervisor),
    resting,
  );
});
