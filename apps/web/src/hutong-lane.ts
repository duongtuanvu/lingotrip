import type Phaser from "phaser";
import type { Point, World } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";
import { spatialNavigation } from "./market-navigation.ts";
import {
  createFurnitureRenderer,
  slab,
  type FurnitureAsset,
} from "./projected-furniture.ts";

const brick = ["#c8bfb3", "#ab9e93", "#897d74"] as const;
const stone = ["#dad8cc", "#b6b8ae", "#949f99"] as const;
const dark = ["#637780", "#485f68", "#3b515b"] as const;
const teal = ["#83bdb7", "#569899", "#477e83"] as const;
const glass = ["#bce5e1", "#8dbdbd", "#679b9f"] as const;
const wood = ["#bb8e69", "#9e6c4e", "#795741"] as const;
const cream = ["#f2e6cb", "#d8c29f", "#b8a487"] as const;
const leaf = ["#a7b871", "#7d9856", "#608451"] as const;
const pink = ["#e0b1a0", "#bd8b82", "#9a8070"] as const;
const amber = ["#f9d38d", "#d6a66c", "#b58c61"] as const;

function facade(
  w: number,
  d: number,
  windows: number,
  shop = false,
): FurnitureAsset {
  const tint = shop ? stone : brick;
  return {
    w,
    d,
    parts: [
      slab(0, 0, w, d, 0, 62, tint),
      slab(0, 0, w, d, 62, 4, dark),
      slab(0, 0, w, d, 66, 3, tint),
      slab(0, d - 0.045, w, 0.07, 0, 6, dark),
      ...Array.from({ length: windows }, (_, i) => {
        const x = 0.28 + i * ((w - 0.3) / windows),
          width = (w - 0.65) / windows;
        return [
          slab(x, d - 0.035, width, 0.047, 35, 25, dark),
          slab(x + 0.052, d - 0.028, width - 0.104, 0.06, 37, 21, glass),
          slab(x + width / 2 - 0.023, d + 0.022, 0.046, 0.012, 38, 19, teal),
          slab(x, d + 0.005, width, 0.097, 35, 2, stone),
        ];
      }).flat(),
      ...(shop
        ? [
            slab(0.16, d - 0.03, w - 0.32, 0.045, 24, 10, dark),
            slab(0.29, d + 0.021, w - 0.58, 0.028, 27, 4, amber),
            slab(0.22, d - 0.012, w - 0.46, 0.25, 32, 3, teal),
          ]
        : [
            slab(0.45, d - 0.035, 0.78, 0.06, 0, 26, wood),
            slab(0.52, d + 0.02, 0.65, 0.028, 1, 24, dark),
            slab(0.98, d + 0.045, 0.045, 0.018, 10, 2, amber),
          ]),
    ],
  };
}

