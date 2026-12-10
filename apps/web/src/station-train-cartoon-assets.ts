import { slab, type FurnitureAsset } from "./projected-furniture.ts";

const pearl = ["#f4f6e9", "#d8e6dd", "#a7bcb9"] as const;
const steel = ["#e0edee", "#a9c7ce", "#7b9dab"] as const;
const dark = ["#547082", "#344e62", "#263b50"] as const;
const teal = ["#a6e7d7", "#66baa8", "#4a8a83"] as const;
const glass = ["#c8ecf0", "#9bcbd8", "#75a5ba"] as const;
const amber = ["#ffdf97", "#e4b766", "#a97442"] as const;
const cream = ["#fff4d8", "#ecdbc1", "#cdba9e"] as const;

export const stationTrainCartoonAssets = Object.freeze({
  "station-train-exit": {
    w: 1.14,
    d: 0.26,
    parts: [
      // The jamb and sill align with the original physical door.
      slab(0.03, 0.02, 1.08, 0.12, 2, 46, dark),
      ...[0, 1.01].flatMap((x) => [
        slab(x, 0.07, 0.13, 0.19, 0, 47, steel),
        slab(x + 0.024, 0.248, 0.081, 0.018, 5, 38, pearl),
      ]),
      slab(0, 0.07, 1.14, 0.19, 46, 7, pearl),
      slab(0.2, 0.247, 0.74, 0.013, 48, 3, teal),
      slab(0.06, 0.12, 1.02, 0.12, 0, 3, amber),
    ],
  },
  "station-train-transfer": {
    w: 0.42,
    d: 0.48,
    parts: [
      slab(0.088, 0.061, 0.244, 0.17, 0, 3, dark),
      slab(0.147, 0.093, 0.12, 0.09, 3, 29, steel),
      slab(0.012, 0.159, 0.396, 0.1, 27, 14, dark),
      slab(0.05, 0.252, 0.324, 0.024, 29, 10, teal),
      // Two connected lines and cream station dots read as a route diagram.
      slab(0.078, 0.274, 0.269, 0.009, 35, 1.7, cream),
      slab(0.213, 0.275, 0.027, 0.009, 30.2, 6.5, amber),
      slab(0.215, 0.276, 0.108, 0.009, 30.2, 1.5, amber),
      ...[0.087, 0.213, 0.315].map((x) =>
        slab(x, 0.283, 0.027, 0.008, 34.35, 3, pearl),
      ),
    ],
  },
  "station-train-gate": {
    w: 4.3,
    d: 0.25,
    parts: [
      slab(0.02, 0.016, 4.26, 0.16, 0, 36, pearl),
      slab(0.17, 0.174, 3.96, 0.038, 7, 22, dark),
      ...[0.222, 2.73].map((x) => slab(x, 0.21, 1.346, 0.025, 11, 16, glass)),
      slab(1.63, 0.161, 1.04, 0.065, 2, 31, steel),
      slab(1.707, 0.221, 0.891, 0.021, 5, 27, teal),
      slab(1.768, 0.241, 0.79, 0.02, 14, 13, glass),
      slab(2.144, 0.259, 0.021, 0.01, 5, 27, dark),
      slab(1.59, 0.211, 1.12, 0.042, 3, 2, amber),
      slab(0.082, 0.07, 4.136, 0.164, 36, 3, steel),
    ],
  },
  "station-train-bench": {
    w: 0.62,
    d: 1.45,
    parts: [
      ...[0.09, 1.19].map((y) => slab(0.06, y, 0.49, 0.13, 0, 8, dark)),
      slab(0.051, 0.043, 0.524, 1.364, 7, 3, steel),
      ...[0.035, 0.5, 0.965].flatMap((y) => [
        slab(0.04, y, 0.54, 0.438, 10, 5.2, teal),
        slab(0.034, y + 0.02, 0.124, 0.398, 15.2, 12.3, teal),
        slab(0.055, y + 0.043, 0.082, 0.352, 27.5, 2, pearl),
      ]),
      // Floor-to-head grab rails stay inside the seat's existing footprint.
      ...[0.048, 1.361].flatMap((y) => [
        slab(0.51, y, 0.046, 0.053, 0, 35, steel),
        slab(0.49, y - 0.012, 0.086, 0.08, 34.7, 3.8, amber),
      ]),
    ],
  },
} satisfies Record<string, FurnitureAsset>);
