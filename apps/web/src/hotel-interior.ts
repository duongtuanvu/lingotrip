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
const lift = furniture("elevator", 99),
  sofa = furniture("sofa", 64),
  chair = furniture("chair", 45);
const vanity = furniture("vanity", 63),
  linens = furniture("linens", 52),
  shelf = furniture("shelf", 70);
const phone = furniture("phone", 37),
  reader = furniture("key-reader", 34),
  tray = furniture("form-tray", 31);
const service = furniture("service-desk", 58),
  rates = furniture("rate-screen", 39);
const lobbyProps: ReadOnlyFallback = {
  counter: shelf,
  "front-desk": hotelDesk,
  "lobby-seats": sofa,
  "hotel-chair-west": chair,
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
    "front-desk": { x: 7.1, y: 4.55 },
    wang: { x: 7.45, y: 3.42 },
    counter: { x: 9.05, y: 2.6 },
    "floor-directory": { x: 3.75, y: 4.62 },
    "lobby-seats": { x: 2.15, y: 7.75 },
    "leave-lobby": { x: hotelThreshold.x, y: hotelThreshold.y },
    "linen-cart": { x: 1.45, y: 7.1 },
    "rate-display": { x: 8.62, y: 3.78 },
    "guest-form": { x: 8.85, y: 4.9 },
    "washroom-display": { x: 10.4, y: 2.35 },
    "room-supplies": { x: 10.48, y: 3.67 },
    "room-assistance": { x: 10.12, y: 7.9 },
    "guest-services": { x: 8.75, y: 8.82 },
  };
  return spatialNavigation(
    {
      ...world,
      entities: [
        ...world.entities.map((e) => ({ ...e, ...positions[e.id] })),
        { id: "hotel-chair-west", kind: "building", x: 3.55, y: 6.68 },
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
      counter: { halfX: 1.1, halfY: 0.4 },
      "front-desk": { halfX: 1.05, halfY: 0.54 },
      "lobby-seats": { halfX: 0.75, halfY: 0.55 },
      "hotel-chair-west": { halfX: 0.3, halfY: 0.3 },
      "floor-directory": { halfX: 0.51, halfY: 0.4 },
      "washroom-display": { halfX: 0.38, halfY: 0.32 },
      "room-supplies": { halfX: 0.44, halfY: 0.33 },
      "guest-services": { halfX: 0.46, halfY: 0.34 },
      "linen-cart": { halfX: 0.45, halfY: 0.36 },
      "maintenance-desk": { halfX: 0.4, halfY: 0.32 },
      "guest-form": { halfX: 0.45, halfY: 0.37 },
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
  const band = [
    { x: hotelThreshold.left, y: 5.7 },
    { x: hotelThreshold.right, y: 5.7 },
    { x: hotelThreshold.right, y: hotelThreshold.y },
    { x: hotelThreshold.left, y: hotelThreshold.y },
  ].map(layerProject);
  scene.add
    .graphics()
    .setDepth(-22)
    .fillStyle(0x436976, 0.67)
    .fillPoints(band, true)
    .lineStyle(1, 0x5d8791, 0.72)
    .strokePoints(band, true);
}