const pot: FurnitureAsset = {
  w: 0.72,
  d: 0.68,
  parts: [
    slab(0.06, 0.06, 0.6, 0.56, 0, 14, pink),
    slab(0, 0, 0.72, 0.68, 14, 3, brick),
    slab(0.08, 0.08, 0.56, 0.52, 17, 2, wood),
    slab(0.26, 0.21, 0.2, 0.24, 19, 6, wood),
    slab(0.12, 0.14, 0.46, 0.42, 22, 12, leaf),
    slab(0.24, 0.22, 0.32, 0.28, 34, 6, leaf),
  ],
};
const display = (
  style: "tile" | "plan" | "room" | "bed" | "wood" | "light",
): FurnitureAsset => ({
  w: 1.16,
  d: 0.73,
  parts: [
    ...[0.03, 0.99].flatMap((x) => [
      slab(x, 0.08, 0.13, 0.12, 0, 17, wood),
      slab(x, 0.56, 0.13, 0.12, 0, 17, wood),
    ]),
    slab(0, 0, 1.16, 0.73, 17, 4, wood),
    ...(style === "tile"
      ? [
          slab(0.14, 0.22, 0.24, 0.3, 21, 3, brick),
          slab(0.44, 0.22, 0.24, 0.3, 21, 6, teal),
          slab(0.74, 0.22, 0.24, 0.3, 21, 4, stone),
        ]
      : style === "plan" || style === "room"
        ? [
            slab(0.08, 0.07, 1, 0.59, 21, 3, cream),
            slab(0.1, 0.09, 0.93, 0.04, 24, 10, brick),
            slab(0.12, 0.09, 0.04, 0.54, 24, 10, brick),
            slab(0.62, 0.09, 0.04, 0.48, 24, 8, brick),
            slab(0.24, 0.34, 0.29, 0.17, 24, 5, pink),
            slab(0.73, 0.21, 0.25, 0.26, 24, 6, teal),
          ]
        : style === "bed"
          ? [
              slab(0.23, 0.08, 0.68, 0.13, 21, 17, wood),
              slab(0.25, 0.18, 0.64, 0.48, 21, 6, pink),
              slab(0.31, 0.2, 0.52, 0.17, 27, 3, cream),
              slab(0.25, 0.37, 0.64, 0.24, 27, 3, teal),
            ]
          : style === "light"
            ? [
                slab(0.19, 0.32, 0.27, 0.32, 21, 2, dark),
                slab(0.28, 0.43, 0.07, 0.07, 23, 13, wood),
                slab(0.15, 0.3, 0.36, 0.35, 36, 9, amber),
                slab(0.71, 0.16, 0.28, 0.29, 21, 5, cream),
                slab(0.77, 0.22, 0.16, 0.17, 26, 12, amber),
              ]
            : [
                slab(0.13, 0.2, 0.33, 0.37, 21, 11, wood),
                slab(0.64, 0.15, 0.33, 0.44, 21, 4, teal),
                slab(0.65, 0.17, 0.32, 0.07, 25, 13, wood),
              ]),
  ],
});
const sign = (
  tint: typeof teal | typeof amber | typeof cream,
  post = true,
): FurnitureAsset => ({
  w: 0.68,
  d: 0.31,
  parts: [
    ...(post
      ? [slab(0.28, 0.1, 0.11, 0.12, 0, 29, dark)]
      : [
          slab(0.11, 0.045, 0.46, 0.225, 0, 3, stone),
          slab(0.25, 0.1, 0.18, 0.12, 3, 16, dark),
        ]),
    slab(0, 0.05, 0.68, 0.105, post ? 26 : 15, 13, tint),
    slab(0.089, 0.16, 0.48, 0.014, post ? 32 : 19, 2, dark),
    slab(0.14, 0.166, 0.32, 0.019, post ? 28 : 16, 1, dark),
  ],
});
const assets: Record<string, FurnitureAsset> = {
  dine: {
    w: 1.28,
    d: 0.23,
    parts: [
      slab(0, 0.03, 1.28, 0.18, 0, 3, stone),
      slab(0.01, 0.04, 1.26, 0.085, 3, 27, dark),
      slab(0.07, 0.132, 0.51, 0.027, 5, 22, glass),
      slab(0.7, 0.132, 0.51, 0.027, 5, 22, glass),
      slab(0.53, 0.162, 0.036, 0.016, 13, 5, amber),
      slab(0.715, 0.162, 0.036, 0.016, 13, 5, amber),
      slab(0.02, 0.12, 1.25, 0.085, 29, 3, teal),
    ],
  },
  court: facade(3.28, 1.7, 3),
  "hutong-home": facade(2.55, 1.7, 2),
  "hutong-restaurant-front": facade(3.42, 1.8, 2, true),
  "tree-yard": {
    w: 1,
    d: 0.83,
    parts: [
      slab(0.27, 0.16, 0.47, 0.42, 0, 29, wood),
      slab(0.13, 0.09, 0.7, 0.64, 28, 12, leaf),
      slab(0.03, 0, 0.72, 0.67, 35, 13, leaf),
      slab(0.24, 0.2, 0.75, 0.62, 40, 12, leaf),
    ],
  },
  "wood-rail": {
    w: 1.37,
    d: 0.23,
    parts: [
      ...[0.045, 0.63, 1.17].map((x) => slab(x, 0.05, 0.12, 0.13, 0, 23, wood)),
      slab(0, 0.073, 1.37, 0.07, 10, 4, wood),
      slab(0, 0.073, 1.37, 0.084, 19, 4, wood),
    ],
  },
  "yard-sign": sign(teal),
  "courtyard-sign": sign(cream, false),
  "neighborhood-board": sign(cream),
  "welcome-card": sign(amber, false),
  "house-number": {
    w: 0.66,
    d: 0.24,
    parts: [
      slab(0.23, 0.06, 0.24, 0.18, 0, 35, brick),
      slab(0, 0, 0.65, 0.12, 28, 13, teal),
      slab(0.12, 0.125, 0.36, 0.01, 34, 2, cream),
      slab(0.39, 0.125, 0.16, 0.018, 19, 7, dark),
      slab(0.43, 0.148, 0.08, 0.017, 21, 3, amber),
    ],
  },
  "daily-clock": {
    w: 0.56,
    d: 0.29,
    parts: [
      slab(0.23, 0.1, 0.1, 0.11, 0, 30, dark),
      slab(0.07, 0, 0.42, 0.17, 29, 26, stone),
      slab(0.14, 0.175, 0.28, 0.018, 33, 18, cream),
      slab(0.275, 0.198, 0.027, 0.01, 39, 10, dark),
      slab(0.29, 0.198, 0.096, 0.01, 39, 2, dark),
    ],
  },
  "garden-pot": pot,
  "hutong-entry-planter": pot,
  "architecture-sample": display("tile"),
  "house-plan": display("plan"),
  "room-model": display("room"),
  "bedroom-model": display("bed"),
  "furniture-table": display("wood"),
  "light-display": display("light"),
  "return-street": {
    w: 1.7,
    d: 0.56,
    parts: [
      slab(0, 0, 1.7, 0.56, 0, 4, stone),
      slab(0, 0, 0.23, 0.56, 4, 25, brick),
      slab(1.47, 0, 0.23, 0.56, 4, 25, brick),
      slab(-0.045, 0, 0.31, 0.56, 29, 3, stone),
      slab(1.435, 0, 0.31, 0.56, 29, 3, stone),
    ],
  },
  marketside: {
    w: 1.74,
    d: 0.53,
    parts: [
      slab(0, 0, 1.74, 0.53, 0, 4, stone),
      slab(0.025, 0.05, 0.15, 0.43, 4, 41, wood),
      slab(1.57, 0.05, 0.15, 0.43, 4, 41, wood),
      slab(0, 0.005, 1.74, 0.51, 45, 5, teal),
      slab(0.37, 0.54, 1.01, 0.033, 36, 9, dark),
      slab(0.5, 0.58, 0.72, 0.02, 39, 3, amber),
    ],
  },
};

