import test from "node:test";
import assert from "node:assert/strict";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, route } from "../packages/core/world.ts";
import { browserSavePosition } from "../apps/web/src/save.ts";
import {
  tutorialStation,
  usesLayeredTutorialStation,
  tutorialStationArrival,
} from "../apps/web/src/tutorial-station.ts";

test("tutorial station keeps every original entity and connects the whole concourse", () => {
  const base = worldById.get("station")!;
  const before = JSON.stringify(base);
  const world = tutorialStation(base);
  assert.equal(JSON.stringify(base), before);
  assert.ok(canStand(world, world.spawn));
  for (const original of base.entities) {
    const item = world.entities.find((e) => e.id === original.id);
    assert.ok(item, original.id);
    assert.equal(item.label, original.label);
    assert.equal(item.target, original.target);
    if (!item.label) continue;
    const goal = world.navigation?.approaches[item.id];
    assert.ok(goal, item.id);
    const result = route(world, world.spawn, goal, 0.11);
    assert.ok(distance(result.at(-1) ?? world.spawn, goal) < 0.12, item.id);
  }
  for (const id of [
    "rail-ticket-window",
    "station-seating-a",
    "station-seating-b",
  ]) {
    assert.equal(
      canStand(world, world.entities.find((e) => e.id === id)!),
      false,
      id,
    );
  }
});
test("tutorial station is the default and old saved coordinates remain compatible", () => {
  const base = worldById.get("station")!;
  const query = "?tutorialStation=layered";
  assert.ok(usesLayeredTutorialStation("station", query));
  assert.equal(usesLayeredTutorialStation("dongzhimen", query), false);
  assert.ok(usesLayeredTutorialStation("station", ""));
  assert.equal(
    usesLayeredTutorialStation("station", "?tutorialStation=legacy"),
    false,
  );
  assert.deepEqual(
    tutorialStationArrival("courtyard", "station-door", "station", query),
    tutorialStation(base).spawn,
  );
  assert.deepEqual(
    tutorialStationArrival("courtyard", "station-door", "station", ""),
    tutorialStation(base).spawn,
  );
  assert.equal(
    tutorialStationArrival(
      "courtyard",
      "station-door",
      "station",
      "?tutorialStation=legacy",
    ),
    undefined,
  );
  const onlyLayered = { x: 5.5, y: 5 };
  assert.ok(!canStand(base, onlyLayered));
  assert.ok(canStand(tutorialStation(base), onlyLayered));
  assert.deepEqual(browserSavePosition(base, onlyLayered, ""), onlyLayered);
  assert.deepEqual(
    browserSavePosition(base, onlyLayered, "?tutorialStation=legacy"),
    base.spawn,
  );
  assert.deepEqual(browserSavePosition(base, base.spawn, ""), base.spawn);
  assert.equal(browserSavePosition(base, { x: -1, y: 4 }, query), null);
  const blocked = { x: 2.65, y: 2.22 };
  const recovered = browserSavePosition(base, blocked, query);
  assert.ok(recovered);
  assert.notDeepEqual(recovered, blocked);
  assert.ok(canStand(tutorialStation(base), recovered));
});
