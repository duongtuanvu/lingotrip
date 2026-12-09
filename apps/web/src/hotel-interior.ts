import type Phaser from "phaser";
import type { Point, World } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";
import { spatialNavigation } from "./market-navigation.ts";
import {
  paintInteriorShell,
  restaurantOpenDoor,
} from "./restaurant-interior.ts";

export const hotelPreview = (query: string) =>
  new URLSearchParams(query).get("interior") === "hotel";
export const usesLayeredHotel = (id: string, query: string) =>
  id === "hotel" && hotelPreview(query);
export const hotelThreshold = {
  x: 3.7,
  y: 10.38,
  left: 2.65,
  right: 4.75,
  back: 10.16,
  front: 10.65,
};
export const hotelDoor = {
  key: "hotel-lobby-door-v1",
  url: "/art/hotel-lobby-door-v1.svg",
  height: 112,
};
const hotelDesk = {
  key: "hotel-lobby-desk-v1",
  url: "/art/hotel-lobby-desk-v1.svg",
  height: 63,
};
const furniture = (id: string, height: number) => ({
  key: "hotel-" + id,
  url: "/art/hotel/" + id + ".svg",
  height,
});
export const hotelTower = furniture("tower", 392);
export const hotelInsideDoor = {
  ...furniture("open-glass-door", 126),
  origin: restaurantOpenDoor.origin,
};
const lift = furniture("elevator", 112),
  sofa = furniture("sofa", 64),
  chair = furniture("chair", 45);
const vanity = furniture("vanity", 63),
  linens = furniture("linens", 52),
  shelf = furniture("shelf", 70);
const phone = furniture("phone", 23),
  reader = furniture("key-reader", 25),
  tray = furniture("form-tray", 21);
const service = furniture("service-terminal", 22),
  rates = furniture("rate-screen", 39);
const plant = furniture("lobby-planter", 60);
const coffeeTable = furniture("coffee-table", 28);
const lobbyProps: ReadOnlyFallback = {
  counter: shelf,
  "front-desk": hotelDesk,
  "lobby-seats": sofa,
  "hotel-chair-west": chair,
  "hotel-coffee-table": coffeeTable,
  leaf: plant,
  "floor-directory": lift,
  "linen-cart": linens,
  "washroom-display": vanity,
  "guest-services": service,
  "room-supplies": shelf,
  "room-assistance": phone,
  "maintenance-desk": service,
  "stay-service-card": tray,
  "guest-form": tray,
  "rate-display": rates,
  "service-phone": phone,
  "key-card-stand": reader,
};
type ReadOnlyFallback = Readonly<Record<string, ReturnType<typeof furniture>>>;
export const hotelAssets = [
  hotelInsideDoor,
  hotelDesk,
  ...new Set(Object.values(lobbyProps)),
];
export const hotelProp = (id: string) =>
  Object.hasOwn(lobbyProps, id) ? lobbyProps[id] : undefined;

const eastCounterFixtures = new Set([
  "room-assistance",
  "stay-service-card",
  "guest-services",
  "service-phone",
  "maintenance-desk",
]);
const receptionFixtures = new Set([
  "guest-form",
  "key-card-stand",
  "rate-display",
]);
const counterHeight = 27;
export function hotelFixtureHeight(id: string): number {
  return eastCounterFixtures.has(id) || receptionFixtures.has(id)
    ? counterHeight
    : 0;
}

export const isHotelDoor = (world: string, id: string, query: string) =>
  hotelPreview(query) &&
  ((world === "dongcheng" && id === "to-hotel") ||
    (world === "hotel" && id === "leave-lobby"));

