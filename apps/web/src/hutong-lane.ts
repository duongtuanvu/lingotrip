import { lifeBistro } from "../../../packages/core/life-bistro-world.ts";
import { lifeCafe } from "../../../packages/core/life-cafe-world.ts";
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

const standardFurniture = createFurnitureRenderer(
  "hutong-lane-v1-",
  assets,
  0x54504d,
);
export const usesLayeredHutong = (id: string, query: string) =>
  id === "hutong" && new URLSearchParams(query).get("hutong") !== "legacy";

export function usesHutongCartoon(id: string, query: string) {
  const flags = new URLSearchParams(query);
  return (
    usesLayeredHutong(id, query) &&
    flags.get("hutongArt") !== "original" &&
    (flags.get("hutongArt") === "cartoon" || useCartoonArt(flags))
  );
}
const preview = () =>
  usesHutongCartoon("hutong", globalThis.location?.search ?? "");

const limewashedBrick = ["#faf4e4", "#e1d0b9", "#bcaa92"] as const;
const courtyardRoof = ["#6b8490", "#536d79", "#3e5966"] as const;
const terracottaTrim = ["#c2755f", "#a75346", "#814238"] as const;
const paintedEvergreen = ["#9cc0ad", "#659382", "#497769"] as const;
const blueGlass = ["#d6f3f2", "#a9d5d7", "#6c9fa5"] as const;
const honeyOak = ["#e2b78b", "#c3956b", "#a66f50"] as const;
const bronze = ["#f0cf95", "#c79861", "#916840"] as const;
const treetop = ["#bbc980", "#92af67", "#668955"] as const;

function courtyardFront(
  base: FurnitureAsset,
  kind: "courtyard" | "house" | "restaurant",
): FurnitureAsset {
  const { w, d } = base;
  const restaurant = kind === "restaurant";
  const trim = kind === "courtyard" ? terracottaTrim : paintedEvergreen;
  const frame = kind === "house" ? honeyOak : trim;
  const windowCount = kind === "courtyard" ? 3 : 2;
  const bays = (w - 0.35) / windowCount;
  return {
    w,
    d,
    parts: [
      slab(0, 0, w, d, 0, 7, stone),
      slab(0.02, 0, w - 0.04, d - 0.02, 7, 55, limewashedBrick),
      slab(0, 0, w, d, 61, 4, trim),
      slab(0, 0, w, d, 65, 4, courtyardRoof),
      // Three short, inset tile courses evoke the courtyard roofline.
      ...[0.17, 0.45, 0.73].map((row, index) =>
        slab(0.07, d * row, w - 0.14, d * 0.22, 69, 2 + index, courtyardRoof),
      ),
      slab(0.04, d - 0.035, w - 0.08, 0.025, 13, 1, bronze),
      ...Array.from({ length: windowCount }, (_, index) => {
        const x = 0.23 + bays * index,
          width = bays - 0.16,
          sill = restaurant ? 33 : 34;
        return [
          slab(x, d - 0.05, width, 0.056, sill, 24, frame),
          slab(
            x + 0.043,
            d - 0.024,
            width - 0.086,
            0.045,
            sill + 2,
            20,
            blueGlass,
          ),
          slab(
            x + width / 2 - 0.017,
            d + 0.021,
            0.034,
            0.018,
            sill + 2,
            20,
            frame,
          ),
          slab(
            x + 0.043,
            d + 0.019,
            width - 0.086,
            0.022,
            sill + 13,
            1.4,
            frame,
          ),
          slab(
            x - 0.012,
            d - 0.01,
            width + 0.025,
            0.065,
            sill - 1,
            2,
            limewashedBrick,
          ),
        ];
      }).flat(),
      ...(restaurant
        ? [
            // Jade storefront band with a broad warm wooden fascia, distinct
            // from the neighboring private homes and the separate playable door.
            slab(0.24, d - 0.064, w - 0.48, 0.074, 21, 10, honeyOak),
            slab(0.36, d + 0.01, w - 0.72, 0.018, 24, 3, limewashedBrick),
            ...[0.31, w - 0.41].map((x) =>
              slab(x, d - 0.06, 0.1, 0.08, 0, 21, paintedEvergreen),
            ),
          ]
        : [
            slab(0.38, d - 0.07, 0.86, 0.09, 1, 28, frame),
            slab(
              0.45,
              d - 0.004,
              0.72,
              0.045,
              2,
              25,
              kind === "courtyard" ? terracottaTrim : paintedEvergreen,
            ),
            slab(0.48, d + 0.044, 0.66, 0.02, 8, 12, frame),
            slab(0.98, d + 0.058, 0.04, 0.016, 12, 3, bronze),
          ]),
    ],
  };
}

