import { useCartoonArt } from "./visual-defaults.ts";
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
const originalFurniture = createFurnitureRenderer(
  "beihai-park-v1-",
  assets,
  0x4e665d,
);
export const usesLayeredBeihai = (id: string, query: string) =>
  id === "beihai" && new URLSearchParams(query).get("beihai") !== "legacy";

export function usesBeihaiCartoon(id: string, query: string) {
  const flags = new URLSearchParams(query);
  return (
    usesLayeredBeihai(id, query) &&
    flags.get("beihaiArt") !== "original" &&
    (flags.get("beihaiArt") === "cartoon" || useCartoonArt(flags))
  );
}

const porcelain = ["#fff6db", "#e9dec1", "#c6c3ac"] as const;
const deepJade = ["#6d9d8a", "#497b70", "#365f58"] as const;
const lacquer = ["#c8775f", "#a94e42", "#7d453b"] as const;
const trim = ["#f4d294", "#cda66a", "#a97d4a"] as const;
const timber = ["#dbb586", "#b38461", "#895f4b"] as const;
const lightLeaf = ["#c4cc84", "#9cb475", "#739d64"] as const;
const canopyLeaf = ["#abc27b", "#799c67", "#618553"] as const;

const cartoonPagoda: FurnitureAsset = {
  ...assets.pagoda,
  parts: [
    slab(0, 0, 1.8, 1.58, 0, 4, stone),
    slab(0.12, 0.11, 1.56, 1.36, 4, 4, porcelain),
    slab(0.22, 0.2, 1.36, 1.15, 8, 3, porcelain),
    slab(0.34, 0.3, 1.12, 0.97, 11, 7, porcelain),
    slab(0.41, 0.36, 0.97, 0.85, 18, 12, porcelain),
    slab(0.37, 0.33, 1.06, 0.92, 30, 8, porcelain),
    slab(0.44, 0.39, 0.92, 0.82, 38, 7, porcelain),
    slab(0.51, 0.47, 0.78, 0.66, 45, 7, porcelain),
    slab(0.59, 0.53, 0.63, 0.56, 52, 10, porcelain),
    slab(0.55, 0.49, 0.7, 0.6, 62, 3, trim),
    slab(0.72, 0.64, 0.36, 0.31, 65, 5, trim),
    slab(0.79, 0.7, 0.22, 0.18, 70, 6, trim),
  ],
};
const cartoonTree: FurnitureAsset = {
  ...tree,
  parts: [
    slab(0.4, 0.31, 0.28, 0.3, 0, 29, timber),
    slab(0.2, 0.22, 0.73, 0.56, 24, 9, canopyLeaf),
    slab(0.13, 0.21, 0.79, 0.62, 33, 13, canopyLeaf),
    slab(0.07, 0.14, 0.89, 0.62, 38, 8, lightLeaf),
    slab(0.17, 0.19, 0.79, 0.67, 45, 9, lightLeaf),
    slab(0.29, 0.23, 0.58, 0.47, 53, 8, lightLeaf),
  ],
};
const cartoonBench: FurnitureAsset = {
  ...bench,
  parts: [
    // Leg feet and separate timber slats stay inside the original footprint.
    ...[0.1, 1.12].flatMap((x) => [
      slab(x, 0.14, 0.13, 0.34, 0, 3, deepJade),
      slab(x + 0.025, 0.18, 0.08, 0.08, 3, 12, deepJade),
      slab(x + 0.025, 0.4, 0.08, 0.08, 3, 12, deepJade),
      slab(x + 0.024, 0.08, 0.08, 0.08, 15, 15, deepJade),
      slab(x + 0.024, 0.39, 0.08, 0.08, 15, 6, deepJade),
      slab(x + 0.005, 0.14, 0.116, 0.32, 21, 2, deepJade),
    ]),
    ...[0.19, 0.31, 0.43].map((y) => slab(0.01, y, 1.3, 0.1, 15, 2.5, timber)),
    ...[19, 24.2, 29.4].map((z) =>
      slab(0.08, 0.055, 1.16, 0.075, z, 3.3, timber),
    ),
    ...[0.156, 1.174].map((x) => slab(x, 0.129, 0.024, 0.008, 26, 1.1, trim)),
  ],
};
const cartoonShelter: FurnitureAsset = {
  ...shelter,
  parts: [
    slab(0, 0, 1.75, 1.5, 0, 3, porcelain),
    ...[0.1, 1.57].flatMap((x) =>
      [0.1, 1.3].flatMap((y) => [
        slab(x - 0.025, y - 0.025, 0.14, 0.14, 3, 4, stone),
        slab(x, y, 0.09, 0.1, 7, 27, lacquer),
      ]),
    ),
    slab(0.1, 0.21, 1.54, 0.23, 12, 3, timber),
    slab(-0.03, -0.04, 1.81, 1.58, 34, 3, deepJade),
    slab(0.08, 0.11, 1.59, 1.28, 37, 3, deepJade),
    slab(0.18, 0.29, 1.39, 0.92, 40, 3, deepJade),
    slab(0.35, 0.58, 1.05, 0.32, 43, 2, trim),
  ],
};
const cartoonAssets: Record<string, FurnitureAsset> = {
  pagoda: cartoonPagoda,
  "park-tree": cartoonTree,
  "park-tree2": cartoonTree,
  "tree-sample": cartoonTree,
  "leisure-bench": cartoonBench,
  "weather-shelter": cartoonShelter,
  "park-boat": {
    ...assets["park-boat"],
    parts: [
      slab(0.12, 0.06, 0.39, 1.49, 0, 5, lacquer),
      slab(0.01, 0.2, 0.6, 1.1, 3, 4, porcelain),
      slab(0.09, 0.29, 0.43, 0.92, 5, 2, timber),
      ...[0.46, 0.89].map((y) => slab(0.07, y, 0.47, 0.12, 7, 3, deepJade)),
      slab(0.39, 0.35, 0.06, 0.66, 10, 1, timber),
    ],
  },
  "boat-pier": {
    ...assets["boat-pier"],
    parts: [
      ...Array.from({ length: 8 }, (_, i) =>
        slab(0, i * 0.148, 1.73, 0.13, 0, 5, timber),
      ),
      ...[0.075, 1.53].flatMap((x) => [
        slab(x, 0.09, 0.12, 0.16, 5, 13, deepJade),
        slab(x, 0.09, 0.12, 0.16, 17, 2, trim),
      ]),
      slab(0.09, 0.21, 1.51, 0.05, 12, 2, porcelain),
    ],
  },
};
const cartoonFurniture = createFurnitureRenderer(
  "beihai-park-cartoon-v1-",
  cartoonAssets,
  0x435b45,
);
const cartoon = () =>
  usesBeihaiCartoon("beihai", globalThis.location?.search ?? "");

