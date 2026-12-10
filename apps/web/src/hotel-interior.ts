import type Phaser from "phaser";
import type { Entity, Point, World } from "../../../packages/core/world.ts";
import { hotelFurnitureSize } from "./hotel-furniture.ts";
import { layerProject } from "./layered-market.ts";
import { spatialNavigation } from "./market-navigation.ts";
import {
  paintInteriorShell,
  restaurantOpenDoor,
} from "./restaurant-interior.ts";

export const hotelPreview = (query: string) =>
  new URLSearchParams(query).get("hotel") !== "legacy";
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
  "wang",
]);
const counterHeight = 27;
const checkInHeight = 34;
export function hotelFixtureDepth(id: string, projectedDepth: number) {
  // The reception counter is one wide sprite with its depth at the centre.
  // Its separate interactive fixtures must paint above the entire worktop.
  return receptionFixtures.has(id)
    ? Math.max(projectedDepth, layerProject({ x: 3.34, y: 0.475 }).y + 1)
    : projectedDepth;
}
export function hotelFixtureHeight(id: string): number {
  return eastCounterFixtures.has(id)
    ? counterHeight
    : receptionFixtures.has(id)
      ? checkInHeight
      : 0;
}

export const isHotelDoor = (world: string, id: string, query: string) =>
  hotelPreview(query) &&
  ((world === "dongcheng" && id === "to-hotel") ||
    (world === "hotel" && id === "leave-lobby"));

export const hotelGuestRoomPortal: Entity = {
  id: "to-guest-room",
  kind: "portal",
  x: 0.55,
  y: 1.65,
  label: "Vào phòng nghỉ",
  target: "hotel-guest-room",
};
export const hotelGuestRoomLobbyLanding: Point = { x: 1.5, y: 1.65 };

