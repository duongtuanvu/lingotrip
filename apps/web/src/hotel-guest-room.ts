import type Phaser from "phaser";
import type { Entity, Point, World } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";
import { spatialNavigation } from "./market-navigation.ts";
import {
  createFurnitureRenderer,
  slab,
  type FurnitureAsset,
} from "./projected-furniture.ts";
import { paintInteriorShell } from "./restaurant-interior.ts";

const oak = ["#c9a885", "#a98767", "#8b6e57"] as const;
const walnut = ["#826958", "#645044", "#504039"] as const;
const trim = ["#e3d3be", "#bdab93", "#a3917f"] as const;
const linen = ["#f7f4ec", "#dbdcd6", "#c0c9c4"] as const;
const pillow = ["#fffdf6", "#e5e3d9", "#cbd4d2"] as const;
const teal = ["#9ec2bd", "#729e9d", "#567f82"] as const;
const navy = ["#557582", "#49636e", "#344e5a"] as const;
const glazing = ["#c7e7ed", "#8dbfce", "#6597a9"] as const;
const sky = ["#bedde8", "#a8cfdf", "#8cb6cd"] as const;
const brass = ["#f4d791", "#c6a668", "#a18347"] as const;
const ceramic = ["#ecf2ef", "#c4d3d3", "#a7b9bb"] as const;
const steel = ["#a5babc", "#849b9e", "#68838a"] as const;

const bed: FurnitureAsset = {
  w: 2.45,
  d: 3.1,
  parts: [
    slab(0.04, 0, 2.37, 0.19, 0, 49, walnut),
    slab(0.14, 0.16, 2.17, 0.09, 14, 26, teal),
    slab(0.1, 0.2, 2.25, 2.83, 1, 11, oak),
    slab(0.08, 0.27, 2.29, 2.71, 12, 9, linen),
    slab(0.27, 0.45, 0.86, 0.51, 21, 7, pillow),
    slab(1.33, 0.45, 0.86, 0.51, 21, 7, pillow),
    slab(0.078, 1.13, 2.29, 1.85, 20, 4, teal),
    slab(0.068, 2.52, 2.31, 0.34, 22, 3, navy),
    slab(0.26, 1.19, 0.025, 1.29, 24, 0.5, linen),
    slab(2.17, 1.19, 0.025, 1.29, 24, 0.5, linen),
  ],
};

const wardrobe: FurnitureAsset = {
  w: 2.05,
  d: 2.1,
  parts: [
    slab(0, 0, 2.05, 2.06, 0, 62, walnut),
    slab(0.08, 0.06, 1.89, 1.98, 6, 57, oak),
    slab(0.03, 0.02, 1.99, 2.07, 62, 4, trim),
    slab(0.12, 2.035, 0.86, 0.052, 8, 50, trim),
    slab(1.054, 2.035, 0.87, 0.052, 8, 50, oak),
    slab(0.89, 2.075, 0.043, 0.021, 27, 11, brass),
    slab(1.12, 2.075, 0.043, 0.021, 27, 11, brass),
  ],
};

const windowAsset: FurnitureAsset = {
  w: 2.92,
  d: 1.1,
  parts: [
    slab(0.08, 0, 2.76, 0.14, 32, 49, navy),
    slab(0.17, 0.12, 2.58, 0.035, 36, 40, glazing),
    slab(0.17, 0.157, 2.58, 0.012, 61, 15, sky),
    ...[0.1, 1.44, 2.77].map((x) =>
      slab(x, 0.163, 0.048, 0.033, 34, 45, ceramic),
    ),
    slab(0.1, 0.155, 2.74, 0.038, 55, 2, steel),
    slab(0.02, 0.05, 2.88, 0.32, 31, 4, linen),
  ].map((part) => ({ ...part, z: part.z - 9 })),
};

const curtains: FurnitureAsset = {
  w: 1.15,
  d: 1.2,
  parts: [
    slab(0.03, 0.18, 1.1, 0.05, 80, 3, brass),
    ...[0.02, 0.16, 0.3, 0.45, 0.6, 0.76, 0.93].map((x, i) =>
      slab(
        x,
        0.22 + (i % 2) * 0.04,
        0.17,
        0.12,
        26 + i * 0.2,
        54,
        i % 2 ? navy : teal,
      ),
    ),
    slab(0.11, 0.35, 0.9, 0.045, 45, 2, brass),
  ],
};

