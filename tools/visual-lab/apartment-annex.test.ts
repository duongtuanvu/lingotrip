import { strict as assert } from "node:assert";
import { test } from "node:test";
import { canStand, route } from "../../packages/core/world.ts";
import {
  annexDividers,
  annexEntry,
  apartmentAnnex,
} from "./apartment-annex.ts";
import { roomGeometry, rooms } from "./rooms.ts";

test("keeps familiar living room anchors and lands safely on both sides of the new door", () => {
  assert.deepEqual(rooms.apartment.spawn, { x: 5.75, y: 4.75 });
  assert.deepEqual(
    rooms.apartment.props.find(({ id }) => id === "flat-sofa")?.approach,
    { x: 2.75, y: 1.75 },
  );
  assert.equal(
    rooms.apartment.props.find(({ id }) => id === "flat-door")?.exit,
    "street",
  );
  const apartment = roomGeometry(rooms.apartment);
  const annex = roomGeometry(apartmentAnnex);
  assert.ok(
    route(apartment, rooms.apartment.spawn, annexEntry.approach).length > 0,
  );
  assert.ok(canStand(annex, annexEntry.arrival!));
  const exit = apartmentAnnex.props.find(({ id }) => id === "annex-exit")!;
  assert.ok(canStand(apartment, exit.arrival!));
  assert.equal(exit.exit, "apartment");
});

test("real footprints block navigation with traversable cutaway openings", () => {
  const world = roomGeometry(apartmentAnnex);
  const props = apartmentAnnex.props.filter((prop) => !prop.exit);
  for (const d of annexDividers)
    assert.equal(
      canStand(world, { x: (d.left + d.right) / 2, y: (d.top + d.bottom) / 2 }),
      false,
    );
  assert.ok(canStand(world, { x: 3.77, y: 2.05 }));
  assert.ok(canStand(world, { x: 3.77, y: 5.95 }));
  for (const p of props) {
    assert.equal(canStand(world, p.visualAnchor!), false, p.id);
    assert.ok(canStand(world, p.approach), p.id);
    for (const origin of [
      apartmentAnnex.spawn,
      ...props.filter((other) => other !== p).map(({ approach }) => approach),
    ]) {
      const steps = route(world, origin, p.approach);
      assert.ok(
        steps.length > 0 && steps.every((step) => canStand(world, step)),
        p.id,
      );
    }
  }
});