const cartoonAssets: Record<string, FurnitureAsset> = {
  court: courtyardFront(assets.court, "courtyard"),
  "hutong-home": courtyardFront(assets["hutong-home"], "house"),
  "hutong-restaurant-front": courtyardFront(
    assets["hutong-restaurant-front"],
    "restaurant",
  ),
  dine: {
    ...assets.dine,
    parts: [
      slab(0, 0.03, 1.28, 0.18, 0, 3, limewashedBrick),
      slab(0.01, 0.04, 1.26, 0.085, 3, 27, paintedEvergreen),
      slab(0.075, 0.13, 0.5, 0.031, 5, 22, blueGlass),
      slab(0.705, 0.13, 0.5, 0.031, 5, 22, blueGlass),
      slab(0.075, 0.158, 0.5, 0.023, 11, 1.5, paintedEvergreen),
      slab(0.705, 0.158, 0.5, 0.023, 11, 1.5, paintedEvergreen),
      slab(0.53, 0.162, 0.036, 0.016, 13, 5, bronze),
      slab(0.715, 0.162, 0.036, 0.016, 13, 5, bronze),
      slab(0.02, 0.12, 1.25, 0.085, 29, 3, honeyOak),
    ],
  },
  "garden-pot": {
    ...pot,
    parts: [
      // A separate saucer, rim and visible soil distinguish the planter from
      // a small tree or a solid column at gameplay camera scale.
      slab(0.065, 0.045, 0.585, 0.57, 0, 2.4, terracottaTrim),
      slab(0.11, 0.09, 0.5, 0.5, 2.4, 9.5, terracottaTrim),
      slab(0.08, 0.065, 0.56, 0.55, 11.9, 2.3, bronze),
      slab(0.06, 0.05, 0.6, 0.58, 14.2, 3, terracottaTrim),
      slab(0.125, 0.115, 0.47, 0.45, 17.2, 1, wood),
      slab(0.3, 0.27, 0.06, 0.065, 17.8, 13.2, paintedEvergreen),
      slab(0.16, 0.24, 0.26, 0.14, 24, 2.1, treetop),
      slab(0.32, 0.135, 0.2, 0.15, 26, 3, paintedEvergreen),
      slab(0.29, 0.29, 0.24, 0.145, 29, 2.3, treetop),
      slab(0.25, 0.18, 0.14, 0.19, 32, 2.5, treetop),
      slab(0.35, 0.235, 0.15, 0.12, 36, 2.8, paintedEvergreen),
      slab(0.29, 0.23, 0.11, 0.115, 38.6, 3, treetop),
    ],
  },
};
cartoonAssets["hutong-entry-planter"] = cartoonAssets["garden-pot"];

const cartoonFurniture = createFurnitureRenderer(
  "hutong-lane-cartoon-v1-",
  cartoonAssets,
  0x685949,
);

/** Collision dimensions and interaction anchors always come from the standard map. */
export const hutongFurniture: typeof standardFurniture = {
  size: standardFurniture.size,
  contact: standardFurniture.contact,
  image(scene, id, at, lift) {
    return (
      (preview() && cartoonFurniture.image(scene, id, at, lift)) ||
      standardFurniture.image(scene, id, at, lift)
    );
  },
};

// Public to the scoped geometry test; no map or profile references are exposed.
export const hutongCartoonFootprint = cartoonFurniture.size;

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

