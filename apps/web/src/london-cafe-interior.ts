import type Phaser from "phaser";
import type { Point, World } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";
import { spatialNavigation } from "./market-navigation.ts";
import {
  createFurnitureRenderer,
  slab,
  type FurnitureAsset,
} from "./projected-furniture.ts";
import { paintInteriorShell } from "./restaurant-interior.ts";

const oak = ["#e1bc91", "#aa7753", "#845a43"] as const;
const cream = ["#f3efe3", "#c7c7b7", "#a1aaa0"] as const;
const tileGreen = ["#75a79b", "#47726c", "#35584e"] as const;
const bronze = ["#d5b578", "#ae8c5e", "#836f50"] as const;
const black = ["#566365", "#404c4e", "#303b3c"] as const;
const light = ["#fffbed", "#ded7c5", "#beb5a3"] as const;
const coffee = ["#9b6a46", "#71472d", "#513528"] as const;
const seat = ["#b98675", "#936158", "#674948"] as const;
const glass = ["#b9d8d5", "#91b5b5", "#63858a"] as const;
const priceRail = (w: number) => [
  slab(0.12, 0.92, w - 0.24, 0.05, 18, 3, bronze),
];
const sideboard: FurnitureAsset = {
  w: 2.8,
  d: 1,
  parts: [
    slab(0, 0, 2.8, 1, 0, 24, tileGreen),
    slab(0, 0, 2.8, 1, 24, 4, oak),
    ...priceRail(2.8),
    slab(0.2, 0.18, 1.3, 0.57, 28, 4, black),
    slab(0.24, 0.23, 1.2, 0.48, 32, 12, cream),
    slab(0.3, 0.65, 1.08, 0.025, 33, 7, black),
    slab(0.43, 0.61, 0.24, 0.13, 31, 4, bronze),
    slab(1.7, 0.23, 0.18, 0.26, 28, 11, black),
    slab(1.72, 0.25, 0.15, 0.21, 39, 3, cream),
    slab(2.24, 0.2, 0.2, 0.21, 28, 5, light),
    slab(2.54, 0.2, 0.16, 0.19, 28, 5, cream),
  ],
};
const cups: FurnitureAsset = {
  w: 2.4,
  d: 1,
  parts: [
    slab(0, 0, 2.4, 1, 0, 24, tileGreen),
    slab(0, 0, 2.4, 1, 24, 4, oak),
    ...priceRail(2.4),
    slab(0.1, 0.18, 0.7, 0.63, 28, 3, black),
    ...[0.17, 0.43, 0.66].flatMap((x, i) => [
      slab(x, 0.28, 0.16, 0.16, 31, 9 + i * 3, light),
      slab(x, 0.28, 0.16, 0.16, 38 + i * 3, 2, coffee),
    ]),
    slab(1.18, 0.22, 0.29, 0.24, 28, 10, black),
    slab(1.24, 0.23, 0.18, 0.16, 38, 2, glass),
    slab(1.86, 0.28, 0.27, 0.36, 28, 6, cream),
    slab(1.89, 0.45, 0.21, 0.15, 34, 1, light),
  ],
};
const menu: FurnitureAsset = {
  w: 2.55,
  d: 0.48,
  parts: [
    slab(0, 0, 2.55, 0.48, 0, 29, tileGreen),
    slab(0, 0, 2.55, 0.48, 29, 3, oak),
    slab(0.06, 0.04, 2.43, 0.16, 35, 31, bronze),
    slab(0.15, 0.19, 2.25, 0.035, 39, 23, black),
    slab(0.27, 0.226, 1.95, 0.025, 56, 3, light),
    ...[43, 48, 52].flatMap((z) => [
      slab(0.34, 0.227, 0.95, 0.015, z, 1.4, light),
      slab(1.75, 0.227, 0.41, 0.015, z, 1.4, bronze),
    ]),
  ],
};
const banquette: FurnitureAsset = {
  w: 0.89,
  d: 3.2,
  parts: [
    slab(0, 0, 0.89, 3.2, 0, 17, oak),
    slab(0, 0, 0.89, 3.2, 17, 5, seat),
    slab(0, 0, 0.19, 3.2, 22, 18, seat),
    ...[0.18, 1.19, 2.2].map((y) => slab(0.23, y, 0.53, 0.82, 22, 3, seat)),
  ],
};
const table: FurnitureAsset = {
  w: 0.89,
  d: 0.81,
  parts: [
    slab(0.36, 0.26, 0.2, 0.25, 0, 27, black),
    slab(0.23, 0.16, 0.41, 0.44, 0, 3, black),
    slab(0, 0, 0.89, 0.81, 27, 5, oak),
    slab(0.37, 0.29, 0.22, 0.19, 32, 2, light),
    slab(0.42, 0.33, 0.11, 0.11, 34, 3, coffee),
  ],
};
const stool: FurnitureAsset = {
  w: 0.5,
  d: 0.48,
  parts: [
    slab(0.05, 0.04, 0.1, 0.12, 0, 16, black),
    slab(0.36, 0.33, 0.1, 0.12, 0, 16, black),
    slab(0, 0, 0.5, 0.48, 16, 4, oak),
  ],
};
const display: FurnitureAsset = {
  w: 1.38,
  d: 0.82,
  parts: [
    slab(0, 0, 1.38, 0.82, 0, 23, tileGreen),
    slab(0, 0, 1.38, 0.82, 23, 4, oak),
    slab(0.04, 0.04, 1.3, 0.11, 27, 14, glass),
    slab(0.03, 0.15, 0.1, 0.65, 27, 14, glass),
    slab(1.23, 0.15, 0.1, 0.65, 27, 14, glass),
    ...[0.25, 0.56, 0.92].map((x) => slab(x, 0.33, 0.22, 0.31, 27, 4, bronze)),
  ],
};
const exit: FurnitureAsset = {
  w: 1.52,
  d: 0.48,
  parts: [
    slab(0, 0, 0.17, 0.48, 0, 68, tileGreen),
    slab(1.35, 0, 0.17, 0.48, 0, 68, tileGreen),
    slab(0, 0, 1.52, 0.48, 68, 11, tileGreen),
    slab(0.17, 0.02, 1.18, 0.42, 55, 12, glass),
    slab(0.2, 0.45, 1.09, 0.03, 71, 3, bronze),
  ],
};
const assets: Record<string, FurnitureAsset> = {
  "chalk-menu": menu,
  "takeaway-cups": cups,
  "back-tube": exit,
  "cafe-espresso-bar": sideboard,
  "cafe-pastry-case": display,
  "cafe-banquette": banquette,
  "cafe-table-west": table,
  "cafe-table-south": table,
  "cafe-stool-west": stool,
  "cafe-stool-south": stool,
};
export const londonCafeFurniture = createFurnitureRenderer(
  "london-cafe-v1-",
  assets,
  0x3c5045,
);
export const usesLayeredLondonCafe = (id: string, search: string) =>
  id === "london-cafe" &&
  new URLSearchParams(search).get("londonCafe") !== "legacy";