export const hutongFurniture = createFurnitureRenderer(
  "hutong-lane-v1-",
  assets,
  0x54504d,
);
export const usesLayeredHutong = (id: string, query: string) =>
  id === "hutong" && new URLSearchParams(query).get("hutong") === "layered";

const points: Record<string, Point> = {
  court: { x: 2.08, y: 2.1 },
  "hutong-home": { x: 5.43, y: 2.1 },
  "hutong-restaurant-front": { x: 9.67, y: 2.93 },
  dine: { x: 9.57, y: 3.9 },
  chen: { x: 4.1, y: 5.3 },
  "tree-yard": { x: 2.04, y: 5.26 },
  "wood-rail": { x: 2.09, y: 6.1 },
  "yard-sign": { x: 3.05, y: 7.25 },
  "courtyard-sign": { x: 2.09, y: 3.28 },
  "neighborhood-board": { x: 4.7, y: 3.42 },
  "house-number": { x: 5.6, y: 3.08 },
  "architecture-sample": { x: 6.95, y: 4.0 },
  "welcome-card": { x: 11.44, y: 4.28 },
  "garden-pot": { x: 12.45, y: 5.38 },
  "daily-clock": { x: 11.6, y: 7 },
  "house-plan": { x: 2.08, y: 8.42 },
  "room-model": { x: 2.08, y: 9.44 },
  "furniture-table": { x: 11.15, y: 8.8 },
  "bedroom-model": { x: 2.08, y: 10.52 },
  "light-display": { x: 11.15, y: 9.91 },
  "return-street": { x: 3.3, y: 11.86 },
  marketside: { x: 10.54, y: 11.78 },
  "hutong-entry-planter": { x: 6.93, y: 10.73 },
};
export const hutongEntry = { x: 5.15, y: 8.15 };
const arrivals: Record<string, Point> = {
  dongcheng: { x: 3.3, y: 10.95 },
  restaurant: { x: 9.57, y: 4.94 },
  market: { x: 10.54, y: 10.83 },
};

