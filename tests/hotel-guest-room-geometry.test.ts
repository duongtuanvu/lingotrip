import { deepEqual, equal, ok } from "node:assert/strict";
import { test } from "node:test";
import {
  hotelGuestBathroomTiles,
  hotelGuestRoom,
  hotelGuestRoomApproach,
  hotelGuestRoomAssets,
  hotelGuestRoomGrounded,
  hotelGuestRoomPaintHeight,
  hotelGuestRoomProp,
  hotelGuestRoomThreshold,
} from "../apps/web/src/hotel-guest-room.ts";
import { layerProject } from "../apps/web/src/layered-market.ts";
import {
  canStand,
  distance,
  route,
  type Point,
  type World,
} from "../packages/core/world.ts";

const points: Readonly<Record<string, Point>> = {
  "guest-room-bed": { x: 1.7, y: 1.55 },
  "guest-room-wardrobe": { x: 8.35, y: 1.05 },
  "guest-room-window": { x: 5.15, y: 0.55 },
  "guest-room-desk": { x: 8.3, y: 4 },
  "guest-room-chair": { x: 7.6, y: 5.03 },
  "guest-room-lamp": { x: 0.98, y: 3.25 },
  "guest-room-curtains": { x: 6, y: 0.6 },
  "guest-room-air-conditioner": { x: 7.3, y: 0.6 },
  "guest-room-vanity": { x: 1.05, y: 6.9 },
  "guest-room-shower": { x: 0.48, y: 5.87 },
  "guest-room-toilet": { x: 2.35, y: 5.77 },
};

function fixture(): World {
  return {
    id: "hotel-guest-room",
    title: "Phòng khách sạn",
    subtitle: "",
    theme: "hotel",
    width: 10,
    height: 9,
    tiles: Array.from({ length: 90 }, () => 0),
    spawn: { x: 4.8, y: 7.45 },
    entities: [
      ...Object.entries(points).map(([id, at]) => ({
        id,
        kind: "object" as const,
        label: id,
        ...at,
      })),
      {
        id: "leave-guest-room",
        label: "Về sảnh khách sạn",
        kind: "portal",
        target: "hotel",
        x: 4.8,
        y: 8.05,
      },
    ],
  };
}

test("the room keeps authored positions, a connected aisle and reachable object and exit anchors", () => {
  const base = fixture();
  const room = hotelGuestRoom(base);
  deepEqual(room.entities.slice(0, base.entities.length), base.entities);
  equal(room.entities.at(-1)?.id, "guest-room-bath-screen");
  equal(hotelGuestRoom(room).entities.length, room.entities.length);
  equal(base.navigation, undefined);
  ok(canStand(room, room.spawn));
  for (let y = 0.75; y <= 7.75; y += 0.25)
    ok(canStand(room, { x: 4.8, y }), "Blocked main aisle at " + y);
  for (const entity of base.entities) {
    ok(hotelGuestRoomProp(entity.id), entity.id);
    const approach = hotelGuestRoomApproach(entity.id)!;
    deepEqual(room.navigation!.approaches[entity.id], approach);
    ok(canStand(room, approach), entity.id + " approach is blocked");
    const path = route(room, room.spawn, approach, 0.1);
    ok(
      path.every((point) => canStand(room, point)),
      entity.id + " path crosses a solid",
    );
    ok(
      distance(path.at(-1) ?? room.spawn, approach) < 0.12,
      entity.id + " approach cannot be reached",
    );
  }
  ok(canStand(room, { x: hotelGuestRoomThreshold.x, y: 8.35 }));
  ok(!canStand(room, { x: 6.8, y: 8.35 }));
  ok(!canStand(room, { x: 2.68, y: 7.57 }), "bath divider is solid");
});

