import {
  createFurnitureRenderer,
  slab,
  type FurnitureAsset,
  type Slab,
} from "./projected-furniture.ts";

const oak = ["#f1dbc4", "#bf9070", "#9d6b52"] as const;
const clay = ["#db9c83", "#ab5a4d", "#874c49"] as const;
const jade = ["#a4cbbb", "#6b9d8c", "#4b786c"] as const;
const ivory = ["#faf2dc", "#dbceb5", "#b3a38e"] as const;
const ink = ["#788d91", "#536d72", "#38545a"] as const;
const gold = ["#efd289", "#cd9951", "#9d7137"] as const;
const table = (w: number, d: number): FurnitureAsset => ({
  w,
  d,
  parts: [
    ...[0.12, w - 0.29].flatMap((x) =>
      [0.12, d - 0.28].map((y) => slab(x, y, 0.15, 0.15, 0, 27, ink)),
    ),
    slab(0, 0, w, d, 27, 5, oak),
    slab(w / 2 - 0.26, d / 2 - 0.17, 0.52, 0.34, 32, 0.8, jade),
    slab(w / 2 - 0.14, d / 2 - 0.1, 0.26, 0.2, 32.8, 2, ivory),
  ],
});
const seat: FurnitureAsset = {
  w: 0.66,
  d: 0.62,
  parts: [
    slab(0.04, 0.04, 0.58, 0.54, 0, 13, ink),
    slab(0, 0, 0.66, 0.62, 13, 6, clay),
    slab(0, 0.49, 0.66, 0.13, 19, 12, clay),
  ],
};
const cabinet = (
  w: number,
  d: number,
  type: "pickup" | "hot" | "tea" | "rice" | "check" | "cutlery",
): FurnitureAsset => {
  const parts = [
    slab(0, 0, w, d, 0, 26, type === "pickup" ? jade : oak),
    slab(0, 0, w, d, 26, 4, ivory),
    slab(0.08, d - 0.08, w - 0.16, 0.055, 6, 3, ink),
  ];
  if (type === "pickup" || type === "hot" || type === "rice") {
    parts.push(slab(0.12, 0.13, w - 0.24, d - 0.26, 30, 2, ink));
    for (const x of [0.19, w / 2 - 0.1, w - 0.38]) {
      parts.push(
        slab(x, 0.21, 0.19, 0.22, 32, 3, ivory),
        slab(
          x + 0.03,
          0.24,
          0.13,
          0.12,
          35,
          2,
          type === "hot" ? clay : type === "rice" ? ivory : gold,
        ),
      );
    }
    if (type === "pickup")
      parts.push(slab(0.1, 0, w - 0.2, 0.11, 30, 16, jade));
  }
  if (type === "tea" || type === "cutlery") {
    const tint = type === "tea" ? jade : ivory;
    for (const x of [0.17, w / 2 - 0.06, w - 0.27])
      parts.push(slab(x, 0.18, 0.13, 0.17, 30, type === "tea" ? 8 : 5, tint));
  }
  if (type === "check")
    parts.push(
      slab(0.17, 0.18, 0.27, 0.23, 30, 4, ivory),
      slab(0.56, 0.15, 0.28, 0.24, 30, 8, ink),
      slab(0.58, 0.17, 0.22, 0.17, 38, 1, jade),
    );
  return { w, d, parts };
};
const sign = (theme: SlabTint): FurnitureAsset => ({
  w: 0.48,
  d: 0.32,
  parts: [
    slab(0.08, 0.04, 0.31, 0.25, 0, 3, ink),
    slab(0.14, 0.12, 0.19, 0.09, 3, 14, ink),
    slab(0, 0.14, 0.48, 0.07, 17, 17, theme),
    slab(0.06, 0.205, 0.35, 0.015, 22, 2, ivory),
    slab(0.06, 0.205, 0.24, 0.015, 27, 2, ivory),
  ],
});
type SlabTint = typeof clay | typeof jade | typeof ink;
const assets: Record<string, FurnitureAsset> = {
  table1: table(1.9, 1.26),
  table2: table(1.82, 1.22),
  "restaurant-seat-1": seat,
  "restaurant-seat-2": seat,
  "protein-table": cabinet(1.1, 0.72, "hot"),
  "pickup-tray": cabinet(1.35, 0.88, "pickup"),
  "hot-food-display": cabinet(1.65, 0.92, "hot"),
  "tea-cart": cabinet(1.06, 0.67, "tea"),
  "rice-board": cabinet(1.02, 0.65, "rice"),
  "bill-tray": cabinet(1.12, 0.76, "check"),
  "table-service": cabinet(1.12, 0.72, "cutlery"),
  "place-setting": cabinet(1.08, 0.68, "cutlery"),
  "tea-cups": cabinet(1.03, 0.67, "tea"),
  "seasoning-tray": cabinet(0.95, 0.62, "hot"),
  menu: sign(ink),
  "flavor-board": sign(clay),
  "dietary-card": sign(jade),
};
export const restaurantFurniture = createFurnitureRenderer(
  "restaurant-geo-v1-",
  assets,
  0x6e554a,
);

// Modern Soft Chibi B: cool upholstery, a pale stone worktop and navy frames.
const premiumTint = new Map<Slab["paint"], Slab["paint"]>([
  [oak, ["#d8bf9f", "#a58166", "#755b56"]],
  [clay, ["#a7bbcd", "#708ba4", "#506578"]],
  [jade, ["#aed3cc", "#759f9e", "#527883"]],
  [ivory, ["#f4efe4", "#cfcdca", "#aba9a6"]],
  [ink, ["#71859d", "#4a6179", "#37495e"]],
]);
const premiumAssets = Object.fromEntries(
  Object.entries(assets).map(([id, item]) => [
    id,
    {
      ...item,
      parts: item.parts.map((part) => ({
        ...part,
        paint: premiumTint.get(part.paint) ?? part.paint,
      })),
    },
  ]),
);
export const restaurantPremiumFurniture = createFurnitureRenderer(
  "restaurant-geo-premium-pilot-",
  premiumAssets,
  0x465064,
);