export function hutongArrival(from: string, to: string, query: string) {
  return usesLayeredHutong(to, query) ? arrivals[from] : undefined;
}

export function hutongLane(base: World): World {
  const entities = [
    ...base.entities.map((e) => ({ ...e, ...points[e.id] })),
    ...["hutong-home", "hutong-restaurant-front", "hutong-entry-planter"].map(
      (id) => ({ id, kind: "building" as const, ...points[id] }),
    ),
  ];
  return spatialNavigation(
    { ...base, entities, spawn: hutongEntry },
    [{ left: 0.48, top: 1.45, right: 13.5, bottom: 12.4 }],
    Object.fromEntries(
      entities.flatMap((e) => {
        const size = hutongFurniture.size(e.id);
        return size && e.kind !== "portal" ? [[e.id, size] as const] : [];
      }),
    ),
  );
}

export function paintHutongLane(scene: Phaser.Scene, world: World) {
  const floor = scene.add.graphics().setDepth(-22);
  const patch = (
    x: number,
    y: number,
    w: number,
    h: number,
    color: number,
    line?: number,
  ) => {
    const p = [
      { x, y },
      { x: x + w, y },
      { x: x + w, y: y + h },
      { x, y: y + h },
    ].map(layerProject);
    floor.fillStyle(color).fillPoints(p, true);
    if (line) floor.lineStyle(0.75, line, 0.38).strokePoints(p, true);
  };
  patch(0, 0, world.width, world.height, 0x97a5a0);
  for (let x = 0; x < world.width; x++)
    for (let y = 0; y < world.height; y++)
      patch(x, y, 1, 1, (x + y) % 2 ? 0xd8d5ca : 0xe0ddd3, 0xa29e91);
  patch(3.12, 6.52, 8.27, 1.53, 0xa69f93, 0x8b8378);
  patch(4.09, 7.87, 5.88, 4.52, 0xb4afa2, 0x858779);
  for (let x = 3.3; x < 11.14; x += 0.75) patch(x, 6.56, 0.55, 0.047, 0xdad5c6);
  for (let y = 8.02; y < 12.18; y += 0.49)
    patch(4.34, y, 5.29, 0.029, 0xcac5b8);
  patch(1.49, 8.0, 1.2, 3.02, 0xc7c5b3, 0x9fa693);
  patch(10.52, 8.33, 1.27, 2.05, 0xc7c5b3, 0x9fa693);
  patch(8.06, 3.55, 3.18, 1.1, 0xb7c7bf, 0x97aaa2);
  patch(0.02, 0.08, 0.34, 12.8, 0x9daf98);
  patch(13.6, 0.08, 0.34, 12.8, 0x9daf98);
}
