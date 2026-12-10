import { useCartoonArt } from "./visual-defaults.ts";
import type Phaser from "phaser";
import type { Point, World } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";
import { stationCartoonAssets } from "./station-cartoon-assets.ts";
import { spatialNavigation } from "./market-navigation.ts";
import {
  createFurnitureRenderer,
  slab,
  type FurnitureAsset,
} from "./projected-furniture.ts";

const steel = ["#c4dae1", "#9cb9c5", "#758f9e"] as const;
const slate = ["#748fa0", "#527082", "#375868"] as const;
const glass = ["#abd7e0", "#60919e", "#426a7f"] as const;
const cloud = ["#f5f6e9", "#d0d8ce", "#a8b7b8"] as const;
const transit = ["#7ec7c2", "#438e93", "#326d77"] as const;
const gold = ["#f3d28a", "#dbac5e", "#b18949"] as const;
const red = ["#d89c89", "#ae625b", "#845053"] as const;

const carriage: FurnitureAsset = {
  w: 3.6,
  d: 1.27,
  parts: [
    slab(0.1, 0.05, 3.4, 1.17, 0, 7, slate),
    slab(0, 0, 3.6, 1.27, 7, 48, steel),
    slab(0.04, 1.245, 3.52, 0.035, 14, 4, transit),
    ...[0.23, 1.31, 2.68].map((x) =>
      slab(x, 1.267, 0.67, 0.045, 31, 14, glass),
    ),
    slab(2.13, 1.265, 0.46, 0.049, 20, 26, cloud),
    slab(2.24, 1.301, 0.22, 0.015, 32, 10, glass),
    slab(0.1, 0.09, 3.4, 1.1, 55, 5, cloud),
  ],
};
const sign = (
  paint: typeof slate | typeof transit | typeof red,
): FurnitureAsset => ({
  w: 0.7,
  d: 0.48,
  parts: [
    slab(0.18, 0.08, 0.34, 0.31, 0, 4, slate),
    slab(0.25, 0.14, 0.16, 0.1, 4, 24, steel),
    slab(0.01, 0.17, 0.68, 0.11, 28, 21, paint),
    slab(0.08, 0.28, 0.49, 0.015, 35, 2, cloud),
    slab(0.08, 0.28, 0.37, 0.015, 41, 2, cloud),
  ],
});
const ticket = (paint: typeof transit | typeof slate): FurnitureAsset => ({
  w: 0.64,
  d: 0.64,
  parts: [
    slab(0.04, 0.04, 0.56, 0.56, 0, 5, slate),
    slab(0, 0, 0.64, 0.64, 5, 40, paint),
    slab(0.075, 0.619, 0.49, 0.04, 24, 14, glass),
    slab(0.13, 0.651, 0.35, 0.02, 18, 3, gold),
    slab(0.29, 0.651, 0.16, 0.02, 10, 3, steel),
  ],
});
const turnstile: FurnitureAsset = {
  w: 1.55,
  d: 0.55,
  parts: [
    ...[0, 1.17].flatMap((x) => [
      slab(x, 0, 0.38, 0.55, 0, 26, steel),
      slab(x + 0.045, 0.1, 0.28, 0.22, 26, 4, transit),
    ]),
    slab(0.42, 0.23, 0.72, 0.085, 12, 7, glass),
  ],
};
const exit = (paint: typeof transit | typeof slate): FurnitureAsset => ({
  w: 1.6,
  d: 0.44,
  parts: [
    slab(0, 0, 0.21, 0.44, 0, 62, steel),
    slab(1.39, 0, 0.21, 0.44, 0, 62, steel),
    slab(0, 0, 1.6, 0.44, 62, 11, paint),
    slab(0.2, 0.43, 1.2, 0.017, 64, 5, cloud),
  ],
});
const assets: Record<string, FurnitureAsset> = {
  train: carriage,
  "station-car-west": carriage,
  "station-car-east": carriage,
  rail: {
    w: 1.4,
    d: 0.27,
    parts: [
      slab(0, 0.06, 1.4, 0.12, 0, 18, steel),
      slab(0, 0, 1.4, 0.27, 17, 4, glass),
    ],
  },
  "rail-2": {
    w: 1.4,
    d: 0.27,
    parts: [
      slab(0, 0.06, 1.4, 0.12, 0, 18, steel),
      slab(0, 0, 1.4, 0.27, 17, 4, glass),
    ],
  },
  "ticket-machine": ticket(transit),
  "ticket-control": ticket(transit),
  "connectivity-info": ticket(slate),
  "assistance-alarm": {
    w: 0.38,
    d: 0.45,
    parts: [
      slab(0.08, 0.05, 0.2, 0.35, 0, 34, steel),
      slab(0, 0.29, 0.38, 0.17, 28, 16, red),
      slab(0.1, 0.46, 0.16, 0.02, 32, 7, cloud),
    ],
  },
  "priority-seats": {
    w: 1.5,
    d: 0.55,
    parts: [
      slab(0, 0, 1.5, 0.55, 0, 8, slate),
      slab(0, 0.02, 1.5, 0.53, 8, 9, gold),
      slab(0, 0, 1.5, 0.14, 17, 16, gold),
    ],
  },
  "card-gate": turnstile,
  "staff-counter": {
    w: 1.42,
    d: 0.73,
    parts: [
      slab(0, 0, 1.42, 0.73, 0, 29, steel),
      slab(0, 0, 1.42, 0.73, 29, 5, cloud),
      slab(0.1, 0.69, 1.22, 0.04, 13, 4, transit),
    ],
  },
  "back-airport": exit(transit),
  "east-street": exit(slate),
  "metro-sign": sign(transit),
  "train-board": sign(slate),
  "platform-notice": sign(slate),
  "rail-network": sign(transit),
  "carriage-guide": sign(slate),
  "stair-sign": sign(slate),
  "escalator-way": sign(transit),
  "square-exit": sign(transit),
};
const standardFurniture = createFurnitureRenderer(
  "dongzhimen-geo-v1-",
  assets,
  0x425c68,
);

