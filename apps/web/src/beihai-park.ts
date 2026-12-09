import type Phaser from "phaser";
import type { Point, World } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";
import { spatialNavigation } from "./market-navigation.ts";
import {
  createFurnitureRenderer,
  slab,
  type FurnitureAsset,
} from "./projected-furniture.ts";

const ivory = ["#f2eee0", "#d5d0bd", "#acb5a7"] as const;
const stone = ["#d1d7c6", "#a9baa9", "#879f93"] as const;
const navy = ["#6e8f88", "#496e6a", "#3e625e"] as const;
const leaf = ["#b6c784", "#88a76b", "#688d5a"] as const;
const teal = ["#a8cbc2", "#78a6a5", "#65878b"] as const;
const wood = ["#bc9670", "#9f7759", "#795c49"] as const;
const red = ["#b47c6b", "#98645b", "#7d5756"] as const;
const gold = ["#eac895", "#c9a67a", "#ac8968"] as const;
const tree: FurnitureAsset = {
  w: 1.14,
  d: 0.95,
  parts: [
    slab(0.42, 0.27, 0.27, 0.3, 0, 32, wood),
    slab(0.18, 0.16, 0.79, 0.65, 25, 11, leaf),
    slab(0.03, 0.13, 0.64, 0.62, 36, 13, leaf),
    slab(0.47, 0, 0.61, 0.7, 36, 12, leaf),
    slab(0.26, 0.26, 0.65, 0.66, 47, 9, leaf),
    slab(0.42, 0.38, 0.37, 0.4, 56, 6, leaf),
  ],
};
const sign = (
  tint: typeof teal | typeof ivory | typeof gold,
): FurnitureAsset => ({
  w: 0.78,
  d: 0.34,
  parts: [
    slab(0.25, 0.075, 0.27, 0.19, 0, 3, stone),
    slab(0.32, 0.11, 0.13, 0.13, 3, 26, navy),
    slab(0.035, 0.06, 0.7, 0.13, 24, 13, tint),
    slab(0.135, 0.193, 0.49, 0.01, 31, 2, navy),
    slab(0.16, 0.196, 0.33, 0.01, 27, 1, navy),
  ],
});
const rails = (span: number, side = false): FurnitureAsset => {
  const w = side ? 0.2 : span,
    d = side ? span : 0.2;
  return {
    w,
    d,
    parts: [
      ...Array.from({ length: Math.ceil(span / 0.72) + 1 }, (_, i) => {
        const x = ((span - 0.1) * i) / Math.ceil(span / 0.72);
        return side
          ? slab(0.035, x, 0.13, 0.095, 0, 14, ivory)
          : slab(x, 0.035, 0.095, 0.13, 0, 14, ivory);
      }),
      slab(0.015, 0.015, w - 0.03, d - 0.03, 5, 2, stone),
      slab(0, 0, w, d, 13, 3, ivory),
    ],
  };
};
const bench: FurnitureAsset = {
  w: 1.32,
  d: 0.6,
  parts: [
    slab(0.09, 0.12, 0.12, 0.37, 0, 16, navy),
    slab(1.13, 0.12, 0.12, 0.37, 0, 16, navy),
    slab(0, 0.23, 1.32, 0.35, 15, 4, wood),
    slab(0.08, 0.04, 1.16, 0.11, 20, 8, wood),
    slab(0.1, 0.04, 0.09, 0.1, 15, 10, navy),
    slab(1.13, 0.04, 0.09, 0.1, 15, 10, navy),
  ],
};
const shelter: FurnitureAsset = {
  w: 1.75,
  d: 1.5,
  parts: [
    slab(0, 0, 1.75, 1.5, 0, 3, stone),
    ...[0.1, 1.57].flatMap((x) => [
      slab(x, 0.1, 0.09, 0.1, 3, 31, navy),
      slab(x, 1.3, 0.09, 0.1, 3, 31, navy),
    ]),
    slab(0.08, 0.2, 1.61, 0.22, 12, 3, wood),
    slab(-0.05, -0.06, 1.85, 1.61, 34, 4, teal),
    slab(0.04, 0.03, 1.65, 1.43, 38, 3, navy),
  ],
};
const gateway = (warm: boolean): FurnitureAsset => ({
  w: 1.72,
  d: 0.68,
  parts: [
    slab(0, 0.06, 1.72, 0.54, 0, 3, stone),
    ...[0.07, 1.48].flatMap((x) => [
      slab(x, 0.03, 0.17, 0.58, 3, 6, stone),
      slab(x + 0.028, 0.14, 0.12, 0.35, 9, 27, warm ? red : navy),
    ]),
    slab(0, 0.09, 1.72, 0.44, 34, 5, warm ? red : teal),
    slab(-0.055, 0.02, 1.83, 0.59, 39, 3, navy),
  ],
});
const assets: Record<string, FurnitureAsset> = {
  pagoda: {
    w: 1.8,
    d: 1.58,
    parts: [
      slab(0, 0, 1.8, 1.58, 0, 5, stone),
      slab(0.16, 0.15, 1.48, 1.28, 5, 5, ivory),
      slab(0.36, 0.31, 1.08, 0.96, 10, 6, ivory),
      slab(0.45, 0.39, 0.9, 0.8, 16, 26, ivory),
      slab(0.55, 0.48, 0.7, 0.62, 42, 10, ivory),
      slab(0.68, 0.59, 0.44, 0.42, 52, 14, ivory),
      slab(0.51, 0.45, 0.78, 0.68, 64, 4, gold),
      slab(0.77, 0.67, 0.26, 0.24, 68, 8, gold),
    ],
  },
  "park-tree": tree,
  "park-tree2": tree,
  "tree-sample": tree,
  "lake-info": sign(teal),
  "park-trail": sign(ivory),
  "grass-border": sign(ivory),
  "park-facilities": sign(teal),
  "animal-board": sign(gold),
  "clean-park-board": sign(ivory),
  "leisure-bench": bench,
  "weather-shelter": shelter,
  "exercise-area": {
    w: 1.55,
    d: 1.2,
    parts: [
      slab(0, 0, 1.55, 1.2, 0, 3, stone),
      slab(0.25, 0.15, 0.11, 0.34, 3, 24, navy),
      slab(1.2, 0.15, 0.11, 0.34, 3, 24, navy),
      slab(0.23, 0.16, 1.08, 0.095, 26, 3, teal),
      slab(0.42, 0.34, 0.14, 0.11, 5, 12, navy),
      slab(0.34, 0.43, 0.52, 0.24, 15, 3, teal),
      slab(0.97, 0.53, 0.27, 0.34, 7, 3, wood),
    ],
  },
  "boat-pier": {
    w: 1.73,
    d: 1.2,
    parts: [
      ...Array.from({ length: 8 }, (_, i) =>
        slab(0, i * 0.148, 1.73, 0.14, 0, 5, wood),
      ),
      slab(0.075, 0.09, 0.12, 0.16, 5, 13, navy),
      slab(1.53, 0.09, 0.12, 0.16, 5, 13, navy),
      slab(0.09, 0.21, 1.51, 0.05, 12, 2, ivory),
    ],
  },
  "park-boat": {
    w: 0.61,
    d: 1.59,
    parts: [
      slab(0.12, 0.06, 0.39, 1.49, 0, 5, red),
      slab(0.01, 0.2, 0.6, 1.1, 3, 4, ivory),
      slab(0.09, 0.29, 0.43, 0.92, 5, 2, wood),
      slab(0.07, 0.46, 0.47, 0.14, 7, 3, ivory),
      slab(0.07, 0.89, 0.47, 0.14, 7, 3, ivory),
    ],
  },
  "lake-watch": {
    w: 1.21,
    d: 0.62,
    parts: [
      slab(0, 0, 1.21, 0.62, 0, 4, stone),
      slab(0.46, 0.14, 0.24, 0.23, 4, 22, navy),
      slab(0.27, 0.12, 0.62, 0.33, 25, 6, teal),
      slab(0.47, 0.1, 0.2, 0.04, 27, 3, ivory),
    ],
  },
  "back-park": gateway(false),
  "go-palace": gateway(true),
  "shore-west-rail": rails(3.1),
  "shore-east-rail": rails(4.8),
  "bridge-left-rail": rails(2.75, true),
  "bridge-right-rail": rails(2.75, true),
};
export const beihaiFurniture = createFurnitureRenderer(
  "beihai-park-v1-",
  assets,
  0x4e665d,
);
export const usesLayeredBeihai = (id: string, query: string) =>
  id === "beihai" && new URLSearchParams(query).get("beihai") === "layered";