const entrance = {
  x: 2.7,
  y: 10.42,
  left: 1.8,
  right: 3.6,
  back: 10.17,
  front: 10.77,
};
const positions: Readonly<Record<string, Point>> = {
  sam: { x: 6.4, y: 2.75 },
  "chalk-menu": { x: 2.06, y: 0.44 },
  "takeaway-cups": { x: 9.6, y: 0.53 },
  "back-tube": { x: entrance.x, y: entrance.y },
};
const fixtures = [
  { id: "cafe-espresso-bar", x: 5.18, y: 0.53 },
  { id: "cafe-pastry-case", x: 7.39, y: 0.44 },
  { id: "cafe-banquette", x: 0.48, y: 5.6 },
  { id: "cafe-table-west", x: 1.72, y: 4.74 },
  { id: "cafe-table-south", x: 1.72, y: 6.44 },
  { id: "cafe-stool-west", x: 2.63, y: 4.74 },
  { id: "cafe-stool-south", x: 2.63, y: 6.44 },
];

export function londonCafeInterior(base: World): World {
  if (base.id !== "london-cafe") return base;
  const entities = [
    ...base.entities.map((e) => ({ ...e, ...positions[e.id] })),
    ...fixtures.map((f) => ({ ...f, kind: "building" as const })),
  ];
  return spatialNavigation(
    { ...base, entities },
    [
      { left: 0.4, top: 0.4, right: base.width - 0.4, bottom: entrance.y },
      {
        left: entrance.left,
        top: entrance.back,
        right: entrance.right,
        bottom: entrance.front,
      },
    ],
    Object.fromEntries(
      entities.flatMap((e) => {
        const size = londonCafeFurniture.size(e.id);
        return size && e.kind !== "portal" ? [[e.id, size] as const] : [];
      }),
    ),
  );
}