export const usesLayeredStation = (id: string, search: string) =>
  id === "dongzhimen" &&
  new URLSearchParams(search).get("station") !== "legacy";

export function usesStationCartoon(id: string, search: string) {
  if (!usesLayeredStation(id, search)) return false;
  const params = new URLSearchParams(search);
  const local = params.get("stationArt");
  return local === "cartoon" || (local !== "original" && useCartoonArt(params));
}

const cartoonFurniture = createFurnitureRenderer(
  "dongzhimen-cartoon-v1-",
  stationCartoonAssets,
  0x596964,
);

const cartoonScenes = new WeakSet<Phaser.Scene>();

export const stationFurniture: typeof standardFurniture = {
  // Invariant: rendering style never selects the navigation footprint.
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

export function stationPlatform(base: World): World {
  const coords: Record<string, Point> = {
    train: { x: 8, y: 1.76 },
    rail: { x: 2, y: 3.17 },
    "rail-2": { x: 14, y: 3.17 },
    he: { x: 10, y: 6.23 },
    "metro-sign": { x: 5.1, y: 3.68 },
    "train-board": { x: 7.46, y: 3.68 },
    "back-airport": { x: 2.14, y: 9.65 },
    "east-street": { x: 13.45, y: 9.65 },
    "card-gate": { x: 5.3, y: 7.35 },
    "platform-notice": { x: 10.4, y: 3.68 },
    "rail-network": { x: 6.47, y: 3.68 },
    "carriage-guide": { x: 11.35, y: 3.68 },
    "ticket-machine": { x: 2.13, y: 4.55 },
    "ticket-control": { x: 3.15, y: 4.55 },
    "priority-seats": { x: 9.21, y: 3.63 },
    "stair-sign": { x: 12.1, y: 3.69 },
    "staff-counter": { x: 10.1, y: 7.35 },
    "escalator-way": { x: 12.7, y: 6.8 },
    "square-exit": { x: 15.0, y: 8.55 },
    "connectivity-info": { x: 0.68, y: 5.5 },
    "assistance-alarm": { x: 15.25, y: 5.15 },
  };
  const entities = [
    ...base.entities.map((e) => ({ ...e, ...coords[e.id] })),
    { id: "station-car-west", kind: "building" as const, x: 4.36, y: 1.76 },
    { id: "station-car-east", kind: "building" as const, x: 11.64, y: 1.76 },
  ];
  return spatialNavigation(
    { ...base, entities },
    [
      {
        left: 0.42,
        top: 3.39,
        right: base.width - 0.42,
        bottom: base.height - 0.42,
      },
    ],
    Object.fromEntries(
      entities.flatMap((e) => {
        const size = stationFurniture.size(e.id);
        return size && e.kind !== "portal" ? [[e.id, size] as const] : [];
      }),
    ),
  );
}

export function paintStationPlatform(
  scene: Phaser.Scene,
  world: World,
  search = globalThis.location?.search ?? "",
) {
  const cartoon = usesStationCartoon(world.id, search);
  if (cartoon) {
    cartoonScenes.add(scene);
    scene.game.canvas.dataset.stationArt = "cartoon";
    scene.events.once("shutdown", () => {
      cartoonScenes.delete(scene);
      delete scene.game.canvas.dataset.stationArt;
    });
  } else {
    cartoonScenes.delete(scene);
  }
  const g = scene.add.graphics().setDepth(-20);
  const rect = (
    x: number,
    y: number,
    w: number,
    d: number,
    ink: number,
    stroke?: number,
  ) => {
    const p = [
      { x, y },
      { x: x + w, y },
      { x: x + w, y: y + d },
      { x, y: y + d },
    ].map(layerProject);
    g.fillStyle(ink).fillPoints(p, true);
    if (stroke !== undefined)
      g.lineStyle(0.65, stroke, 0.32).strokePoints(p, true);
  };
  rect(0, 0, world.width, 3.4, cartoon ? 0x41586a : 0x374d5a);
  for (let x = 0.2; x < world.width - 0.2; x += 0.46)
    rect(x, 0.84, 0.12, 1.82, cartoon ? 0x617382 : 0x5b6b6b);
  rect(0, 1.05, world.width, 0.056, 0xa1b3ba);
  rect(0, 2.43, world.width, 0.056, 0xa1b3ba);
  for (let y = 3.4; y < world.height; y += 0.86)
    for (let x = 0; x < world.width; x++)
      rect(
        x,
        y,
        1,
        Math.min(0.86, world.height - y),
        cartoon
          ? [0xf1e8d7, 0xeee2ce, 0xf5ecdd, 0xf0e5d2][
              ((x * 11) ^ (Math.round(y * 13) * 7)) & 3
            ]
          : (x + Math.round(y / 0.86)) % 2
            ? 0xd9e3e7
            : 0xe5ecee,
        cartoon ? 0xbaa993 : 0x7f969f,
      );
  rect(0, 3.4, world.width, 0.13, cartoon ? 0xd3a350 : 0xc59843);
  for (let x = 0.1; x < world.width - 0.05; x += 0.23)
    rect(x, 3.42, 0.035, 0.065, 0xffdf8a);
  if (cartoon) {
    // Color runs beneath characters and does not add or remove collision.
    rect(0, 3.56, world.width, 0.034, 0x80a6a5);
    rect(0.8, 8.75, world.width - 1.6, 0.11, 0xb8ccc3);
  }
  // Recessed passenger lanes link the two real exit frames; they aren't colliders.
  for (const x of [2.14, 13.45])
    rect(
      x - 0.84,
      8.93,
      1.68,
      1.57,
      cartoon ? 0xbbd6c8 : 0xa2bbbe,
      cartoon ? 0x89a79e : 0x718e98,
    );
}
