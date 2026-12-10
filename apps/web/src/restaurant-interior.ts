import { useCartoonArt } from "./visual-defaults.ts";
import type { Point, World } from "../../../packages/core/world.ts";
import type Phaser from "phaser";
import { layerProject } from "./layered-market.ts";
import { spatialNavigation } from "./market-navigation.ts";
import { restaurantFurniture } from "./restaurant-furniture.ts";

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
  new URLSearchParams(search).get("restaurant") !== "legacy";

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

const restaurantFixtures: Record<string, Point> = {
  table1: { x: 3.2, y: 4.75 },
  table2: { x: 8.65, y: 5.25 },
  gao: { x: 9.85, y: 3.3 },
  menu: { x: 8.88, y: 0.4 },
  "rice-board": { x: 3.55, y: 0.325 },
  "flavor-board": { x: 6.9, y: 0.43 },
  "table-service": { x: 10.03, y: 0.36 },
  "protein-table": { x: 5.12, y: 0.36 },
  "seasoning-tray": { x: 4.5, y: 0.31 },
  "dietary-card": { x: 5.12, y: 0.36 },
  "hot-food-display": { x: 6.45, y: 0.46 },
  "bill-tray": { x: 8.91, y: 0.38 },
  "tea-cart": { x: 2.46, y: 0.335 },
  "place-setting": { x: 0.54, y: 6.46 },
  "pickup-tray": { x: 0.675, y: 8.55 },
  "tea-cups": { x: 1.22, y: 0.335 },
  "leave-food": { x: restaurantThreshold.x, y: restaurantThreshold.y },
};
const raisedRestaurantFixtures: Record<string, string> = {
  menu: "bill-tray",
  "flavor-board": "hot-food-display",
  "dietary-card": "protein-table",
};
export const restaurantFixtureHeight = (id: string) =>
  raisedRestaurantFixtures[id] ? 30 : 0;
export function restaurantFixtureDepth(id: string, at: number) {
  const supports = restaurantFixtures[raisedRestaurantFixtures[id]];
  return supports ? Math.max(at, layerProject(supports).y) + 0.25 : at;
}
export function restaurantInterior(world: World, pilot = false) {
  const entities = [
    ...world.entities.map((entity) => ({
      ...entity,
      ...restaurantFixtures[entity.id],
    })),
    {
      id: "restaurant-seat-1",
      kind: "building" as const,
      x: 3.2,
      y: 3.6,
      ...(pilot ? { label: "Ghế cạnh bàn 1" } : {}),
    },
    {
      id: "restaurant-seat-2",
      kind: "building" as const,
      x: 8.65,
      y: 4.1,
      ...(pilot ? { label: "Ghế cạnh bàn 2" } : {}),
    },
  ];
  const footprints = Object.fromEntries(
    entities.flatMap((entity) => {
      const size = restaurantFurniture.size(entity.id);
      return size && !restaurantFixtureHeight(entity.id)
        ? [[entity.id, size] as const]
        : [];
    }),
  );
  return spatialNavigation(
    { ...world, entities },
    [
      {
        left: 0.4,
        top: 0.4,
        right: world.width - 0.4,
        bottom: restaurantThreshold.y,
      },
      {
        left: restaurantThreshold.left,
        top: restaurantThreshold.back,
        right: restaurantThreshold.right,
        bottom: restaurantThreshold.front,
      },
    ],
    footprints,
  );
}

export function usesRestaurantPremiumPilot(world: string, search: string) {
  if (!usesLayeredRestaurant(world, search)) return false;
  const flags = new URLSearchParams(search);
  const pilot = flags.get("visual-pilot");
  // An explicit restaurant-specific Original or existing pilot selection wins.
  return (
    pilot === "restaurant-b" ||
    (pilot !== "restaurant-original" &&
      (pilot !== "restaurant" || flags.has("visual-style")) &&
      useCartoonArt(flags))
  );
}

/**
 * The court stays on the exact same 31×22 projection as the fixtures and
 * collision mesh. Only camera distance and how much room leads the player vary.
 */
export function restaurantDaylightFraming(view: {
  width: number;
  height: number;
}) {
  const portrait = view.width < 540;
  return portrait
    ? {
        zoom: Math.min(
          0.88,
          Math.max(view.width >= 340 ? 0.84 : 0.78, view.width / 438),
        ),
        leadY: 34,
      }
    : { zoom: Math.min(1.64, Math.max(0.96, view.width / 740)), leadY: 51 };
}