export function hotelArrival(
  from: string,
  id: string,
  to: string,
  query: string,
): Point | undefined {
  if (
    hotelPreview(query) &&
    from === "hotel-guest-room" &&
    id === "leave-guest-room" &&
    to === "hotel"
  )
    return { ...hotelGuestRoomLobbyLanding };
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
    "lobby-seats": { x: 0.49, y: 7.75 },
    leaf: { x: 0.32, y: 6.25 },
    "leave-lobby": { x: hotelThreshold.x, y: hotelThreshold.y },

    // Reception: check-in counter and its related guest stations.
    "front-desk": { x: 3.34, y: 0.475 },
    wang: { x: 3.55, y: 0.9 },
    "guest-form": { x: 2.35, y: 0.68 },
    "key-card-stand": { x: 4.5, y: 0.68 },
    "rate-display": { x: 1.47, y: 0.62 },

    // North and east perimeter: housekeeping and guest services.
    "linen-cart": { x: 6.28, y: 0.345 },
    counter: { x: 7.72, y: 0.31 },
    "room-supplies": { x: 9.12, y: 0.31 },
    "washroom-display": { x: 10.77, y: 0.36 },
    "room-assistance": { x: 10.77, y: 3.43 },
    "stay-service-card": { x: 10.77, y: 4.55 },
    "guest-services": { x: 10.77, y: 5.91 },
    "service-phone": { x: 10.77, y: 7.2 },
    "maintenance-desk": { x: 10.77, y: 8.53 },
  };
  const layout = spatialNavigation(
    {
      ...world,
      entities: [
        ...world.entities.map((e) => ({ ...e, ...positions[e.id] })),
        { ...hotelGuestRoomPortal },
        { id: "hotel-chair-west", kind: "building", x: 0.49, y: 9.23 },
        { id: "hotel-coffee-table", kind: "building", x: 1.64, y: 7.97 },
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
      counter: { ...hotelFurnitureSize("counter")! },
      "front-desk": { ...hotelFurnitureSize("front-desk")! },
      "lobby-seats": { ...hotelFurnitureSize("lobby-seats")! },
      "hotel-chair-west": { ...hotelFurnitureSize("hotel-chair-west")! },
      "hotel-coffee-table": { ...hotelFurnitureSize("hotel-coffee-table")! },
      leaf: { halfX: 0.25, halfY: 0.25 },
      "floor-directory": { halfX: 0.38, halfY: 0.66 },
      "washroom-display": { ...hotelFurnitureSize("washroom-display")! },
      "room-supplies": { ...hotelFurnitureSize("room-supplies")! },
      "guest-services": { halfX: 0.55, halfY: 0.69 },
      "linen-cart": { ...hotelFurnitureSize("linen-cart")! },
      "maintenance-desk": { halfX: 0.55, halfY: 0.69 },
      "guest-form": { halfX: 0.32, halfY: 0.31 },
      "key-card-stand": { halfX: 0.33, halfY: 0.31 },
      "room-assistance": { halfX: 0.55, halfY: 0.65 },
      "stay-service-card": { halfX: 0.55, halfY: 0.69 },
      "service-phone": { halfX: 0.55, halfY: 0.68 },
      "rate-display": { halfX: 0.33, halfY: 0.29 },
    },
  );
  layout.navigation!.footprints["guest-services"]!.right = world.width;
  layout.navigation!.footprints["room-assistance"]!.right = world.width;
  layout.navigation!.footprints["maintenance-desk"]!.right = world.width;
  layout.navigation!.footprints["service-phone"]!.right = world.width;
  layout.navigation!.footprints["stay-service-card"]!.right = world.width;
  const approaches = {
    ...layout.navigation!.approaches,
    "front-desk": { x: 3.34, y: 1.58 },
    "lobby-seats": { x: 1.36, y: 7.28 },
    [hotelGuestRoomPortal.id]: { ...hotelGuestRoomLobbyLanding },
  } as Record<string, Point>;
  for (const id of eastCounterFixtures) {
    const item = layout.entities.find((e) => e.id === id)!;
    approaches[id] = { x: 9.72, y: item.y };
  }
  return { ...layout, navigation: { ...layout.navigation!, approaches } };
}
export function paintHotelInterior(
  scene: Phaser.Scene,
  world: World,
  cartoon = false,
) {
  paintInteriorShell(
    scene,
    world,
    hotelThreshold,
    cartoon ? [0xeadcc9, 0xf1e5d4] : [0xdce5ec, 0xe5edf2],
    cartoon
      ? {
          grout: 0x938979,
          rear: 0xb4ccc4,
          side: 0xdce8e0,
          edge: 0x668781,
          threshold: 0xc5b59f,
          trim: 0x86a49a,
          kick: 0x5a776e,
          cap: 0xdcebe3,
        }
      : {
          grout: 0x839caa,
          rear: 0x95aeba,
          side: 0xafc3cd,
          edge: 0x577485,
          threshold: 0xaec0c9,
          trim: 0x7691a0,
          kick: 0x4e6d80,
          cap: 0xc5d6de,
        },
  );
  const glazing = scene.add.graphics().setDepth(-16);
  for (const x of [2.1, 4.2, 5.85, 7.95, 9.95]) {
    const a = layerProject({ x, y: 0.02 }),
      b = layerProject({ x: x + 1.85, y: 0.02 });
    glazing
      .fillStyle(cartoon ? 0xd8f0f5 : 0xc4e2ee)
      .fillPoints(
        [
          { x: a.x, y: a.y - 12 },
          { x: b.x, y: b.y - 12 },
          { x: b.x, y: b.y - 37 },
          { x: a.x, y: a.y - 37 },
        ],
        true,
      )
      .lineStyle(2, cartoon ? 0xa4957b : 0x789aa9)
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
  paintZone(
    0.02,
    6.77,
    2.36,
    9.82,
    cartoon ? 0x9fbaac : 0x9cbdba,
    cartoon ? 0x7e9f8f : 0x759794,
  );
  paintZone(1.03, 0.96, 5.54, 2.16, cartoon ? 0xf3d5b0 : 0xd2c1a7, 0xae977c);
  paintZone(10.27, 2.97, 11.49, 9.15, cartoon ? 0xd1dad3 : 0xc4d7e1, 0xa0b5c2);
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
  // A low cutaway of the real east wall keeps the counter visible.
  const east = [
    layerProject({ x: world.width, y: 2.6 }),
    layerProject({ x: world.width, y: 9.38 }),
  ];
  scene.add
    .graphics()
    .setDepth(-14)
    .fillStyle(0x91aab9)
    .fillPoints(
      [east[0], east[1], atHeight(east[1], 36), atHeight(east[0], 36)],
      true,
    )
    .lineStyle(2, 0x6c8697)
    .lineBetween(east[0].x, east[0].y - 36, east[1].x, east[1].y - 36);
  paintCounter(10.22, 2.79, world.width, 9.18, cartoon ? 0xe5dbc8 : 0xc7d7df);
  const band = [
    { x: hotelThreshold.left, y: 5.7 },
    { x: hotelThreshold.right, y: 5.7 },
    { x: hotelThreshold.right, y: hotelThreshold.y },
    { x: hotelThreshold.left, y: hotelThreshold.y },
  ].map(layerProject);
  scene.add
    .graphics()
    .setDepth(-22)
    .fillStyle(cartoon ? 0x5d8278 : 0x436976, 0.55)
    .fillPoints(band, true)
    .lineStyle(1, 0x5d8791, 0.72)
    .strokePoints(band, true);
}
