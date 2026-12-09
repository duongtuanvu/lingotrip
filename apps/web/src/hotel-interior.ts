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
const hotelBench = {
  key: "hotel-lobby-bench-v1",
  url: "/art/hotel-lobby-bench-v1.svg",
  height: 47,
};
export const hotelAssets = [restaurantOpenDoor, hotelDesk, hotelBench] as const;
export const hotelProp = (id: string) =>
  id === "front-desk"
    ? hotelDesk
    : id === "lobby-seats"
      ? hotelBench
      : undefined;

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
    "front-desk": { x: 6.1, y: 4.75 },
    wang: { x: 6.4, y: 3.55 },
    counter: { x: 7.1, y: 2.6 },
    "leave-lobby": { x: hotelThreshold.x, y: hotelThreshold.y },
    "linen-cart": { x: 1.45, y: 7.1 },
    "rate-display": { x: 1.5, y: 9.45 },
    "guest-form": { x: 8.5, y: 4.7 },
    "washroom-display": { x: 6.1, y: 9.5 },
    "room-supplies": { x: 7.6, y: 9.6 },
  };
  return spatialNavigation(
    {
      ...world,
      entities: world.entities.map((e) => ({ ...e, ...positions[e.id] })),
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
      "lobby-seats": { halfX: 0.56, halfY: 0.44 },
      "linen-cart": { halfX: 0.45, halfY: 0.36 },
      "maintenance-desk": { halfX: 0.4, halfY: 0.32 },
      "guest-form": { halfX: 0.45, halfY: 0.37 },
    },
  );
}
export function paintHotelInterior(scene: Phaser.Scene, world: World) {
  paintInteriorShell(scene, world, hotelThreshold, [0xd8d5c5, 0xe1ddcf]);
  const band = [
    { x: hotelThreshold.left, y: 5.7 },
    { x: hotelThreshold.right, y: 5.7 },
    { x: hotelThreshold.right, y: hotelThreshold.y },
    { x: hotelThreshold.left, y: hotelThreshold.y },
  ].map(layerProject);
  scene.add
    .graphics()
    .setDepth(-22)
    .fillStyle(0x50786e, 0.55)
    .fillPoints(band, true)
    .lineStyle(1, 0x526a63, 0.7)
    .strokePoints(band, true);
}