export function paintLondonCafe(
  scene: Phaser.Scene,
  world: World,
  cartoon = false,
) {
  paintInteriorShell(
    scene,
    world,
    entrance,
    cartoon ? [0xe9d7bd, 0xefe1c9] : [0xe8ddc9, 0xefe5d2],
    cartoon
      ? {
          grout: 0xae997c,
          rear: 0xc5947f,
          side: 0xeacfb1,
          edge: 0x597367,
          threshold: 0xbcad93,
          trim: 0xbba584,
          kick: 0x5e7566,
          cap: 0xdfc6a4,
        }
      : {
          grout: 0x94806b,
          rear: 0xac7969,
          side: 0xc0917e,
          edge: 0x794f45,
          threshold: 0xb7b1a4,
          trim: 0xa37d6d,
          kick: 0x70554c,
          cap: 0xc8a28c,
        },
  );
  const facade = scene.add.graphics().setDepth(-16);
  const face = (
    a: Point,
    b: Point,
    bottom: number,
    top: number,
    color: number,
  ) => {
    const p = layerProject(a),
      q = layerProject(b);
    facade.fillStyle(color, 1).fillPoints(
      [
        { x: p.x, y: p.y - bottom },
        { x: q.x, y: q.y - bottom },
        { x: q.x, y: q.y - top },
        { x: p.x, y: p.y - top },
      ],
      true,
    );
  };
  // Bay window with dark mullions and the colours of a street-level London storefront.
  face(
    { x: 0, y: 2.72 },
    { x: 0, y: 7.46 },
    6,
    42,
    cartoon ? 0x36584d : 0x546b61,
  );
  for (let i = 0; i < 3; i++) {
    const y = 2.81 + i * 1.53;
    face(
      { x: 0, y },
      { x: 0, y: y + 1.4 },
      11,
      39,
      cartoon ? 0xc5dedc : 0xa8c5c0,
    );
    face({ x: 0, y }, { x: 0, y: y + 1.4 }, 13, 19, 0x86a9a7);
    face(
      { x: 0, y: y + 0.14 },
      { x: 0, y: y + 0.34 },
      16,
      38,
      cartoon ? 0xdce9dc : 0xc0d5ca,
    );
  }
  face({ x: 0, y: 2.73 }, { x: 0, y: 7.45 }, 3, 7, 0xe0c29b);
  if (cartoon) {
    // Slim joinery and warm recessed tile below the existing storefront glazing.
    // Both use wall/floor coordinates and sit behind props and hit targets.
    for (let i = 0; i < 7; i++) {
      const y = 2.8 + i * 0.66;
      face(
        { x: 0, y },
        { x: 0, y: y + 0.64 },
        0.6,
        3.1,
        i % 2 ? 0x648173 : 0x5a776b,
      );
    }
    const windowLight = scene.add.graphics().setDepth(-19);
    for (let i = 0; i < 3; i++) {
      const y = 3.0 + i * 1.53;
      windowLight.fillStyle(0xffedc6, 0.21).fillPoints(
        [
          { x: 0.05, y },
          { x: 2.2, y: y + 0.31 },
          { x: 2.2, y: y + 1.21 },
          { x: 0.05, y: y + 0.9 },
        ].map(layerProject),
        true,
      );
    }
  }
  const mat = [
    { x: 1.9, y: 8.79 },
    { x: 3.52, y: 8.79 },
    { x: 3.52, y: 10.41 },
    { x: 1.9, y: 10.41 },
  ].map(layerProject);
  scene.add
    .graphics()
    .setDepth(-22)
    .fillStyle(cartoon ? 0x738f80 : 0x87958a, 1)
    .fillPoints(mat, true);
}
