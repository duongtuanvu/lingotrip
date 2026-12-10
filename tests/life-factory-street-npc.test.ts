import assert from "node:assert/strict";
import test from "node:test";
import { dongchengStreet } from "../apps/web/src/dongcheng-street.ts";
import {
  factoryStreetArrivalPoint as arrival,
  factoryStreetRestPoint as rest,
  factoryStreetRestApproach as approach,
  positionFactoryStreetSupervisor as position,
} from "../apps/web/src/life-factory-street-npc.ts";
import { worldById } from "../packages/core/content.ts";
import {
  lifeFactory,
  lifeFactoryWorld,
} from "../packages/core/life-factory-world.ts";
import { planNpcPath, pulseNpcPath } from "../packages/core/npc-path.ts";
import { canStand, distance, type Point } from "../packages/core/world.ts";

const raw = worldById.get(lifeFactory.street)!;
const street = dongchengStreet(raw, true);
const door = lifeFactory.doorstep;
const lin = lifeFactory.supervisor;

test("placement derives one authored identity from the factory and does not mutate Dongcheng or its portal", () => {
  const authored = lifeFactoryWorld.entities.find(({ id }) => id === lin)!;
  const actualDoor = street.entities.find(({ id }) => id === lifeFactory.door)!;
  const snapshot = JSON.stringify(street);
  const resting = position(street, rest);
  const actors = resting.entities.filter(({ id }) => id === lin);
  assert.deepEqual(actors, [{ ...authored, ...rest }]);
  assert.equal(
    resting.entities.find(({ id }) => id === lifeFactory.door),
    actualDoor,
  );
  assert.deepEqual(resting.navigation?.approaches[lifeFactory.door], door);
  assert.deepEqual(resting.navigation?.approaches[lin], approach);
  assert(!canStand(resting, rest));
  assert(canStand(resting, door));
  assert(canStand(resting, approach));
  assert.deepEqual(position(resting), street);
  assert.equal(JSON.stringify(street), snapshot);
});

test("side arrival and rest are both off the reserved player approach and linked by a real path", () => {
  for (const point of [arrival, rest]) {
    assert(distance(door, point) < 1.5);
    assert(canStand(position(street, point), door));
  }
  function travel(from: Point, to: Point) {
    const positioned = position(street, from);
    const route = planNpcPath(positioned, lin, from, to, 2)!;
    assert(route);
    let elapsed = 0;
    for (let i = 0; i < 50; i++) {
      const view = pulseNpcPath(route, positioned, elapsed, 100)!;
      assert.notEqual(view.state, "blocked");
      elapsed = view.elapsedMs;
      if (view.state === "arrived") {
        assert.deepEqual(view.at, to);
        return;
      }
    }
    assert.fail("Did not reach the actual position");
  }
  travel(arrival, rest);
  travel(rest, door);
});

test("repeated position updates never duplicate Lâm, invalid poses are ignored, and Travel stays unchanged", () => {
  const outside = position(street, arrival);
  const restful = position(outside, rest);
  assert.equal(restful.entities.filter(({ id }) => id === lin).length, 1);
  assert.equal(outside.navigation?.approaches[lin], undefined);
  assert.equal(position(restful, { x: NaN, y: -1 }), restful);
  assert.equal(position(restful, { x: 1, y: 11.9 }), restful);
  const travel = dongchengStreet(raw);
  assert.equal(position(travel, rest), travel);
  assert.equal(position(lifeFactoryWorld, rest), lifeFactoryWorld);
});