export function hotelArrival(
  from: string,
  id: string,
  to: string,
  query: string,
): Point | undefined {
  if (!isHotelDoor(from, id, query)) return;
  if (to === "hotel" && from === "dongcheng") return { x: 4.55, y: 9.25 };
  if (to === "dongcheng" && from === "hotel") return { x: 11.35, y: 5.62 };
}
export function hotelDoorApproach(
  world: string,
  id: string,
  query: string,
): Point | undefined {
  if (world === "dongcheng" && isHotelDoor(world, id, query))
    return { x: 11.35, y: 5.62 };
}
export function hotelInterior(world: World): World {
  const positions: Record<string, Point> = {
    // West: lift in the side wall, lounge seating gathered around one table.
    "floor-directory": { x: 0.55, y: 4.62 },
    "lobby-seats": { x: 1.55, y: 7.92 },
    leaf: { x: 0.8, y: 9.45 },
    "leave-lobby": { x: hotelThreshold.x, y: hotelThreshold.y },

    // Reception: check-in counter and its related guest stations.
    "front-desk": { x: 7.42, y: 5.18 },
    wang: { x: 7.48, y: 4.04 },
    "guest-form": { x: 5.92, y: 5.15 },
    "key-card-stand": { x: 8.91, y: 5.15 },
    "rate-display": { x: 5.92, y: 4.34 },

    // North and east perimeter: housekeeping and guest services.
    "linen-cart": { x: 5.3, y: 1.18 },
    counter: { x: 7.18, y: 1.03 },
    "room-supplies": { x: 9.03, y: 1.03 },
    "washroom-display": { x: 10.81, y: 1.18 },
    "room-assistance": { x: 10.77, y: 3.43 },
    "stay-service-card": { x: 10.77, y: 4.55 },
    "guest-services": { x: 10.77, y: 5.91 },
    "service-phone": { x: 10.77, y: 7.2 },
    "maintenance-desk": { x: 10.77, y: 8.53 },
  };
  return spatialNavigation(
    {
      ...world,
      entities: [
        ...world.entities.map((e) => ({ ...e, ...positions[e.id] })),
        { id: "hotel-chair-west", kind: "building", x: 3.08, y: 7.65 },
        { id: "hotel-coffee-table", kind: "building", x: 2.31, y: 7.84 },
      ],
    },
    [
      {
        left: 0.4,
        top: 0.4,
        right: world.width - 0.4,
        bottom: hotelThreshold.y,
      },
      {
        left: hotelThreshold.left,
        top: hotelThreshold.back,
        right: hotelThreshold.right,
        bottom: hotelThreshold.front,
      },
    ],
    {
      counter: { halfX: 0.56, halfY: 0.4 },
      "front-desk": { halfX: 1.05, halfY: 0.54 },
      "lobby-seats": { halfX: 0.75, halfY: 0.55 },
      "hotel-chair-west": { halfX: 0.3, halfY: 0.3 },
      "hotel-coffee-table": { halfX: 0.28, halfY: 0.29 },
      leaf: { halfX: 0.25, halfY: 0.25 },
      "floor-directory": { halfX: 0.38, halfY: 0.66 },
      "washroom-display": { halfX: 0.38, halfY: 0.32 },
      "room-supplies": { halfX: 0.44, halfY: 0.33 },
      "guest-services": { halfX: 0.55, halfY: 0.69 },
      "linen-cart": { halfX: 0.45, halfY: 0.36 },
      "maintenance-desk": { halfX: 0.55, halfY: 0.69 },
      "guest-form": { halfX: 0.32, halfY: 0.31 },
      "key-card-stand": { halfX: 0.33, halfY: 0.31 },
      "room-assistance": { halfX: 0.55, halfY: 0.65 },
      "stay-service-card": { halfX: 0.55, halfY: 0.69 },
      "service-phone": { halfX: 0.55, halfY: 0.68 },
      "rate-display": { halfX: 0.33, halfY: 0.29 },
    },
  );
}
export function paintHotelInterior(scene: Phaser.Scene, world: World) {
  paintInteriorShell(scene, world, hotelThreshold, [0xdce5ec, 0xe5edf2], {
    grout: 0x839caa,
    rear: 0x95aeba,
    side: 0xafc3cd,
    edge: 0x577485,
    threshold: 0xaec0c9,
    trim: 0x7691a0,
    kick: 0x4e6d80,
    cap: 0xc5d6de,
  });
  const glazing = scene.add.graphics().setDepth(-16);
  for (const x of [2.1, 4.2, 6.3, 8.4]) {
    const a = layerProject({ x, y: 0.02 }),
      b = layerProject({ x: x + 1.85, y: 0.02 });
    glazing
      .fillStyle(0xc4e2ee)
      .fillPoints(
        [
          { x: a.x, y: a.y - 12 },
          { x: b.x, y: b.y - 12 },
          { x: b.x, y: b.y - 37 },
          { x: a.x, y: a.y - 37 },
        ],
        true,
      )
      .lineStyle(2, 0x789aa9)
      .lineBetween(a.x, a.y - 12, b.x, b.y - 12)
      .lineBetween(
        (a.x + b.x) / 2,
        (a.y + b.y) / 2 - 12,
        (a.x + b.x) / 2,
        (a.y + b.y) / 2 - 37,
      );
  }
  // Make the elevator read as a door built into the west wall, not as a cabinet.
  const leftJamb = layerProject({ x: 0.46, y: 6.03 });
  const rightJamb = layerProject({ x: 0.46, y: 3.18 });
  const atHeight = (p: Point, height: number) => ({ x: p.x, y: p.y - height });
  const shaft = scene.add.graphics().setDepth(-15);
  shaft
    .fillStyle(0xa6b8c2)
    .fillPoints(
      [leftJamb, rightJamb, atHeight(rightJamb, 103), atHeight(leftJamb, 103)],
      true,
    )
    .lineStyle(2, 0x617d90)
    .lineBetween(leftJamb.x, leftJamb.y, rightJamb.x, rightJamb.y)
    .lineBetween(leftJamb.x, leftJamb.y - 103, rightJamb.x, rightJamb.y - 103);
  const zone = scene.add.graphics().setDepth(-22);
  const paintZone = (
    left: number,
    top: number,
    right: number,
    bottom: number,
    color: number,
    border: number,
  ) => {
    const corners = [
      { x: left, y: top },
      { x: right, y: top },
      { x: right, y: bottom },
      { x: left, y: bottom },
    ].map(layerProject);
    zone
      .fillStyle(color, 0.58)
      .fillPoints(corners, true)
      .lineStyle(1, border, 0.65)
      .strokePoints(corners, true);
  };
  paintZone(0.72, 7.08, 3.47, 8.55, 0x9cbdba, 0x759794);
  paintZone(5.46, 3.63, 9.4, 5.83, 0xd2c1a7, 0xae977c);
  paintZone(10.27, 2.97, 11.49, 9.15, 0xc4d7e1, 0xa0b5c2);
  const counters = scene.add.graphics().setDepth(-11);
  const paintCounter = (
    left: number,
    top: number,
    right: number,
    bottom: number,
    worktop: number,
  ) => {
    const [a, b, c, d] = [
      { x: left, y: top },
      { x: right, y: top },
      { x: right, y: bottom },
      { x: left, y: bottom },
    ].map(layerProject);
    const [pa, pb, pc, pd] = [a, b, c, d].map((p) =>
      atHeight(p, counterHeight),
    );
    counters
      .fillStyle(0x587385)
      .fillPoints([pa, pd, d, a], true)
      .fillStyle(0x6f8897)
      .fillPoints([pd, pc, c, d], true)
      .fillStyle(worktop)
      .fillPoints([pa, pb, pc, pd], true)
      .lineStyle(1, 0x94acba)
      .strokePoints([pa, pb, pc, pd], true)
      .lineStyle(2, 0x3e5969, 0.55)
      .lineBetween(d.x, d.y, c.x, c.y);
  };
  paintCounter(10.22, 2.79, 11.32, 9.18, 0xc7d7df);
  paintCounter(5.55, 4, 6.31, 5.49, 0xe0cdb2);
  paintCounter(8.57, 4.81, 9.28, 5.49, 0xe0cdb2);
  const band = [
    { x: hotelThreshold.left, y: 5.7 },
    { x: hotelThreshold.right, y: 5.7 },
    { x: hotelThreshold.right, y: hotelThreshold.y },
    { x: hotelThreshold.left, y: hotelThreshold.y },
  ].map(layerProject);
  scene.add
    .graphics()
    .setDepth(-22)
    .fillStyle(0x436976, 0.55)
    .fillPoints(band, true)
    .lineStyle(1, 0x5d8791, 0.72)
    .strokePoints(band, true);
}
