import { slab, type FurnitureAsset, type Slab } from "./projected-furniture.ts";

type Palette = Slab["paint"];
const stone = ["#faf1df", "#ded1bb", "#b8a99a"] as const;
const pearl = ["#e9f3ed", "#c6d8d0", "#9eb6b2"] as const;
const ink = ["#507086", "#35546b", "#233c52"] as const;
const teal = ["#8ce0c9", "#4ea797", "#347e78"] as const;
const glass = ["#bddfe8", "#8cb5c7", "#648ca9"] as const;
const blue = ["#8dcaea", "#5193bc", "#3b6d9f"] as const;
const clay = ["#f9c09e", "#e0957d", "#b86960"] as const;
const leaf = ["#b9d699", "#83a969", "#618b59"] as const;
const warm = ["#fff2c1", "#e5bd75", "#b39257"] as const;

const prop = (w: number, d: number, parts: Slab[]): FurnitureAsset => ({
  w,
  d,
  parts,
});

function building(
  w: number,
  d: number,
  tall: number,
  trim: Palette,
  hotel = false,
) {
  const door = w / 2;
  return prop(w, d, [
    slab(0, 0, w, d, 0, 7, ink),
    slab(0.025, 0.025, w - 0.05, d - 0.045, 7, tall - 7, hotel ? stone : pearl),
    ...Array.from(
      { length: Math.max(1, Math.floor((tall - 27) / 18)) },
      (_, row) => {
        const z = 31 + row * 18;
        return [
          slab(0.08, d - 0.035, w - 0.16, 0.044, z, 11, glass),
          ...[0.19, 0.38, 0.62, 0.81].map((x) =>
            slab(w * x, d - 0.032, 0.051, 0.055, z, 11, hotel ? stone : ink),
          ),
          slab(
            0.074,
            d - 0.041,
            w - 0.15,
            0.064,
            z - 1.7,
            1.8,
            hotel ? warm : ink,
          ),
        ];
      },
    ).flat(),
    slab(0.1, d - 0.027, w - 0.2, 0.059, 5, 19, ink),
    slab(0.18, d + 0.03, w - 0.36, 0.021, 8, 13, glass),
    slab(door - 0.53, d + 0.037, 1.06, 0.12, 0, 24, trim),
    slab(door - 0.4, d + 0.138, 0.8, 0.05, 1, 20, ink),
    slab(door - 0.345, d + 0.189, 0.69, 0.026, 4, 15, glass),
    slab(door - 0.016, d + 0.22, 0.032, 0.016, 2, 20, ink),
    slab(door - 0.52, d + 0.02, 1.04, 0.19, 0, 2, stone),
    slab(0.03, d - 0.073, w - 0.06, hotel ? 0.55 : 0.4, 24, 4.5, trim),
    slab(door - 0.48, d + (hotel ? 0.47 : 0.32), 0.96, 0.018, 25, 2.7, warm),
    slab(0.06, 0.06, w - 0.12, d - 0.12, tall, 3.4, hotel ? warm : stone),
  ]);
}

const metro = prop(2.05, 1.45, [
  slab(0.025, 0.025, 2, 1.4, 0, 5, ink),
  slab(0.08, 0.05, 1.89, 1.34, 5, 3.2, stone),
  ...[0.14, 1.79].flatMap((x) => [
    slab(x, 0.29, 0.12, 1.02, 8.2, 12, glass),
    slab(x, 0.25, 0.11, 1.1, 8.2, 2.3, blue),
    slab(x, 0.26, 0.12, 0.18, 8.2, 29, ink),
  ]),
  slab(0.1, 0.19, 1.85, 0.36, 34, 7.8, blue),
  slab(0.54, 0.55, 0.96, 0.038, 36, 3.4, warm),
  ...[0.45, 0.66, 0.87, 1.08].map((y, i) =>
    slab(0.28, y, 1.49, 0.193, 8.2, 7.8 - i * 2, i % 2 ? pearl : stone),
  ),
]);

const bus = prop(1.58, 0.64, [
  slab(0.015, 0.01, 1.55, 0.62, 0, 3, stone),
  slab(0.05, 0.035, 1.46, 0.055, 3, 34, glass),
  ...[0.06, 0.77, 1.47].map((x) => slab(x, 0.04, 0.062, 0.065, 3, 35, ink)),
  slab(0.07, 0.04, 0.068, 0.55, 36, 2, ink),
  slab(1.42, 0.04, 0.075, 0.55, 36, 2, ink),
  slab(0.23, 0.19, 1.07, 0.071, 3, 8, ink),
  slab(0.16, 0.15, 1.22, 0.31, 11, 3.6, teal),
  slab(0.03, 0.01, 1.52, 0.61, 38, 2, blue),
  slab(0.08, 0.055, 1.42, 0.52, 40, 2.8, glass),
  slab(1.04, 0.55, 0.44, 0.075, 31, 5, ink),
  slab(1.1, 0.626, 0.33, 0.02, 32, 2.1, warm),
]);

// Warm enamel and a bright envelope plate distinguish it from the teal
// wayfinding boards and kiosks without expanding its existing footprint.
const post = ["#e9a084", "#c97055", "#9d5043"] as const;
const mailbox = prop(0.53, 0.4, [
  slab(0.13, 0.08, 0.27, 0.25, 0, 4, ink),
  slab(0.16, 0.11, 0.21, 0.17, 4, 6, ink),
  slab(0.04, 0.037, 0.45, 0.32, 10, 17, post),
  slab(0.058, 0.058, 0.42, 0.274, 26.7, 2.2, clay),
  slab(0.073, 0.078, 0.39, 0.232, 28.9, 1.45, post),
  // Forward hood over a recessed letter slot. No floor extension.
  slab(0.09, 0.344, 0.35, 0.04, 22.4, 2.5, clay),
  slab(0.125, 0.358, 0.28, 0.018, 20.1, 2.3, ink),
  slab(0.155, 0.355, 0.222, 0.018, 12.6, 5.8, stone),
  slab(0.178, 0.373, 0.175, 0.01, 14.1, 0.6, post),
  ...[0.22, 0.265].map((x, i) =>
    slab(x, 0.372, 0.05, 0.009, 15 - i * 0.5, 0.7, post),
  ),
]);

const tree = prop(0.84, 0.7, [
  slab(0.025, 0.025, 0.79, 0.65, 0, 7, stone),
  slab(0.08, 0.08, 0.68, 0.54, 7, 1.7, leaf),
  slab(0.35, 0.28, 0.14, 0.14, 8.7, 24, clay),
  slab(0.17, 0.13, 0.51, 0.44, 25, 9, leaf),
  slab(0.1, 0.08, 0.65, 0.54, 30, 8, leaf),
  slab(0.2, 0.12, 0.49, 0.48, 38, 7, leaf),
  slab(0.28, 0.2, 0.33, 0.3, 45, 3.5, leaf),
]);

export const dongchengCartoonAssets = Object.freeze({
  tower: building(3.1, 2.3, 98, blue),
  "to-hotel": building(3.25, 2.35, 88, teal, true),
  "to-shop": building(2.45, 1.85, 39, clay),
  "back-metro": metro,
  "bus-stop-sign": bus,
  "post-box": mailbox,
  "tree-street": tree,
});
