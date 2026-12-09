import { test } from "node:test";
import assert from "node:assert/strict";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, route } from "../packages/core/world.ts";
import { browserSavePosition } from "../apps/web/src/save.ts";
import {
  stationFurniture,
  stationPlatform,
  usesLayeredStation,
} from "../apps/web/src/station-platform.ts";

test("Dongzhimen preview keeps both portals, learning targets and a protected rail strip", () => {
  const base = worldById.get("dongzhimen")!,
    station = stationPlatform(base),
    flag = "?station=layered";
  assert.equal(usesLayeredStation(base.id, flag), true);
  assert.equal(usesLayeredStation(base.id, ""), true);
  assert.equal(usesLayeredStation(base.id, "?station=legacy"), false);
  assert.equal(usesLayeredStation("london-tube", flag), false);
  assert.deepEqual(
    station.entities
      .slice(0, base.entities.length)
      .map(({ id, target }) => [id, target]),
    base.entities.map(({ id, target }) => [id, target]),
  );
  for (const id of [
    "ticket-machine",
    "card-gate",
    "priority-seats",
    "back-airport",
    "east-street",
  ])
    assert.ok(stationFurniture.size(id), id);
  for (const e of station.entities.filter((e) => e.label)) {
    const stop = station.navigation!.approaches[e.id];
    assert.ok(stop, e.id);
    assert.ok(
      distance(
        route(station, station.spawn, stop, 0.11).at(-1) ?? station.spawn,
        stop,
      ) < 0.18,
      e.id,
    );
  }
  for (let x = 0.5; x < station.width; x += 0.5)
    assert.ok(!canStand(station, { x, y: 2.9 }), String(x));
  const newer = { x: 7.5, y: 4.45 };
  assert.ok(!canStand(base, newer));
  assert.ok(canStand(station, newer));
  assert.deepEqual(browserSavePosition(base, newer, flag), newer);
  assert.deepEqual(
    browserSavePosition(base, newer, "?station=legacy"),
    base.spawn,
  );
});