const airConditioner: FurnitureAsset = {
  w: 1.23,
  d: 1.2,
  parts: [
    slab(0.03, 0, 1.16, 0.21, 86, 11, ceramic),
    slab(0.08, 0.17, 1.06, 0.1, 86, 3, navy),
    slab(0.97, 0.209, 0.08, 0.022, 92, 1.5, teal),
  ].map((part) => ({ ...part, z: part.z - 9 })),
};

const desk: FurnitureAsset = {
  w: 3.4,
  d: 1.08,
  parts: [
    ...[0.12, 2.35].flatMap((x) =>
      [0.13, 0.85].map((y) => slab(x, y, 0.09, 0.11, 0, 26, walnut)),
    ),
    slab(2.53, 0.08, 0.84, 0.91, 0, 29, oak),
    ...[7, 15, 23].map((z) => slab(2.58, 0.99, 0.71, 0.035, z, 1.3, trim)),
    slab(0.02, 0, 3.38, 1.08, 27, 5, oak),
    slab(0.36, 0.33, 0.85, 0.53, 32, 1.4, navy),
    slab(0.36, 0.31, 0.85, 0.07, 33, 20, navy),
    slab(0.43, 0.374, 0.71, 0.012, 37, 12, glazing),
    slab(1.63, 0.34, 0.56, 0.42, 32, 2, linen),
    slab(1.65, 0.38, 0.04, 0.35, 34, 0.7, brass),
  ],
};

const chair: FurnitureAsset = {
  w: 0.77,
  d: 0.64,
  parts: [
    ...[0.08, 0.61].flatMap((x) =>
      [0.07, 0.48].map((y) => slab(x, y, 0.08, 0.09, 0, 19, walnut)),
    ),
    slab(0.04, 0.04, 0.69, 0.55, 18, 3, oak),
    slab(0.07, 0.07, 0.63, 0.47, 21, 4, teal),
    slab(0.08, 0.49, 0.61, 0.1, 22, 21, oak),
    slab(0.11, 0.466, 0.55, 0.04, 28, 12, teal),
  ],
};

const lamp: FurnitureAsset = {
  w: 0.42,
  d: 0.26,
  parts: [
    slab(0.02, 0.015, 0.38, 0.23, 0, 4, oak),
    slab(0.17, 0.108, 0.08, 0.055, 4, 37, brass),
    slab(-0.08, -0.095, 0.58, 0.45, 39, 7, brass),
    slab(-0.04, -0.064, 0.5, 0.39, 46, 10, linen),
    slab(0.03, -0.01, 0.36, 0.28, 56, 2, trim),
  ],
};

const vanity: FurnitureAsset = {
  w: 2.1,
  d: 0.9,
  parts: [
    slab(0, 0.08, 2.06, 0.78, 0, 26, oak),
    slab(0.12, 0.82, 1.82, 0.056, 7, 15, trim),
    slab(0.33, 0.865, 0.26, 0.02, 17, 2, brass),
    slab(1.49, 0.865, 0.26, 0.02, 17, 2, brass),
    slab(0, 0, 2.1, 0.9, 26, 5, ceramic),
    slab(0.45, 0.19, 1.15, 0.49, 31, 3, linen),
    slab(0.57, 0.276, 0.91, 0.31, 33.5, 0.7, steel),
    slab(0.87, 0.125, 0.12, 0.08, 31, 11, brass),
    slab(0.87, 0.125, 0.12, 0.22, 40, 3, brass),
    slab(0.26, 0.015, 1.59, 0.11, 42, 34, oak),
    slab(0.31, 0.119, 1.49, 0.022, 44, 30, glazing),
  ],
};

const doorway: FurnitureAsset = {
  w: 2.14,
  d: 0.56,
  parts: [
    slab(0.025, 0, 2.09, 0.54, 0, 3, trim),
    slab(0.02, 0.06, 0.16, 0.43, 3, 74, walnut),
    slab(1.96, 0.06, 0.16, 0.43, 3, 74, walnut),
    slab(0.02, 0.06, 2.1, 0.43, 77, 7, trim),
    slab(1.76, 0.11, 0.12, 0.39, 4, 64, oak),
    slab(1.67, 0.24, 0.08, 0.19, 37, 3, brass),
  ],
};

