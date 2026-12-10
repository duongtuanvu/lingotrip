import { useCartoonArt } from "./visual-defaults.ts";
import type Phaser from "phaser";
import type { Point, World } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";
import { convenienceCartoonAssets } from "./convenience-cartoon-assets.ts";
import { spatialNavigation } from "./market-navigation.ts";
import {
  createFurnitureRenderer,
  slab,
  type FurnitureAsset,
} from "./projected-furniture.ts";
import { paintInteriorShell } from "./restaurant-interior.ts";

const white = ["#edf2ed", "#bbcfcb", "#91aba8"] as const;
const aqua = ["#a0d9c8", "#61a897", "#477f77"] as const;
const navy = ["#789499", "#4e6d74", "#385961"] as const;
const glass = ["#d2f6f4", "#8bc7cb", "#5d98a0"] as const;
const milk = ["#fff0ce", "#dec9a7", "#b49b7d"] as const;
const apricot = ["#ffd19e", "#cf9871", "#aa7458"] as const;
const berry = ["#efacaf", "#c47783", "#9c5b68"] as const;
const lime = ["#ccdf9a", "#95a966", "#748752"] as const;
type Color =
  | typeof aqua
  | typeof milk
  | typeof apricot
  | typeof berry
  | typeof lime
  | typeof navy;
type Product = "drink" | "snack" | "care";

function products(
  w: number,
  y: number,
  z: number,
  variant: Product,
  depth = 0.2,
) {
  const colors: Color[] =
    variant === "drink"
      ? [aqua, apricot, berry, lime]
      : variant === "care"
        ? [milk, lime, aqua, milk]
        : [apricot, berry, milk, lime];
  let n = 0;
  return Array.from({ length: Math.floor((w - 0.25) / 0.23) }, (_, i) => {
    const c = colors[n++ % colors.length],
      x = 0.14 + i * 0.23;
    return variant === "drink"
      ? [
          slab(x, y, 0.14, depth, z, 8, c),
          slab(x + 0.04, y + 0.035, 0.06, depth - 0.07, z + 8, 2, white),
        ]
      : [slab(x, y, 0.18, depth, z, variant === "care" ? 9 : 6, c)];
  }).flat();
}

function cabinet(
  w: number,
  d: number,
  variant: Product,
  tall = true,
  fridge = false,
): FurnitureAsset {
  const h = tall ? 58 : 33;
  const rows = tall ? [7, 24, 40] : [7, 20];
  return {
    w,
    d,
    parts: [
      slab(0, 0, w, d, 0, 6, navy),
      slab(0, 0, w, 0.075, 6, h - 6, fridge ? glass : white),
      slab(0, 0, 0.085, d, 6, h - 6, white),
      slab(w - 0.085, 0, 0.085, d, 6, h - 6, white),
      ...rows.flatMap((z) => [
        slab(0.08, 0.075, w - 0.16, d - 0.1, z, 2, white),
        ...products(w, d * 0.49, z + 2, variant, Math.min(0.24, d * 0.37)),
      ]),
      slab(0, 0, w, d, h, 3, fridge ? aqua : white),
      ...(fridge
        ? [
            slab(0.035, d - 0.043, 0.045, 0.043, 7, 48, glass),
            slab(w - 0.08, d - 0.043, 0.045, 0.043, 7, 48, glass),
            slab(w / 2 - 0.03, d - 0.045, 0.06, 0.045, 7, 48, glass),
            slab(w / 2 + 0.04, d - 0.037, 0.047, 0.027, 24, 12, white),
          ]
        : []),
    ],
  };
}

const kiosk = (p: Color): FurnitureAsset => ({
  w: 0.5,
  d: 0.39,
  parts: [
    slab(0.08, 0.07, 0.34, 0.24, 0, 3, navy),
    slab(0.21, 0.14, 0.075, 0.09, 3, 9, navy),
    slab(0, 0.105, 0.5, 0.08, 12, 14, p),
    slab(0.055, 0.184, 0.39, 0.012, 16, 1.65, white),
    slab(0.055, 0.184, 0.29, 0.012, 21, 1.65, white),
  ],
});