test("wall-backed furnishings share the floor axes and wall fixtures don't obstruct walking", () => {
  const room = hotelGuestRoom(fixture());
  const feet = room.navigation!.footprints;
  ok(Math.abs(feet["guest-room-bed"].top) < 0.001);
  ok(Math.abs(feet["guest-room-wardrobe"].top) < 0.001);
  ok(Math.abs(feet["guest-room-vanity"].left) < 0.001);
  ok(Math.abs(feet["guest-room-desk"].right - 10) < 0.001);
  for (const id of [
    "guest-room-bed",
    "guest-room-wardrobe",
    "guest-room-desk",
    "guest-room-chair",
    "guest-room-lamp",
    "guest-room-vanity",
    "guest-room-shower",
    "guest-room-toilet",
  ]) {
    ok(hotelGuestRoomGrounded(id));
    ok(!canStand(room, points[id]), id + " should have physical collision");
  }
  for (const id of [
    "guest-room-window",
    "guest-room-curtains",
    "guest-room-air-conditioner",
    "leave-guest-room",
    "to-guest-room",
  ]) {
    equal(hotelGuestRoomGrounded(id), false);
    if (points[id]) {
      equal(feet[id]?.bottom, 0);
      ok(canStand(room, { x: points[id].x - 0.35, y: 0.6 }), id);
    } else equal(feet[id], undefined);
  }
  ok(
    hotelGuestRoomPaintHeight("guest-room-air-conditioner") >
      hotelGuestRoomPaintHeight("guest-room-wardrobe"),
  );
  ok(
    hotelGuestRoomAssets["to-guest-room"].w <
      hotelGuestRoomAssets["to-guest-room"].d,
  );
  ok(
    hotelGuestRoomAssets["leave-guest-room"].w >
      hotelGuestRoomAssets["leave-guest-room"].d,
  );
});

test("all projected parts fit the existing raster canvas around the shared foot origin", () => {
  for (const [id, asset] of Object.entries(hotelGuestRoomAssets)) {
    for (const part of asset.parts) {
      for (const x of [part.x, part.x + part.w])
        for (const y of [part.y, part.y + part.d]) {
          const vertex = layerProject({
            x: x - asset.w / 2,
            y: y - asset.d / 2,
          });
          ok(
            vertex.x + 128 >= 0 && vertex.x + 128 < 256,
            id + " overflows texture width",
          );
          ok(
            vertex.y + 116 - part.z - part.h >= 0,
            id + " clips the top of a part",
          );
          ok(vertex.y + 116 - part.z < 192, id + " clips the bottom of a part");
        }
    }
  }
});

test("real shower and toilet fit the tiled wet zone while older routes and the main aisle remain clear", () => {
  const room = hotelGuestRoom(fixture());
  const marks = room.navigation!.footprints;
  const { left, top, size, columns, rows } = hotelGuestBathroomTiles;
  const wash = marks["guest-room-shower"];
  const toilet = marks["guest-room-toilet"];
  const vanity = marks["guest-room-vanity"];
  const epsilon = 0.001;
  for (const bounds of [wash, toilet]) {
    ok(bounds.left >= left - epsilon);
    ok(
      Math.abs(bounds.top - top) < epsilon,
      "back aligns with the wet-zone border",
    );
    ok(bounds.right <= left + size * columns + epsilon);
    ok(bounds.bottom <= top + size * rows + epsilon);
    ok(bounds.bottom < vanity.top, "does not cover the existing vanity");
  }
  ok(Math.abs(wash.left) < epsilon, "shower backs onto the west edge too");
  ok(toilet.left - wash.right > 0.8, "fixtures leave an open interior path");
  ok(canStand(room, { x: 1.25, y: 5.75 }), "route grid fits between fixtures");
  const doors = [
    hotelGuestRoomApproach("guest-room-shower")!,
    hotelGuestRoomApproach("guest-room-toilet")!,
    hotelGuestRoomApproach("guest-room-vanity")!,
    hotelGuestRoomApproach("leave-guest-room")!,
  ];
  for (const origin of [room.spawn, { x: 4.8, y: 2.8 }, ...doors]) {
    for (const target of doors) {
      const path = route(room, origin, target, 0.11);
      ok(path.every((point) => canStand(room, point)));
      ok(
        distance(path.at(-1) ?? origin, target) < 0.12,
        "no route: " + JSON.stringify({ origin, target }),
      );
    }
  }
  ok(
    hotelGuestRoomPaintHeight("guest-room-shower") >
      hotelGuestRoomPaintHeight("guest-room-toilet"),
  );
});