// Lobby entrance: rotate the matching wooden doorway into the west wall.
// Its wider nominal x footprint puts the visible rear edge at x=0 when
// the gameplay portal is anchored at x=.55. It has no collision or shadow.
const lobbyDoor: FurnitureAsset = {
  w: 1.1,
  d: doorway.w,
  parts: doorway.parts.map((part) =>
    slab(
      part.y,
      part.x,
      part.d,
      part.w,
      part.z > 70 ? part.z - 3 : part.z,
      part.h,
      [part.paint[0], part.paint[2], part.paint[1]],
    ),
  ),
};

const shower: FurnitureAsset = {
  w: 0.96,
  d: 1.04,
  parts: [
    // Rear glazed tile and a stepped shower tray, open to the aisle.
    slab(0.06, 0.025, 0.84, 0.055, 2, 61, glazing),
    slab(0, 0, 0.96, 1.04, 0, 4, ceramic),
    slab(0.1, 0.11, 0.76, 0.81, 4, 1, sky),
    slab(0.43, 0.69, 0.13, 0.13, 5, 0.7, navy),
    slab(0.04, 0.08, 0.05, 0.85, 4, 35, glazing),
    slab(0.06, 0.045, 0.05, 0.055, 4, 61, steel),
    slab(0.85, 0.045, 0.05, 0.055, 4, 61, steel),
    slab(0.095, 0.05, 0.755, 0.045, 63, 2, steel),
    // The metal riser and overhead head make the fixture legible from above.
    slab(0.53, 0.112, 0.065, 0.075, 16, 56, steel),
    slab(0.53, 0.135, 0.065, 0.32, 70, 3, steel),
    slab(0.42, 0.42, 0.28, 0.21, 66, 6, ceramic),
    slab(0.47, 0.475, 0.17, 0.11, 65, 1, navy),
    slab(0.44, 0.143, 0.22, 0.09, 19, 3, brass),
    slab(0.04, 0.93, 0.875, 0.085, 4, 3, ceramic),
  ],
};

const toilet: FurnitureAsset = {
  w: 0.68,
  d: 0.84,
  parts: [
    // Cistern first, then the stepped bowl and a contrasting recessed seat.
    slab(0.035, 0.013, 0.63, 0.28, 3, 26, ceramic),
    slab(0.017, 0.01, 0.66, 0.29, 29, 3, pillow),
    slab(0.41, 0.077, 0.13, 0.085, 32, 1.1, steel),
    slab(0.18, 0.23, 0.34, 0.53, 0, 10, ceramic),
    slab(0.06, 0.24, 0.58, 0.49, 10, 6, ceramic),
    slab(0.13, 0.71, 0.44, 0.1, 10, 6, ceramic),
    slab(0.08, 0.3, 0.54, 0.43, 16, 2, pillow),
    slab(0.14, 0.71, 0.42, 0.08, 16, 2, pillow),
    slab(0.2, 0.39, 0.3, 0.29, 18, 0.6, navy),
    slab(0.235, 0.43, 0.23, 0.21, 18.6, 0.45, glazing),
  ],
};

const bathroomScreen: FurnitureAsset = {
  w: 0.2,
  d: 0.88,
  parts: [
    slab(0.01, 0, 0.18, 0.88, 0, 25, ceramic),
    slab(0.035, 0.04, 0.13, 0.8, 25, 3, trim),
  ],
};

export const hotelGuestRoomAssets: Readonly<Record<string, FurnitureAsset>> = {
  "guest-room-bed": bed,
  "guest-room-wardrobe": wardrobe,
  "guest-room-window": windowAsset,
  "guest-room-desk": desk,
  "guest-room-chair": chair,
  "guest-room-lamp": lamp,
  "guest-room-curtains": curtains,
  "guest-room-air-conditioner": airConditioner,
  "guest-room-vanity": vanity,
  "guest-room-shower": shower,
  "guest-room-toilet": toilet,
  "leave-guest-room": doorway,
  "to-guest-room": lobbyDoor,
  "guest-room-bath-screen": bathroomScreen,
};

