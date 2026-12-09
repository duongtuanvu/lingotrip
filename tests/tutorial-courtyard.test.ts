import { test } from "node:test";
import assert from "node:assert/strict";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, route } from "../packages/core/world.ts";
import { browserSavePosition } from "../apps/web/src/save.ts";
import {
  courtyardArrival,
  courtyardFurniture,
  tutorialCourtyard,
  usesLayeredCourtyard,
} from "../apps/web/src/tutorial-courtyard.ts";

const base = worldById.get("courtyard")!,
  yard = tutorialCourtyard(base),
  flag = "?tutorial=layered";
test("courtyard spatial preview keeps each tutorial identity, label and route", () => {
  assert.ok(usesLayeredCourtyard(base.id, flag));
  assert.ok(usesLayeredCourtyard(base.id, ""));
  assert.ok(!usesLayeredCourtyard(base.id, "?tutorial=legacy"));
  assert.ok(!usesLayeredCourtyard("station", flag));
  assert.deepEqual(
    yard.entities.map(({ id, label, role, target }) => [
      id,
      label,
      role,
      target,
    ]),
    base.entities.map(({ id, label, role, target }) => [
      id,
      label,
      role,
      target,
    ]),
  );
  for (const e of yard.entities.filter((e) => e.label)) {
    const position = yard.navigation?.approaches[e.id];
    assert.ok(position && canStand(yard, position), e.id);
    assert.ok(
      distance(
        route(yard, yard.spawn, position, 0.11).at(-1) ?? yard.spawn,
        position,
      ) < 0.14,
      e.id,
    );
    if (e.kind === "object" || e.kind === "portal")
      assert.ok(courtyardFurniture.size(e.id), e.id);
  }
  assert.ok(!canStand(yard, { x: 12, y: 10.4 }));
  const position = courtyardArrival("station", "courtyard", flag);
  assert.ok(position && canStand(yard, position));
  assert.deepEqual(courtyardArrival("station", "courtyard", ""), position);
  assert.equal(
    courtyardArrival("station", "courtyard", "?tutorial=legacy"),
    undefined,
  );
});
test("courtyard retains layered progress and restores a safe legacy spawn", () => {
  const local = { x: 5.5, y: 6 };
  assert.ok(canStand(yard, local));
  assert.ok(!canStand(base, local));
  assert.deepEqual(browserSavePosition(base, local, flag), local);
  assert.deepEqual(browserSavePosition(base, local, ""), local);
  assert.deepEqual(
    browserSavePosition(base, local, "?tutorial=legacy"),
    base.spawn,
  );
  const imported = browserSavePosition(base, base.spawn, "");
  assert.ok(imported && canStand(yard, imported));
  assert.equal(browserSavePosition(base, { x: 88, y: 88 }, flag), null);
});
