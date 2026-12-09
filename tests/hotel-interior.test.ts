import { deepEqual, equal, ok } from "node:assert/strict";
import { test } from "node:test";
import {
  hotelArrival,
  hotelInterior,
  hotelThreshold,
  usesLayeredHotel,
} from "../apps/web/src/hotel-interior.ts";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, route } from "../packages/core/world.ts";

test("the opt-in hotel lobby preserves IDs and routes around reception to every labeled target", () => {
  const preview = "?interior=hotel";
  const base = worldById.get("hotel")!,
    hotel = hotelInterior(base),
    street = worldById.get("dongcheng")!;
  deepEqual(
    hotel.entities.map((e) => e.id),
    base.entities.map((e) => e.id),
  );
  equal(base.entities.find((e) => e.id === "leave-lobby")?.y, 8);
  equal(usesLayeredHotel("hotel", ""), false);
  equal(usesLayeredHotel("hotel", "?interior=restaurant"), false);
  equal(usesLayeredHotel("hotel", preview), true);
  const landing = hotelArrival("dongcheng", "to-hotel", "hotel", preview)!;
  ok(canStand(hotel, landing));
  ok(
    canStand(
      { ...street, entities: street.entities.filter((e) => e.label) },
      hotelArrival("hotel", "leave-lobby", "dongcheng", preview)!,
    ),
  );
  ok(!canStand(hotel, hotel.entities.find((e) => e.id === "front-desk")!));
  for (const entity of hotel.entities.filter((e) => e.label)) {
    const target = hotel.navigation!.approaches[entity.id];
    ok(target, entity.id);
    ok(
      distance(route(hotel, landing, target, 0.1).at(-1) ?? landing, target) <
        0.18,
      entity.id,
    );
  }
  ok(canStand(hotel, { x: hotelThreshold.x, y: 10.55 }));
  ok(!canStand(hotel, { x: hotelThreshold.right + 0.5, y: 10.55 }));
});
