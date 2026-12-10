import { useCartoonArt } from "./visual-defaults.ts";
import type Phaser from "phaser";
import type { Point, World } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";
import { londonTubeCartoonAssets } from "./london-tube-cartoon-assets.ts";
import { spatialNavigation } from "./market-navigation.ts";
import {
  createFurnitureRenderer,
  slab,
  type FurnitureAsset,
} from "./projected-furniture.ts";

const brick = ["#b87c6c", "#8b584f", "#6a443c"] as const;
const ivory = ["#f2e6d8", "#cebfae", "#a89989"] as const;
const red = ["#d45f67", "#a62f3d", "#742d3c"] as const;
const navy = ["#637990", "#425673", "#283b58"] as const;
const glass = ["#b1d8db", "#65939f", "#4a7181"] as const;
const gold = ["#efda9d", "#caa85a", "#a08143"] as const;

const car: FurnitureAsset = {
  w: 3.65,
  d: 1.21,
  parts: [
    slab(0.08, 0.06, 3.49, 1.09, 0, 7, navy),
    slab(0, 0, 3.65, 1.21, 7, 43, ivory),
    slab(0.06, 1.185, 3.53, 0.04, 8, 8, navy),
    slab(0.02, 1.18, 3.61, 0.04, 16, 7, red),
    ...[0.23, 1.4, 2.95].map((x) => slab(x, 1.203, 0.52, 0.04, 30, 14, glass)),
    slab(2.26, 1.202, 0.51, 0.039, 10, 39, red),
    slab(2.36, 1.236, 0.32, 0.016, 31, 11, glass),
    slab(0.1, 0.08, 3.45, 1.05, 50, 6, ivory),
  ],
};
const assets: Record<string, FurnitureAsset> = {
  "tube-car-west": car,
  "tube-car-east": car,
  "tube-bench": {
    w: 1.7,
    d: 0.68,
    parts: [
      slab(0.06, 0.08, 1.58, 0.53, 0, 8, navy),
      slab(0, 0, 1.7, 0.68, 8, 9, ivory),
      slab(0, 0, 1.7, 0.17, 17, 18, brick),
      ...[0.45, 1.2].map((x) => slab(x, 0.25, 0.08, 0.43, 17, 5, navy)),
    ],
  },
  "ticket-kiosk": {
    w: 0.72,
    d: 0.72,
    parts: [
      slab(0.05, 0.05, 0.62, 0.62, 0, 5, navy),
      slab(0, 0, 0.72, 0.72, 5, 42, navy),
      slab(0.11, 0.698, 0.5, 0.034, 27, 15, glass),
      slab(0.15, 0.726, 0.38, 0.012, 17, 3, ivory),
      slab(0.33, 0.726, 0.17, 0.012, 10, 3, gold),
    ],
  },
  "way-out": {
    w: 0.85,
    d: 0.5,
    parts: [
      slab(0.17, 0.1, 0.43, 0.29, 0, 7, navy),
      slab(0.34, 0.18, 0.11, 0.11, 7, 29, navy),
      slab(0, 0.15, 0.85, 0.17, 35, 17, navy),
      slab(0.1, 0.318, 0.62, 0.014, 42, 3, ivory),
    ],
  },
  "to-cafe": {
    w: 1.7,
    d: 0.64,
    parts: [
      slab(0, 0, 0.24, 0.64, 0, 62, brick),
      slab(1.46, 0, 0.24, 0.64, 0, 62, brick),
      slab(0, 0, 1.7, 0.64, 62, 9, ivory),
      slab(0.23, 0.601, 1.24, 0.05, 56, 8, navy),
      slab(0.36, 0.646, 0.88, 0.015, 59, 2, ivory),
    ],
  },
  "tube-barrier": {
    w: 1.35,
    d: 0.53,
    parts: [
      ...[0, 1.02].flatMap((x) => [
        slab(x, 0, 0.33, 0.53, 0, 26, navy),
        slab(x + 0.04, 0.04, 0.25, 0.35, 26, 3, red),
      ]),
      slab(0.33, 0.18, 0.69, 0.095, 12, 8, glass),
    ],
  },
};
const standardFurniture = createFurnitureRenderer(
  "london-tube-geo-v1-",
  assets,
  0x635851,
);
export const usesLayeredLondonTube = (id: string, query: string) =>
  id === "london-tube" &&
  new URLSearchParams(query).get("londonTube") !== "legacy";

export function usesLondonTubeCartoon(id: string, search: string) {
  if (!usesLayeredLondonTube(id, search)) return false;
  const params = new URLSearchParams(search);
  const local = params.get("londonTubeArt");
  return local === "cartoon" || (local !== "original" && useCartoonArt(params));
}

const cartoonFurniture = createFurnitureRenderer(
  "london-tube-cartoon-v1-",
  londonTubeCartoonAssets,
  0x625648,
);
const cartoonScenes = new WeakSet<Phaser.Scene>();

export const londonTubeFurniture: typeof standardFurniture = {
  size: standardFurniture.size,
  image: (scene, id, at, lift) =>
    (cartoonScenes.has(scene)
      ? cartoonFurniture.image(scene, id, at, lift)
      : undefined) ?? standardFurniture.image(scene, id, at, lift),
  contact: (scene, id, at) => {
    if (cartoonScenes.has(scene) && cartoonFurniture.size(id)) {
      cartoonFurniture.contact(scene, id, at);
    } else {
      standardFurniture.contact(scene, id, at);
    }
  },
};