const checkout: FurnitureAsset = {
  w: 3.26,
  d: 1,
  parts: [
    slab(0, 0, 3.26, 1, 0, 28, aqua),
    slab(0, 0, 3.26, 1, 28, 4, white),
    slab(0.08, 0.55, 1.29, 0.37, 32, 1.5, navy),
    slab(0.16, 0.95, 2.95, 0.06, 10, 3, navy),
  ],
};
const returns: FurnitureAsset = {
  w: 1.55,
  d: 0.79,
  parts: [
    slab(0, 0, 1.55, 0.79, 0, 24, navy),
    slab(0, 0, 1.55, 0.79, 24, 4, white),
    slab(0.88, 0.24, 0.34, 0.33, 28, 4, apricot),
    slab(0.26, 0.23, 0.35, 0.25, 28, 2, milk),
  ],
};
const cardReader: FurnitureAsset = {
  w: 0.34,
  d: 0.44,
  parts: [
    slab(0.02, 0.04, 0.3, 0.36, 0, 6, navy),
    slab(0.04, 0.09, 0.26, 0.18, 6, 2, glass),
    slab(0.09, 0.29, 0.05, 0.065, 6, 1, lime),
    slab(0.16, 0.29, 0.05, 0.065, 6, 1, milk),
    slab(0.23, 0.29, 0.05, 0.065, 6, 1, berry),
  ],
};
const receipt: FurnitureAsset = {
  w: 0.45,
  d: 0.48,
  parts: [
    slab(0.035, 0.03, 0.38, 0.42, 0, 7, navy),
    slab(0.095, 0.172, 0.26, 0.26, 7, 1, milk),
    slab(0.125, 0.218, 0.19, 0.025, 8, 1, navy),
  ],
};
const bags: FurnitureAsset = {
  w: 0.78,
  d: 0.62,
  parts: [
    slab(0, 0, 0.78, 0.62, 0, 16, navy),
    slab(0.025, 0.025, 0.73, 0.57, 16, 3, white),
    slab(0.11, 0.17, 0.24, 0.32, 19, 15, milk),
    slab(0.43, 0.15, 0.25, 0.32, 19, 14, aqua),
    slab(0.16, 0.18, 0.13, 0.07, 34, 3, milk),
    slab(0.49, 0.18, 0.14, 0.07, 33, 3, aqua),
  ],
};
function alongSideWall(a: FurnitureAsset): FurnitureAsset {
  return {
    w: a.d,
    d: a.w,
    parts: a.parts.map((p) => ({ ...p, x: p.y, y: p.x, w: p.d, d: p.w })),
  };
}
const fixtures: Record<string, FurnitureAsset> = {
  shelves: cabinet(2.78, 0.78, "snack", false),
  shelves2: cabinet(2.67, 0.78, "care", false),
  labels: cabinet(2.34, 0.77, "drink"),
  "snack-shelf": cabinet(2, 0.74, "snack"),
  chiller: cabinet(2.84, 0.81, "drink", true, true),
  "snack-display": cabinet(1.96, 0.73, "snack"),
  "bottle-rack": alongSideWall(cabinet(1.61, 0.71, "drink")),
  "toiletry-shelf": alongSideWall(cabinet(1.72, 0.65, "care")),
  "shop-checkout": checkout,
  "cashier-board": kiosk(aqua),
  "price-example": kiosk(navy),
  "card-reader": cardReader,
  "receipt-holder": receipt,
  "bag-dispenser": bags,
  "return-counter": returns,
};
const standardFurniture = createFurnitureRenderer(
  "convenience-geo-v1-",
  fixtures,
  0x3a5752,
);
export function usesConvenienceCartoon(id: string, search: string) {
  if (!usesLayeredConvenience(id, search)) return false;
  const params = new URLSearchParams(search);
  const local = params.get("convenienceArt");
  return local === "cartoon" || (local !== "original" && useCartoonArt(params));
}

const cartoonFurniture = createFurnitureRenderer(
  "convenience-cartoon-v1-",
  convenienceCartoonAssets,
  0x5a6654,
);
const cartoonScenes = new WeakSet<Phaser.Scene>();