export const beihaiFurniture: typeof originalFurniture = {
  size: originalFurniture.size,
  image(scene, id, at, lift) {
    return (
      (cartoon() && cartoonFurniture.image(scene, id, at, lift)) ||
      originalFurniture.image(scene, id, at, lift)
    );
  },
  contact(scene, id, p) {
    if (cartoon() && cartoonFurniture.size(id))
      cartoonFurniture.contact(scene, id, p);
    else originalFurniture.contact(scene, id, p);
  },
};
export const beihaiCartoonFootprint = cartoonFurniture.size;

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
const cartoonMaterials: Partial<Record<number, number>> = {
  0xadbc9b: 0xc6d0a5,
  0x83b0ad: 0x82b7ba,
  0xa6c8c1: 0xb5dbd5,
  0x739f9a: 0x76a7a9,
  0xcdd3c0: 0xe1e0ca,
  0xc8d1b5: 0xd9dfc3,
  0x8da18d: 0x95ab8e,
  0xbccbb0: 0xcdd9b0,
  0x99b29a: 0xa0b38a,
  0xe1deca: 0xf2e8cf,
  0x9fa996: 0xb4b39a,
  0xdadccb: 0xe6dfc9,
  0x9aab9e: 0xa7b19c,
  0xa3ae9e: 0xb5b7a1,
  0xe2dfcc: 0xeee5d0,
  0xdadbc6: 0xe6dfc8,
  0x9ca696: 0xabaa94,
  0xaabf8f: 0xb8ca90,
  0x90a779: 0x90a776,
  0xcad4a9: 0xd6deb0,
  0x98ac89: 0x9cb085,
  0xbecebd: 0xcbd8bf,
  0x9bad98: 0xa5b396,
};

export function paintBeihaiPark(scene: Phaser.Scene, world: World) {
  const variant = usesBeihaiCartoon(
    world.id,
    globalThis.location?.search ?? "",
  );
  if (variant) {
    scene.game.canvas.dataset.beihaiArt = "cartoon";
    scene.events.once("shutdown", () => {
      delete scene.game.canvas.dataset.beihaiArt;
    });
  } else delete scene.game.canvas.dataset.beihaiArt;
  const tone = (color: number) =>
    (variant ? cartoonMaterials[color] : undefined) ?? color;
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
    floor.fillStyle(tone(color)).fillPoints(p, true);
    if (line) floor.lineStyle(0.65, tone(line), 0.35).strokePoints(p, true);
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
  if (variant) {
    // Docked boat rests on projected water, with a muted hull contact and
    // two narrow highlights, rather than a dark ground shadow on the lake.
    patch(4.98, 4.97, 0.58, 1.26, 0x659d9e);
    patch(4.89, 5.03, 0.04, 1.1, 0xb0dbd5);
    patch(5.61, 5.23, 0.035, 0.85, 0xc4e5dc);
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