export function paintRestaurantInterior(
  scene: Phaser.Scene,
  world: World,
  premium = false,
) {
  if (premium) {
    paintInteriorShell(
      scene,
      world,
      restaurantThreshold,
      [0xeee3d5, 0xf5eadc],
      {
        grout: 0xae997f,
        rear: 0x9dbfb4,
        side: 0xe9dfcc,
        edge: 0x537870,
        threshold: 0xcfaf91,
        trim: 0x8cad9f,
        kick: 0x526e64,
        cap: 0xe4e3cd,
      },
    );
    paintRestaurantDaylight(scene, world);
    return;
  }
  paintInteriorShell(scene, world, restaurantThreshold, [0xe8d8c8, 0xefe1d0], {
    grout: 0x927d70,
    rear: 0xc59d8b,
    side: 0xd4b5a5,
    edge: 0x8d675c,
    threshold: 0xd1b8a5,
    trim: 0xbc9783,
    kick: 0x856858,
    cap: 0xe2c2aa,
  });
}

/** Painted light, inset windows and skirting are world layers, not a backdrop. */
function paintRestaurantDaylight(scene: Phaser.Scene, world: World) {
  const light = scene.add.graphics().setDepth(-22);
  const pane = scene.add.graphics().setDepth(-17.5);
  const corners = (x1: number, y1: number, x2: number, y2: number) =>
    [
      { x: x1, y: y1 },
      { x: x2, y: y1 },
      { x: x2, y: y2 },
      { x: x1, y: y2 },
    ].map(layerProject);

  // Short translucent bands give the skirting a contact shadow. The
  // brightest bands fall into the room from the two visible window bays.
  for (let i = 0; i < 9; i++) {
    const outer = i * 0.071,
      inner = outer + 0.074;
    const alpha = 0.09 * ((9 - i) / 9) ** 2;
    light.fillStyle(0x5e5447, alpha);
    light.fillPoints(corners(0, outer, world.width, inner), true);
    light.fillPoints(corners(outer, 0, inner, world.height), true);
  }
  function wall(x: number, y: number, z: number) {
    const p = layerProject({ x, y });
    return { x: p.x, y: p.y - z };
  }
  function sideBand(
    y1: number,
    y2: number,
    bottom: number,
    top: number,
    color: number,
  ) {
    pane
      .fillStyle(color)
      .fillPoints(
        [
          wall(0.014, y1, bottom),
          wall(0.014, y2, bottom),
          wall(0.014, y2, top),
          wall(0.014, y1, top),
        ],
        true,
      );
  }
  function rearBand(bottom: number, top: number, color: number) {
    pane
      .fillStyle(color)
      .fillPoints(
        [
          wall(0, 0.014, bottom),
          wall(world.width, 0.014, bottom),
          wall(world.width, 0.014, top),
          wall(0, 0.014, top),
        ],
        true,
      );
  }
  sideBand(0, world.height, 0, 9, 0xbba38a);
  sideBand(0, world.height, 9, 11, 0xf3e2c3);
  rearBand(0, 9, 0x688e80);
  rearBand(9, 11, 0xd2daca);
  rearBand(42, 45, 0xcddecf);

  for (const [start, end] of [
    [1.6, 3.44],
    [4.16, 6.0],
  ]) {
    sideBand(start, end, 14, 40, 0x876951);
    sideBand(start + 0.08, end - 0.08, 16, 38, 0xb2d1d1);
    sideBand(start + 0.09, end - 0.09, 18, 29, 0xdde7da);
    sideBand(start + 0.12, start + 0.24, 17, 37, 0xf4f3df);
    sideBand(
      (start + end) / 2 - 0.037,
      (start + end) / 2 + 0.037,
      15,
      39,
      0xb5916d,
    );
    sideBand(start - 0.06, end + 0.06, 13, 16, 0xe7c7a0);
    light
      .fillStyle(0xffebba, 0.22)
      .fillPoints(
        [
          layerProject({ x: 0.02, y: start + 0.15 }),
          layerProject({ x: 0.02, y: end - 0.1 }),
          layerProject({ x: 3.1, y: end + 1.05 }),
          layerProject({ x: 3.1, y: start + 1.05 }),
        ],
        true,
      );
    light
      .fillStyle(0xfff6d9, 0.14)
      .fillPoints(
        [
          layerProject({ x: 0.06, y: start + 0.35 }),
          layerProject({ x: 0.06, y: end - 0.31 }),
          layerProject({ x: 2.44, y: end + 0.64 }),
          layerProject({ x: 2.44, y: start + 0.84 }),
        ],
        true,
      );
  }
  scene.game.canvas.dataset.restaurantFinish = "daylight";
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
