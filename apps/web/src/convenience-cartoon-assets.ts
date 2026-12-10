import { slab, type FurnitureAsset, type Slab } from "./projected-furniture.ts";

const stone = ["#fff2da", "#e9d6b6", "#c1aa94"] as const;
const slate = ["#527084", "#35516b", "#283f55"] as const;
const oak = ["#e8bf8d", "#cd9965", "#ab7951"] as const;
const cream = ["#fff8e6", "#e4d8bd", "#c2b39c"] as const;
const jade = ["#a0e4d0", "#55ac98", "#407f76"] as const;
const glass = ["#d3f4f4", "#a1cedb", "#7bb3c4"] as const;
const peach = ["#ffcb99", "#e99e63", "#bc7355"] as const;
const berry = ["#f3afbb", "#dc879d", "#b25d7b"] as const;
const leaf = ["#d0e78c", "#a5bf67", "#78934d"] as const;
type Kind = "snacks" | "care" | "drinks";

function products(w: number, d: number, z: number, kind: Kind): Slab[] {
  const paints =
    kind === "drinks" ? [jade, peach, cream, leaf] : [peach, berry, leaf, jade];
  return Array.from({ length: Math.floor((w - 0.28) / 0.27) }, (_, i) => {
    const x = 0.14 + i * 0.27;
    const y = d * 0.53;
    const p = paints[i % paints.length];
    if (kind === "drinks")
      return [
        slab(x + 0.021, y, 0.116, 0.12, z, 6.3, p),
        slab(x + 0.013, y - 0.004, 0.132, 0.131, z + 2, 1.8, cream),
        slab(x + 0.047, y + 0.027, 0.067, 0.065, z + 6.3, 2.3, p),
        slab(x + 0.042, y + 0.021, 0.077, 0.071, z + 8.6, 1.2, cream),
      ];
    if (kind === "care")
      return [
        slab(x, y, 0.17, 0.15, z, i % 2 ? 6.6 : 8.7, cream),
        slab(x + 0.025, y + 0.146, 0.12, 0.013, z + 2.2, 2.2, p),
        ...(i % 2
          ? [slab(x + 0.046, y + 0.045, 0.08, 0.056, z + 6.6, 2.5, jade)]
          : []),
      ];
    return [
      slab(x, y, 0.18, 0.117, z, i % 2 ? 5.8 : 7.2, p),
      slab(x + 0.02, y + 0.111, 0.142, 0.015, z + 1.8, 2.1, cream),
      slab(x + 0.024, y + 0.022, 0.128, 0.074, z + (i % 2 ? 5.8 : 7.2), 0.9, p),
    ];
  }).flat();
}

function shelf(
  w: number,
  d: number,
  kind: Kind,
  tall: boolean,
  cold = false,
): FurnitureAsset {
  const h = tall ? 58 : 33;
  const rows = tall ? [8, 24, 40] : [8, 20];
  const fascia = kind === "care" ? leaf : kind === "drinks" ? jade : peach;
  return {
    w,
    d,
    parts: [
      slab(0.025, 0.015, w - 0.05, d - 0.03, 0, 5.7, slate),
      slab(0.015, 0.012, w - 0.03, d - 0.024, 5.7, 2, cold ? glass : oak),
      slab(0, 0.025, w, 0.085, 6, h - 6, cold ? glass : stone),
      slab(0, 0.035, 0.07, d - 0.04, 6, h - 6, cold ? slate : oak),
      slab(w - 0.07, 0.035, 0.07, d - 0.04, 6, h - 6, cold ? slate : oak),
      ...rows.flatMap((z) => [
        slab(0.071, 0.08, w - 0.142, d - 0.09, z, 2, cold ? glass : oak),
        ...products(w, d, z + 2, kind),
        slab(0.06, d - 0.025, w - 0.12, 0.045, z, 1.6, cold ? cream : fascia),
      ]),
      ...(cold
        ? [
            ...[0.032, w / 2 - 0.02, w - 0.068].map((x) =>
              slab(x, d - 0.04, 0.046, 0.05, 8, 49, glass),
            ),
            slab(w / 2 - 0.106, d - 0.012, 0.025, 0.048, 29, 10.5, cream),
            slab(w / 2 + 0.083, d - 0.012, 0.025, 0.048, 29, 10.5, cream),
          ]
        : []),
      slab(0, 0.022, w, d - 0.042, h, 3, cold ? jade : cream),
      // Low islands present sample packaging above the rim, readable from
      // the top-down camera rather than hidden behind the fascia of each shelf.
      ...(!tall ? products(w, d, h + 3, kind) : []),
    ],
  };
}

function transpose(fixture: FurnitureAsset): FurnitureAsset {
  return {
    w: fixture.d,
    d: fixture.w,
    parts: fixture.parts.map((p) => ({ ...p, x: p.y, y: p.x, w: p.d, d: p.w })),
  };
}

const checkout: FurnitureAsset = {
  w: 3.26,
  d: 1,
  parts: [
    slab(0.055, 0.055, 3.15, 0.89, 0, 4, slate),
    slab(0.015, 0.017, 3.23, 0.97, 4, 24, jade),
    slab(0.099, 0.955, 3.062, 0.04, 8, 14, oak),
    ...[0.26, 0.72, 1.18, 1.64, 2.1, 2.56, 3.02].map((x) =>
      slab(x, 0.991, 0.02, 0.011, 9, 12, stone),
    ),
    slab(0, 0, 3.26, 1, 28, 4, stone),
    slab(0.12, 0.52, 1.15, 0.35, 32, 0.8, slate),
  ],
};
const cardReader: FurnitureAsset = {
  w: 0.34,
  d: 0.44,
  parts: [
    slab(0.021, 0.028, 0.3, 0.384, 0, 4, slate),
    slab(0.037, 0.047, 0.269, 0.348, 4, 2.2, slate),
    slab(0.058, 0.092, 0.226, 0.164, 6.2, 1.8, glass),
    ...[leaf, peach, berry].map((p, i) =>
      slab(0.09 + i * 0.064, 0.3, 0.044, 0.061, 6.2, 0.9, p),
    ),
  ],
};
const receipt: FurnitureAsset = {
  w: 0.45,
  d: 0.48,
  parts: [
    slab(0.035, 0.031, 0.38, 0.418, 0, 5.7, slate),
    slab(0.056, 0.047, 0.338, 0.386, 5.7, 3.1, jade),
    slab(0.101, 0.12, 0.248, 0.06, 8.8, 1, slate),
    slab(0.124, 0.163, 0.202, 0.224, 8.8, 1.2, cream),
    ...[0.211, 0.242, 0.273].map((y) =>
      slab(0.145, y, 0.159, 0.009, 10, 0.2, slate),
    ),
  ],
};

export const convenienceCartoonAssets = Object.freeze({
  shelves: shelf(2.78, 0.78, "snacks", false),
  shelves2: shelf(2.67, 0.78, "care", false),
  labels: shelf(2.34, 0.77, "drinks", true),
  "snack-shelf": shelf(2, 0.74, "snacks", true),
  chiller: shelf(2.84, 0.81, "drinks", true, true),
  "snack-display": shelf(1.96, 0.73, "snacks", true),
  "bottle-rack": transpose(shelf(1.61, 0.71, "drinks", true)),
  "toiletry-shelf": transpose(shelf(1.72, 0.65, "care", true)),
  "shop-checkout": checkout,
  "card-reader": cardReader,
  "receipt-holder": receipt,
});
