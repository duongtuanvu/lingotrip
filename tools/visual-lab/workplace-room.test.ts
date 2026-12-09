import assert from "node:assert/strict";
import test from "node:test";
import { canStand, route } from "../../packages/core/world.ts";
import { roomGeometry, rooms } from "./rooms.ts";
import { workplaceAltitude } from "./workplace-room.ts";

test("loads each mounted workplace prop over a reachable, collision-backed host", () => {
  const workshop = roomGeometry(rooms.workplace);
  assert.equal(canStand(workshop, rooms.workplace.spawn), true);
  for (const prop of rooms.workplace.props) {
    assert.equal(canStand(workshop, prop.approach), true, prop.id);
    assert.ok(
      route(workshop, rooms.workplace.spawn, prop.approach).length > 0,
      prop.id,
    );
    for (const mounted of prop.attachments ?? []) {
      assert.equal(canStand(workshop, mounted.point), false, prop.id);
      assert.ok(mounted.z > 0);
      assert.ok(mounted.z < prop.height);
    }
  }
  const desk = rooms.workplace.props.find(
    (prop) => prop.id === "workplace-desk",
  );
  assert.equal(desk?.attachments?.[0].z, 1.118 * workplaceAltitude);
  assert.equal(
    rooms.workplace.props.length,
    Object.keys(workshop.navigation!.footprints).length,
  );
});

test("the facade door path returns to the correct sidewalk entrance", () => {
  const street = roomGeometry(rooms.street);
  const entrance = rooms.street.props.find(
    (prop) => prop.id === "street-building",
  )!;
  const exit = rooms.workplace.props.find(
    (prop) => prop.id === "workplace-door",
  )!;
  assert.equal(entrance.exit, "workplace");
  assert.ok(entrance.interactionFrame!.height < entrance.height);
  assert.ok(canStand(street, entrance.approach));
  assert.ok(canStand(street, exit.arrival!));
  assert.equal(exit.exit, "street");
});