export const hotelGuestRoomProp = (id: string) =>
  Object.hasOwn(hotelGuestRoomAssets, id)
    ? hotelGuestRoomAssets[id]
    : undefined;

export const hotelGuestRoomFurniture = createFurnitureRenderer(
  "hotel-room-furniture-v1:",
  hotelGuestRoomAssets,
  0x62717c,
);

const grounded = [
  "guest-room-bed",
  "guest-room-wardrobe",
  "guest-room-desk",
  "guest-room-chair",
  "guest-room-lamp",
  "guest-room-vanity",
  "guest-room-shower",
  "guest-room-toilet",
  "guest-room-bath-screen",
];
export const hotelGuestRoomGrounded = (id: string) => grounded.includes(id);
export const hotelGuestRoomPaintHeight = (id: string) =>
  Math.max(
    0,
    ...(hotelGuestRoomProp(id)?.parts.map(({ z, h }) => z + h) ?? []),
  );

export const hotelGuestBathroomTiles = {
  left: 0,
  top: 5.35,
  size: 0.54,
  columns: 5,
  rows: 5,
} as const;

export const hotelGuestRoomThreshold = {
  x: 4.8,
  y: 8.05,
  left: 3.65,
  right: 5.95,
  back: 7.76,
  front: 8.55,
} as const;

const approaches: Readonly<Record<string, Point>> = {
  "guest-room-bed": { x: 3.3, y: 2.15 },
  "guest-room-wardrobe": { x: 8.35, y: 2.7 },
  "guest-room-window": { x: 4.9, y: 1.42 },
  "guest-room-desk": { x: 6.12, y: 4.02 },
  "guest-room-chair": { x: 7.4, y: 5.92 },
  "guest-room-lamp": { x: 1.68, y: 3.72 },
  "guest-room-curtains": { x: 6.02, y: 1.4 },
  "guest-room-air-conditioner": { x: 6.88, y: 1.48 },
  "guest-room-vanity": { x: 1.55, y: 6.1 },
  "guest-room-shower": { x: 1.33, y: 5.78 },
  "guest-room-toilet": { x: 1.54, y: 5.86 },
  "leave-guest-room": { x: 4.8, y: 7.64 },
};
export function hotelGuestRoomApproach(id: string): Point | undefined {
  const at = Object.hasOwn(approaches, id) ? approaches[id] : undefined;
  return at ? { ...at } : undefined;
}

export function hotelGuestRoom(world: World): World {
  if (world.id !== "hotel-guest-room") return world;
  const screen: Entity = {
    id: "guest-room-bath-screen",
    kind: "building",
    x: 2.68,
    y: 7.57,
  };
  const sizes = Object.fromEntries(
    grounded.map((id) => [id, hotelGuestRoomFurniture.size(id)!]),
  );
  const room = spatialNavigation(
    {
      ...world,
      entities: world.entities.some(({ id }) => id === screen.id)
        ? world.entities
        : [...world.entities, screen],
    },
    [
      { left: 0.28, top: 0.28, right: 9.72, bottom: hotelGuestRoomThreshold.y },
      {
        left: hotelGuestRoomThreshold.left,
        right: hotelGuestRoomThreshold.right,
        top: hotelGuestRoomThreshold.back,
        bottom: hotelGuestRoomThreshold.front,
      },
    ],
    sizes,
  );
  // Core object radius is otherwise treated as a blocker. Wall-mounted
  // art gets a footprint behind the walkable surface, not under its label.
  const footprints = { ...room.navigation!.footprints };
  for (const id of [
    "guest-room-window",
    "guest-room-curtains",
    "guest-room-air-conditioner",
  ]) {
    const entity = room.entities.find((item) => item.id === id)!;
    const half = hotelGuestRoomProp(id)!.w / 2;
    footprints[id] = {
      left: entity.x - half,
      right: entity.x + half,
      top: -0.2,
      bottom: 0,
    };
  }
  return {
    ...room,
    navigation: {
      ...room.navigation!,
      footprints,
      approaches: { ...room.navigation!.approaches, ...approaches },
    },
  };
}