const at: Record<string, Point> = {
  pagoda: { x: 8.74, y: 2.66 },
  "park-tree": { x: 3.1, y: 5.4 },
  "park-tree2": { x: 14.31, y: 9.13 },
  marta: { x: 7.7, y: 8.1 },
  "lake-info": { x: 6.5, y: 7.18 },
  "back-park": { x: 2.36, y: 11.45 },
  "go-palace": { x: 13.86, y: 11.43 },
  "park-trail": { x: 4.34, y: 8.2 },
  "park-facilities": { x: 10.37, y: 10.57 },
  "grass-border": { x: 2.72, y: 8.55 },
  "tree-sample": { x: 5.23, y: 11.25 },
  "animal-board": { x: 7.21, y: 11.37 },
  "exercise-area": { x: 12.25, y: 10.16 },
  "weather-shelter": { x: 9.3, y: 11.81 },
  "clean-park-board": { x: 3.51, y: 11.8 },
  "leisure-bench": { x: 11.31, y: 8.7 },
  "boat-pier": { x: 4.7, y: 6.88 },
  "lake-watch": { x: 13.75, y: 7.63 },
  "park-boat": { x: 5.26, y: 5.62 },
  "shore-west-rail": { x: 6.38, y: 6.62 },
  "shore-east-rail": { x: 12.18, y: 6.62 },
  "bridge-left-rail": { x: 8.04, y: 5.5 },
  "bridge-right-rail": { x: 9.63, y: 5.5 },
};
export function beihaiArrival(from: string, to: string, query: string) {
  if (!usesLayeredBeihai(to, query)) return undefined;
  if (from === "dongcheng") return { x: 2.36, y: 10.34 };
  if (from === "palace") return { x: 13.86, y: 10.4 };
}
export function beihaiPark(base: World): World {
  const entities = [
    ...base.entities.map((e) => ({ ...e, ...at[e.id] })),
    ...[
      "park-boat",
      "shore-west-rail",
      "shore-east-rail",
      "bridge-left-rail",
      "bridge-right-rail",
    ].map((id) => ({ id, kind: "building" as const, ...at[id] })),
  ];
  const park = spatialNavigation(
    { ...base, entities, spawn: { x: 7.2, y: 9.03 } },
    [
      { left: 0.55, top: 6.68, right: 15.4, bottom: 13.45 },
      { left: 0.55, top: 3.07, right: 4.25, bottom: 6.95 },
      { left: 8.07, top: 4.15, right: 9.6, bottom: 6.99 },
      { left: 6.65, top: 1.43, right: 10.91, bottom: 4.45 },
    ],
    Object.fromEntries(
      entities.flatMap((e) => {
        const size = beihaiFurniture.size(e.id);
        return size && e.kind !== "portal" ? [[e.id, size] as const] : [];
      }),
    ),
  );
  // Handrails/deck supports need the visitor to approach on the paved side.
  const navigation = park.navigation;
  return navigation
    ? {
        ...park,
        navigation: {
          ...navigation,
          approaches: {
            ...navigation.approaches,
            "boat-pier": { x: 5, y: 7.78 },
            "weather-shelter": { x: 9.3, y: 10.76 },
          },
        },
      }
    : park;
}
export function paintBeihaiPark(scene: Phaser.Scene, world: World) {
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
    if (line) floor.lineStyle(0.65, line, 0.35).strokePoints(p, true);
  };
  patch(0, 0, world.width, world.height, 0xadbc9b);
  patch(4.25, 0, 11.75, 6.68, 0x83b0ad);
  for (let x = 4.42; x < 15.9; x += 0.43)
    for (let y = 0.46; y < 6.66; y += 0.81) {
      const shift = (Math.floor(x * 4) % 3) * 0.17;
      if (y + shift < 6.63)
        patch(
          x,
          y + shift,
          0.19,
          0.018,
          (Math.floor(y * 4) + Math.floor(x * 4)) % 2 ? 0xa6c8c1 : 0x739f9a,
        );
    }
  patch(0, 6.65, 16, 0.18, 0xcdd3c0);
  patch(0.56, 3.07, 3.69, 3.63, 0xc8d1b5, 0x8da18d);
  patch(6.6, 1.4, 4.36, 3.06, 0xbccbb0, 0x99b29a);
  patch(7.39, 1.76, 2.69, 2.2, 0xe1deca, 0x9fa996);
  patch(8.02, 4.12, 1.64, 2.85, 0xdadccb, 0x9aab9e);
  for (let y = 4.15; y < 6.8; y += 0.28) patch(8.05, y, 1.59, 0.023, 0xa3ae9e);
  for (let x = 0.54; x < 15.34; x += 0.92)
    for (let y = 6.84; y < 13.4; y += 0.95)
      patch(
        x,
        y,
        0.92,
        0.95,
        Math.floor((x + y) * 1.1) % 2 ? 0xe2dfcc : 0xdadbc6,
        0x9ca696,
      );
  patch(0.6, 7.98, 2.05, 1.5, 0xaabf8f, 0x90a779);
  patch(3.89, 10.62, 2.03, 1.39, 0xcad4a9, 0x98ac89);
  patch(11.52, 9.5, 1.38, 1.44, 0xbecebd, 0x9bad98);
}