export function londonTubePlatform(base: World): World {
  const positions: Record<string, Point> = {
    ellie: { x: 7.4, y: 6.05 },
    "ticket-kiosk": { x: 0.78, y: 5.45 },
    "way-out": { x: 9.25, y: 7.37 },
    "to-cafe": { x: 3.1, y: 10.1 },
  };
  const entities = [
    ...base.entities.map((e) => ({ ...e, ...positions[e.id] })),
    { id: "tube-car-west", kind: "building" as const, x: 4.05, y: 1.79 },
    { id: "tube-car-east", kind: "building" as const, x: 7.74, y: 1.79 },
    { id: "tube-bench", kind: "building" as const, x: 8.7, y: 3.9 },
    { id: "tube-barrier", kind: "building" as const, x: 4.2, y: 6.9 },
  ];
  return spatialNavigation(
    { ...base, entities },
    [
      {
        left: 0.38,
        top: 3.45,
        right: base.width - 0.4,
        bottom: base.height - 0.42,
      },
    ],
    Object.fromEntries(
      entities.flatMap((e) => {
        const size = londonTubeFurniture.size(e.id);
        return size && e.kind !== "portal" ? [[e.id, size] as const] : [];
      }),
    ),
  );
}
export function paintLondonTube(
  scene: Phaser.Scene,
  w: World,
  search = globalThis.location?.search ?? "",
) {
  const cartoon = usesLondonTubeCartoon(w.id, search);
  if (cartoon) {
    cartoonScenes.add(scene);
    scene.game.canvas.dataset.londonTubeArt = "cartoon";
    scene.events.once("shutdown", () => {
      cartoonScenes.delete(scene);
      delete scene.game.canvas.dataset.londonTubeArt;
    });
  } else {
    cartoonScenes.delete(scene);
  }
  const floor = scene.add.graphics().setDepth(-22);
  const patch = (
    x: number,
    y: number,
    width: number,
    height: number,
    col: number,
    stroke?: number,
  ) => {
    const pts = [
      { x, y },
      { x: x + width, y },
      { x: x + width, y: y + height },
      { x, y: y + height },
    ].map(layerProject);
    floor.fillStyle(col).fillPoints(pts, true);
    if (stroke !== undefined)
      floor.lineStyle(0.6, stroke, 0.26).strokePoints(pts, true);
  };
  patch(0, 0, w.width, 3.45, cartoon ? 0x535867 : 0x40434e);
  if (cartoon) {
    patch(0, 0.8, w.width, 1.98, 0x363c49);
    patch(0, 3.14, w.width, 0.31, 0x4c4952);
  }
  for (let x = 0.23; x < w.width - 0.15; x += 0.5)
    patch(x, 0.89, 0.15, 1.86, cartoon ? 0x78727a : 0x62606a);
  patch(0, 1.04, w.width, 0.069, 0xa6a6ae);
  patch(0, 2.51, w.width, 0.069, 0xa6a6ae);
  for (let y = 3.45; y < w.height; y += 0.95)
    for (let x = 0; x < w.width; x++)
      patch(
        x,
        y,
        1,
        Math.min(0.95, w.height - y),
        cartoon
          ? [0xf1e6d2, 0xf3e7d4, 0xeee1cb, 0xf7ebda][
              ((x * 5) ^ (Math.round(y * 7) * 3)) & 3
            ]
          : (x + Math.floor(y)) % 2
            ? 0xe0d1c2
            : 0xece1d4,
        cartoon ? 0xb6a18e : 0x917c70,
      );
  patch(0, 3.45, w.width, 0.17, 0xc49a42);
  for (let x = 0.08; x < w.width - 0.07; x += 0.23)
    patch(x, 3.48, 0.035, 0.075, 0xffe1a0);
  patch(2.14, 8.85, 1.92, 1.62, cartoon ? 0xb0bfbc : 0xa9b5b6, 0x87949c);
  if (cartoon) {
    for (const x of [2.6, 7.0]) {
      const mark = layerProject({ x, y: 3.83 });
      scene.add
        .text(mark.x, mark.y, "MIND THE GAP", {
          fontFamily: "system-ui, sans-serif",
          fontSize: "10px",
          fontStyle: "bold",
          color: "#554858",
          letterSpacing: 1,
        })
        .setOrigin(0.5)
        .setRotation(Math.atan2(22, 31))
        .setDepth(-18);
    }
  }
  const wall = scene.add.graphics().setDepth(-17);
  const a = layerProject({ x: 0, y: 3.45 }),
    b = layerProject({ x: 0, y: w.height });
  const strip = (at: number, ht: number, color: number) => {
    wall.fillStyle(color).fillPoints(
      [
        { x: a.x, y: a.y - at },
        { x: b.x, y: b.y - at },
        { x: b.x, y: b.y - at - ht },
        { x: a.x, y: a.y - at - ht },
      ],
      true,
    );
  };
  strip(0, 44, cartoon ? 0xefe0c9 : 0xbf8f7e);
  if (cartoon) {
    strip(1, 9, 0xab6961);
    for (const h of [14, 21, 28, 35]) {
      strip(h, 0.65, 0xd1beab);
    }
    for (let y = 3.6; y < w.height; y += 0.48) {
      const tile = layerProject({ x: 0, y });
      wall
        .lineStyle(0.55, 0xcab59e, 0.85)
        .lineBetween(tile.x, tile.y - 11, tile.x, tile.y - 35);
    }
    strip(36, 5, 0xad5b61);
    strip(42, 2, 0x514557);
  } else {
    strip(36, 5, 0xe8ddd0);
    strip(42, 2, 0x3d5166);
  }
}