export function paintHotelGuestRoom(
  scene: Phaser.Scene,
  world: World,
  cartoon = false,
) {
  paintInteriorShell(
    scene,
    world,
    hotelGuestRoomThreshold,
    cartoon ? [0xe8d5b8, 0xf1e4cd] : [0xdacdbb, 0xe6dcca],
    cartoon
      ? {
          grout: 0x9b856a,
          rear: 0xc7d7c8,
          side: 0xe4dfce,
          edge: 0x729283,
          threshold: 0xccba9e,
          trim: 0xa7bba7,
          kick: 0x728c7d,
          cap: 0xe3eadc,
        }
      : {
          grout: 0x988973,
          rear: 0xc3cfd0,
          side: 0xc4d3d8,
          edge: 0x748b93,
          threshold: 0xaca48e,
          trim: 0xbdc6bd,
          kick: 0x667a7e,
          cap: 0xdce4de,
        },
  );
  const lift = ({ x, y }: Point, height: number) => ({ x, y: y - height });
  const facade = scene.add.graphics().setDepth(-17);
  const wall = (from: Point, to: Point, height: number, color: number) => {
    const a = layerProject(from);
    const b = layerProject(to);
    facade
      .fillStyle(color)
      .fillPoints([a, b, lift(b, height), lift(a, height)], true)
      .lineStyle(1.3, 0x849da0)
      .lineBetween(a.x, a.y - height, b.x, b.y - height)
      .lineStyle(2.2, 0xb1c1b7)
      .lineBetween(a.x, a.y - 7, b.x, b.y - 7);
  };
  // Raised back and a low east cutaway: wall fixtures and built-in worktop
  // follow the same floor axes; the player stays visible along the open side.
  wall({ x: 0, y: 0 }, { x: 10, y: 0 }, 106, cartoon ? 0xd9e4d1 : 0xd1dedd);
  wall({ x: 10, y: 0 }, { x: 10, y: 5.4 }, 46, cartoon ? 0xd5d7c8 : 0xc1d1d2);
  const surfaces = scene.add.graphics().setDepth(-21);
  const zone = (
    x: number,
    y: number,
    w: number,
    d: number,
    color: number,
    border: number,
    alpha = 1,
  ) => {
    const corners = [
      { x, y },
      { x: x + w, y },
      { x: x + w, y: y + d },
      { x, y: y + d },
    ].map(layerProject);
    surfaces
      .fillStyle(color, alpha)
      .fillPoints(corners, true)
      .lineStyle(0.65, border, alpha * 0.75)
      .strokePoints(corners, true);
  };
  // Warm quiet carpet beside the bed; square ceramic tiles delineate the
  // wash area without adding an invisible wall through the walkway.
  zone(0.52, 0.42, 3.08, 3.54, cartoon ? 0x99b0a4 : 0xa2b8b0, 0x819f98, 0.9);
  zone(0.6, 0.52, 2.92, 3.34, 0xb8ccc0, 0x91a7a0, 0.63);
  const bath = hotelGuestBathroomTiles;
  for (let row = 0; row < bath.rows; row++)
    for (let col = 0; col < bath.columns; col++)
      zone(
        bath.left + col * bath.size,
        bath.top + row * bath.size,
        bath.size,
        bath.size,
        (row + col) % 2 ? 0xc2d3d2 : 0xd8e1de,
        0xa2b9b8,
      );
  zone(6.37, 3.24, 3.63, 2.8, cartoon ? 0xba9d7c : 0xc5cbbb, 0xa3aa9e, 0.58);
  if (cartoon) {
    // A muted daylight patch cast into the room by the existing rear window:
    // it paints below objects and has no hit target or pathfinding state.
    zone(3.8, 0.35, 2.8, 3.62, 0xffecbb, 0xfff0c8, 0.21);
    zone(4.1, 0.45, 2.2, 3.32, 0xffecbb, 0xfff0c8, 0.1);
  }
  zone(0.02, 8.17, 3.58, 0.83, 0xa0afb3, 0x869da3, 0.88);
  zone(5.96, 8.17, 4.03, 0.83, 0xa0afb3, 0x869da3, 0.88);
  zone(3.65, 8.16, 2.3, 0.39, 0xaaa69a, 0x898b84, 0.68);
}
