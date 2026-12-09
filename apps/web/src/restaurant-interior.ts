import type { Point, World } from "../../../packages/core/world.ts";
import type Phaser from "phaser";
import { layerProject } from "./layered-market.ts";
import { spatialNavigation } from "./market-navigation.ts";

export const restaurantDoor = {
  key: "restaurant-door-v1",
  url: "/art/restaurant-door-v1.svg",
  height: 111,
} as const;

export const restaurantOpenDoor = {
  key: "restaurant-open-door-v1",
  url: "/art/restaurant-open-door-v1.svg",
  height: 126,
  origin: [0.5, 0.78],
} as const;

export const restaurantThreshold = {
  x: 4.2,
  y: 10.38,
  left: 3.15,
  right: 5.25,
  back: 10.16,
  front: 10.65,
} as const;

export const restaurantService = {
  key: "restaurant-service-v1",
  url: "/art/restaurant-service-v1.svg",
  height: 69,
} as const;
export const restaurantPickup = {
  key: "restaurant-pickup-v1",
  url: "/art/restaurant-pickup-v1.svg",
  height: 72,
} as const;
export const restaurantMenu = {
  key: "restaurant-menu-v1",
  url: "/art/restaurant-menu-v1.svg",
  height: 57,
} as const;
export const restaurantPropAssets = [
  restaurantOpenDoor,
  restaurantService,
  restaurantPickup,
  restaurantMenu,
] as const;

const serviceIds = new Set([
  "hot-food-display",
  "pickup-tray",
  "tea-cart",
  "bill-tray",
  "seasoning-tray",
]);
export const restaurantServiceAt = (id: string) =>
  id === "pickup-tray"
    ? restaurantPickup
    : id === "menu"
      ? restaurantMenu
      : serviceIds.has(id)
        ? restaurantService
        : undefined;

export const restaurantPreview = (search: string) =>
  new URLSearchParams(search).get("interior") === "restaurant";

export function usesLayeredRestaurant(world: string, search: string) {
  return world === "restaurant" && restaurantPreview(search);
}

export function isRestaurantDoor(world: string, id: string, search: string) {
  return (
    restaurantPreview(search) &&
    ((world === "hutong" && id === "dine") ||
      (world === "restaurant" && id === "leave-food"))
  );
}

export function restaurantArrival(
  from: string,
  id: string,
  to: string,
  search: string,
): Point | undefined {
  if (!isRestaurantDoor(from, id, search)) return;
  if (from === "hutong" && to === "restaurant") return { x: 5.25, y: 8.75 };
  if (from === "restaurant" && to === "hutong") return { x: 9, y: 7.9 };
}

export function restaurantInterior(world: World) {
  return spatialNavigation(
    {
      ...world,
      entities: world.entities.map((entity) =>
        entity.id === "hot-food-display"
          ? { ...entity, x: 7.3, y: 6.1 }
          : entity.id === "pickup-tray"
            ? { ...entity, x: 1.6, y: 8.8 }
            : entity.id === "leave-food"
              ? {
                  ...entity,
                  x: restaurantThreshold.x,
                  y: restaurantThreshold.y,
                }
              : entity,
      ),
    },
    [
      { left: 0.4, top: 0.4, right: 12.6, bottom: restaurantThreshold.y },
      {
        left: restaurantThreshold.left,
        top: restaurantThreshold.back,
        right: restaurantThreshold.right,
        bottom: restaurantThreshold.front,
      },
    ],
    {
      table1: { halfX: 0.85, halfY: 0.62 },
      table2: { halfX: 0.75, halfY: 0.55 },
      "protein-table": { halfX: 0.35, halfY: 0.28 },
      "pickup-tray": { halfX: 0.48, halfY: 0.3 },
      "hot-food-display": { halfX: 0.48, halfY: 0.28 },
      "bill-tray": { halfX: 0.36, halfY: 0.28 },
      "tea-cart": { halfX: 0.33, halfY: 0.3 },
      "table-service": { halfX: 0.44, halfY: 0.28 },
    },
  );
}