export function hutongLane(base: World, cafe = false, bistro = false): World {
  const frontage = {
    x: (lifeCafe.facade.left + lifeCafe.facade.right) / 2,
    y: (lifeCafe.facade.top + lifeCafe.facade.bottom) / 2,
  };
  const bistroCenter = {
    x: (lifeBistro.facade.left + lifeBistro.facade.right) / 2,
    y: (lifeBistro.facade.top + lifeBistro.facade.bottom) / 2,
  };
  const entities = [
    ...base.entities.map((e) => ({ ...e, ...points[e.id] })),
    ...["hutong-home", "hutong-restaurant-front", "hutong-entry-planter"].map(
      (id) => ({ id, kind: "building" as const, ...points[id] }),
    ),
    ...(bistro
      ? [
          {
            id: lifeBistro.facadeId,
            kind: "building" as const,
            ...bistroCenter,
          },
          {
            id: lifeBistro.door,
            kind: "portal" as const,
            ...lifeBistro.entrance,
            label: "Vào quán ăn tối Đông Ngõ",
            target: lifeBistro.world,
          },
        ]
      : []),
    ...(cafe
      ? [
          { id: lifeCafe.facadeId, kind: "building" as const, ...frontage },
          {
            id: lifeCafe.door,
            kind: "portal" as const,
            ...lifeCafe.entrance,
            label: "Vào quán cà phê",
            target: lifeCafe.world,
          },
        ]
      : []),
  ];
  const layout = spatialNavigation(
    { ...base, entities, spawn: hutongEntry },
    [{ left: 0.48, top: 1.45, right: 13.5, bottom: 12.4 }],
    Object.fromEntries(
      entities.flatMap((e) => {
        const size =
          e.id === lifeCafe.facadeId
            ? {
                halfX: (lifeCafe.facade.right - lifeCafe.facade.left) / 2,
                halfY: (lifeCafe.facade.bottom - lifeCafe.facade.top) / 2,
              }
            : e.id === lifeBistro.facadeId
              ? {
                  halfX: (lifeBistro.facade.right - lifeBistro.facade.left) / 2,
                  halfY: (lifeBistro.facade.bottom - lifeBistro.facade.top) / 2,
                }
              : hutongFurniture.size(e.id);
        return size && e.kind !== "portal" ? [[e.id, size] as const] : [];
      }),
    ),
  );
  if ((!cafe && !bistro) || !layout.navigation) return layout;
  return {
    ...layout,
    navigation: {
      ...layout.navigation,
      approaches: {
        ...layout.navigation.approaches,
        ...(cafe ? { [lifeCafe.door]: lifeCafe.doorstep } : {}),
        ...(bistro ? { [lifeBistro.door]: lifeBistro.doorstep } : {}),
      },
    },
  };
}

const cartoonPaving: Partial<Record<number, number>> = {
  0x97a5a0: 0xbec9b8,
  0xd8d5ca: 0xe5ddcb,
  0xe0ddd3: 0xece3d2,
  0xa29e91: 0xab9a87,
  0xa69f93: 0xb9ad9e,
  0x8b8378: 0xa59684,
  0xb4afa2: 0xd0c0ad,
  0x858779: 0xae9c87,
  0xdad5c6: 0xf6ead8,
  0xcac5b8: 0xe4d5be,
  0xc7c5b3: 0xd8cfb8,
  0x9fa693: 0xaaa58d,
  0xb7c7bf: 0xb6ccbc,
  0x97aaa2: 0x7d9b91,
  0x9daf98: 0xa8bf9a,
};

export function paintHutongLane(scene: Phaser.Scene, world: World) {
  const cartoon = usesHutongCartoon(
    world.id,
    globalThis.location?.search ?? "",
  );
  if (cartoon) scene.game.canvas.dataset.hutongArt = "cartoon";
  else delete scene.game.canvas.dataset.hutongArt;
  if (cartoon) {
    scene.events.once("shutdown", () => {
      delete scene.game.canvas.dataset.hutongArt;
    });
  }
  const material = (standard: number) =>
    (cartoon ? cartoonPaving[standard] : undefined) ?? standard;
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
    floor.fillStyle(material(color)).fillPoints(p, true);
    if (line) floor.lineStyle(0.75, material(line), 0.38).strokePoints(p, true);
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
  if (cartoon) {
    // Tactile stone strips sit on the surface beside the existing doorway.
    for (let x = 8.8; x < 10.4; x += 0.18) {
      patch(x, 4.31, 0.1, 0.16, 0xe8d3a7);
    }
  }
  patch(0.02, 0.08, 0.34, 12.8, 0x9daf98);
  patch(13.6, 0.08, 0.34, 12.8, 0x9daf98);
}
