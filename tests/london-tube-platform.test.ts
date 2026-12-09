import { test } from "node:test";
import assert from "node:assert/strict";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, route } from "../packages/core/world.ts";
import {
  londonTubeFurniture,
  londonTubePlatform,
  usesLayeredLondonTube,
} from "../apps/web/src/london-tube-platform.ts";

test("London Tube keeps English learning points and has a clear concourse off the tracks", () => {
  const base = worldById.get("london-tube")!,
    w = londonTubePlatform(base);
  assert.equal(usesLayeredLondonTube(base.id, ""), false);
  assert.equal(usesLayeredLondonTube(base.id, "?londonTube=layered"), true);
  assert.equal(
    usesLayeredLondonTube("dongzhimen", "?londonTube=layered"),
    false,
  );
  assert.deepEqual(
    w.entities
      .slice(0, base.entities.length)
      .map((e) => [e.id, e.target, e.label]),
    base.entities.map((e) => [e.id, e.target, e.label]),
  );
  assert.equal(
    w.entities.find((e) => e.id === "to-cafe")?.target,
    "london-cafe",
  );
  assert.ok(londonTubeFurniture.size("ticket-kiosk"));
  for (const e of w.entities.filter((e) => e.label)) {
    const to = w.navigation!.approaches[e.id];
    assert.ok(to, e.id);
    assert.ok(
      distance(route(w, w.spawn, to, 0.11).at(-1) ?? w.spawn, to) < 0.18,
      e.id,
    );
  }
  for (let x = 0.5; x < 11.5; x += 0.25)
    assert.ok(!canStand(w, { x, y: 2.75 }), String(x));
});