export const convenienceFurniture: typeof standardFurniture = {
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

export const convenienceThreshold = {
  x: 4.2,
  y: 10.38,
  left: 3.09,
  right: 5.31,
  back: 10.16,
  front: 10.65,
};
export const convenienceEntry = { x: 4.2, y: 8.83 };
export const convenienceDeparture = { x: 13.35, y: 10.94 };
export const convenienceInsideDoor = {
  key: "convenience-door-v1",
  url: "/art/convenience-door-v1.svg",
  height: 125,
  origin: [0.5, 0.78],
} as const;

const supports: Record<string, string> = {
  "cashier-board": "shop-checkout",
  "card-reader": "shop-checkout",
  "receipt-holder": "shop-checkout",
  "price-example": "return-counter",
};
const coords: Record<string, Point> = {
  shelves: { x: 3.05, y: 4.9 },
  shelves2: { x: 8.83, y: 4.9 },
  qiao: { x: 11.15, y: 8.16 },
  labels: { x: 5.4, y: 0.385 },
  chiller: { x: 2.56, y: 0.405 },
  "snack-display": { x: 10.35, y: 0.365 },
  "snack-shelf": { x: 8, y: 0.37 },
  "bottle-rack": { x: 0.355, y: 6.2 },
  "toiletry-shelf": { x: 0.325, y: 3.5 },
  "back-shop": { x: convenienceThreshold.x, y: convenienceThreshold.y },
  "shop-checkout": { x: 9.73, y: 9.57 },
  "cashier-board": { x: 8.59, y: 9.49 },
  "card-reader": { x: 9.74, y: 9.62 },
  "receipt-holder": { x: 10.63, y: 9.62 },
  "bag-dispenser": { x: 6.9, y: 9.52 },
  "return-counter": { x: 10.81, y: 2.61 },
  "price-example": { x: 10.42, y: 2.64 },
};
export function usesLayeredConvenience(id: string, query: string) {
  return (
    id === "convenience" &&
    new URLSearchParams(query).get("convenience") !== "legacy"
  );
}
export function isConvenienceDoor(world: string, id: string, query: string) {
  return (
    new URLSearchParams(query).get("convenience") !== "legacy" &&
    ((world === "convenience" && id === "back-shop") ||
      (world === "dongcheng" && id === "to-shop"))
  );
}
export function convenienceFixtureHeight(id: string) {
  const support = supports[id];
  return support === "shop-checkout"
    ? 32
    : support === "return-counter"
      ? 28
      : 0;
}
export function convenienceFixtureDepth(id: string, at: number) {
  const support = coords[supports[id]];
  return support ? Math.max(at, layerProject(support).y) + 0.25 : at;
}
export function convenienceExterior(world: World, query: string): World {
  if (!isConvenienceDoor(world.id, "to-shop", query)) return world;
  // The direction sign stays on the same pavement but no longer sits in
  // front of the physical entrance's clickable door frame.
  return {
    ...world,
    entities: world.entities.map((e) =>
      e.id === "direction-board" ? { ...e, x: 12.17, y: 9.7 } : e,
    ),
  };
}
export function convenienceInterior(world: World): World {
  const entities = [
    ...world.entities.map((e) => ({ ...e, ...coords[e.id] })),
    {
      id: "shop-checkout",
      kind: "building" as const,
      ...coords["shop-checkout"],
    },
  ];
  const sizes = Object.fromEntries(
    entities.flatMap((e) => {
      const size = convenienceFurniture.size(e.id);
      return size && !supports[e.id] ? [[e.id, size] as const] : [];
    }),
  );
  return spatialNavigation(
    { ...world, entities, spawn: convenienceEntry },
    [
      {
        left: 0.39,
        top: 0.39,
        right: world.width - 0.38,
        bottom: convenienceThreshold.y,
      },
      {
        left: convenienceThreshold.left,
        top: convenienceThreshold.back,
        right: convenienceThreshold.right,
        bottom: convenienceThreshold.front,
      },
    ],
    sizes,
  );
}

export function paintConvenienceInterior(
  scene: Phaser.Scene,
  world: World,
  search = globalThis.location?.search ?? "",
) {
  const cartoon = usesConvenienceCartoon(world.id, search);
  if (cartoon) {
    cartoonScenes.add(scene);
    scene.game.canvas.dataset.convenienceArt = "cartoon";
    scene.events.once("shutdown", () => {
      cartoonScenes.delete(scene);
      delete scene.game.canvas.dataset.convenienceArt;
    });
  } else {
    cartoonScenes.delete(scene);
  }
  paintInteriorShell(
    scene,
    world,
    convenienceThreshold,
    cartoon ? [0xf7ecda, 0xefe3ce] : [0xe5ece8, 0xdde8e3],
    {
      grout: cartoon ? 0xb2a995 : 0x8a9f9b,
      rear: cartoon ? 0xb3d3c2 : 0xabcac1,
      side: cartoon ? 0xe3eadb : 0xc4d8d1,
      edge: 0x6e9890,
      threshold: 0xb9ccc4,
      trim: 0xa2c5bc,
      kick: 0x668f85,
      cap: 0xd1e4dc,
    },
  );
  const g = scene.add.graphics().setDepth(-19);
  const rect = (
    x: number,
    y: number,
    w: number,
    d: number,
    color: number,
    opacity: number,
  ) => {
    g.fillStyle(color, opacity).fillPoints(
      [
        { x, y },
        { x: x + w, y },
        { x: x + w, y: y + d },
        { x, y: y + d },
      ].map(layerProject),
      true,
    );
  };
  rect(3.35, 9.56, 1.7, 0.77, cartoon ? 0x6b9b8f : 0x719690, 0.66);
  rect(7.98, 8.17, 3.26, 0.64, cartoon ? 0xbad3bc : 0xc3b29a, 0.42);
}