export function paintRestaurantInterior(scene: Phaser.Scene, world: World) {
  paintInteriorShell(scene, world, restaurantThreshold, [0xe0c6a6, 0xe8d2b8]);
}

export function paintInteriorShell(
  scene: Phaser.Scene,
  world: World,
  entrance: {
    left: number;
    right: number;
    back: number;
    front: number;
    y: number;
  },
  colors: readonly [number, number],
  finish = {
    grout: 0x886d57,
    rear: 0xc2aa91,
    side: 0xd5bca1,
    edge: 0x8c7360,
    threshold: 0xc4a58d,
    trim: 0xac8871,
    kick: 0x826651,
    cap: 0xd6b69a,
  },
) {
  const floor = scene.add.graphics().setDepth(-23);
  for (let y = 0; y < world.height; y++) {
    for (let x = 0; x < world.width; x++) {
      const patch = [
        layerProject({ x, y }),
        layerProject({ x: x + 1, y }),
        layerProject({ x: x + 1, y: y + 1 }),
        layerProject({ x, y: y + 1 }),
      ];
      floor
        .fillStyle(colors[(x + y) % 2])
        .fillPoints(patch, true)
        .lineStyle(0.65, finish.grout, 0.25)
        .strokePoints(patch, true);
    }
  }
  const rear = [
    layerProject({ x: 0, y: 0 }),
    layerProject({ x: world.width, y: 0 }),
  ];
  const side = [
    layerProject({ x: 0, y: 0 }),
    layerProject({ x: 0, y: world.height }),
  ];
  const walls = scene.add.graphics().setDepth(-18);
  for (const [edge, color] of [
    [rear, finish.rear],
    [side, finish.side],
  ] as const)
    walls
      .fillStyle(color)
      .fillPoints(
        [
          edge[0],
          edge[1],
          { x: edge[1].x, y: edge[1].y - 46 },
          { x: edge[0].x, y: edge[0].y - 46 },
        ],
        true,
      )
      .lineStyle(2, finish.edge)
      .lineBetween(edge[0].x, edge[0].y - 46, edge[1].x, edge[1].y - 46);

  // Keep the opaque south edge low so interior objects remain readable.
  // Both segments stop where the walkable threshold begins.
  const threshold = [
    layerProject({ x: entrance.left, y: entrance.back }),
    layerProject({ x: entrance.right, y: entrance.back }),
    layerProject({ x: entrance.right, y: entrance.front }),
    layerProject({ x: entrance.left, y: entrance.front }),
  ];
  const front = scene.add.graphics().setDepth(-17);
  front
    .fillStyle(finish.threshold)
    .fillPoints(threshold, true)
    .lineStyle(1.4, finish.edge, 0.75)
    .lineBetween(
      threshold[3].x,
      threshold[3].y,
      threshold[2].x,
      threshold[2].y,
    );
  for (const [left, right] of [
    [0.4, entrance.left],
    [entrance.right, world.width - 0.4],
  ]) {
    const a = layerProject({ x: left, y: entrance.y });
    const b = layerProject({ x: right, y: entrance.y });
    const lift = (p: Point, n: number) => ({ x: p.x, y: p.y - n });
    front
      .fillStyle(finish.trim)
      .fillPoints([lift(a, 15), lift(b, 15), b, a], true)
      .fillStyle(finish.kick)
      .fillPoints([lift(a, 4), lift(b, 4), b, a], true)
      .lineStyle(3, finish.cap)
      .lineBetween(a.x, a.y - 15, b.x, b.y - 15);
  }
}

/** Leave a clear hit area in front of the framed door on the exterior. */
export function restaurantExterior(world: World, search: string): World {
  if (world.id !== "hutong" || !restaurantPreview(search)) return world;
  return {
    ...world,
    entities: world.entities.map((entity) =>
      entity.id === "welcome-card" ? { ...entity, x: 12.4, y: 8.2 } : entity,
    ),
  };
}

export function restaurantDoorApproach(
  world: string,
  id: string,
  search: string,
): Point | undefined {
  if (world === "hutong" && isRestaurantDoor(world, id, search))
    return { x: 9.3, y: 8.1 };
}
