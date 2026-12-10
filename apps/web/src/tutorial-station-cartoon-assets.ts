import { slab, type FurnitureAsset, type Slab } from "./projected-furniture.ts";

const stone = ["#fff4dd", "#eadbc4", "#c2b2a5"] as const;
const steel = ["#e2f0ed", "#b4ced0", "#86aab2"] as const;
const ink = ["#55738c", "#37546d", "#294153"] as const;
const teal = ["#a4e0d1", "#59ac9e", "#3d8b82"] as const;
const glass = ["#c7e9f1", "#93c9dc", "#6d9fb5"] as const;
const gold = ["#ffdf91", "#e7b76a", "#b18a4b"] as const;
const coral = ["#f4b394", "#db8a73", "#b66960"] as const;
const silver = ["#ecede5", "#c1d3ce", "#97aeb0"] as const;
const prop = (w: number, d: number, parts: Slab[]): FurnitureAsset => ({
  w,
  d,
  parts,
});

const ticket = prop(1.74, 0.76, [
  slab(0.05, 0.04, 1.64, 0.68, 0, 4, ink),
  slab(0, 0.014, 1.74, 0.73, 4, 22, teal),
  slab(0.12, 0.734, 1.5, 0.035, 10, 10, ink),
  slab(0.27, 0.761, 1.16, 0.012, 13, 2, steel),
  slab(0, 0.014, 1.74, 0.735, 26, 5, stone),
  ...[0.04, 1.6].map((x) => slab(x, 0.02, 0.1, 0.16, 31, 28, ink)),
  slab(0.147, 0.049, 1.446, 0.082, 43, 16, glass),
  slab(0.727, 0.12, 0.041, 0.036, 43, 16, steel),
  slab(0, 0.01, 1.74, 0.25, 59, 7, teal),
  slab(0.17, 0.222, 1.39, 0.045, 61, 2.6, gold),
  slab(0.93, 0.29, 0.3, 0.22, 31, 5.8, coral),
]);
function door(trim: Slab["paint"]): FurnitureAsset {
  return prop(1.54, 0.51, [
    ...[0, 1.34].flatMap((x) => [
      slab(x, 0, 0.2, 0.51, 0, 51, steel),
      slab(x + 0.046, 0.456, 0.107, 0.053, 12, 27, glass),
    ]),
    slab(0, 0, 1.54, 0.51, 51, 8.6, trim),
    slab(0.21, 0.482, 1.12, 0.034, 54, 2.7, stone),
    slab(0.06, 0.076, 1.42, 0.36, 0, 1.1, gold),
  ]);
}
const mapBoard = prop(1.22, 0.26, [
  slab(0, 0.009, 1.22, 0.21, 0, 46, stone),
  slab(0.071, 0.205, 1.078, 0.054, 16, 27, ink),
  slab(0.104, 0.254, 1.012, 0.022, 17.8, 22.8, steel),
  slab(0.241, 0.276, 0.623, 0.008, 25, 1.2, coral),
  slab(0.834, 0.276, 0.03, 0.01, 25, 7.2, coral),
  slab(0.19, 0.276, 0.692, 0.009, 32, 1.3, teal),
  slab(0.37, 0.273, 0.032, 0.012, 22, 11.6, teal),
  ...[0.2, 0.36, 0.62, 0.82].map((x, i) =>
    slab(x, 0.284, 0.044, 0.01, i % 2 ? 25 : 32, 1.8, gold),
  ),
]);
const clock = prop(1.25, 0.26, [
  slab(0.021, 0.019, 1.208, 0.208, 0, 45.7, stone),
  slab(0.072, 0.214, 1.105, 0.049, 15, 27.7, ink),
  // Stacked horizontal chords render a round face in the existing projection.
  ...Array.from({ length: 17 }, (_, i) => {
    const dy = (i - 8) / 8.6;
    const half = Math.sqrt(1 - dy * dy) * 0.35;
    return slab(
      0.624 - half,
      0.262,
      half * 2,
      0.012,
      18.5 + i * 1.21,
      1.23,
      stone,
    );
  }),
  ...Array.from({ length: 12 }, (_, hour) => {
    const angle = (hour / 12) * Math.PI * 2;
    return slab(
      0.612 + Math.sin(angle) * 0.278,
      0.276,
      hour % 3 === 0 ? 0.036 : 0.022,
      0.009,
      28.1 + Math.cos(angle) * 8.45,
      hour % 3 === 0 ? 1.15 : 0.65,
      ink,
    );
  }),
  // Small route board with separate rows beneath the 9 o'clock dial.
  slab(0.193, 0.212, 0.864, 0.046, 5, 10, ink),
  slab(0.25, 0.258, 0.74, 0.014, 10.6, 2.25, teal),
  slab(0.25, 0.258, 0.74, 0.014, 7.1, 1.7, steel),
  ...[7.1, 10.6].map((z) => slab(0.822, 0.273, 0.127, 0.009, z, 1.55, gold)),
  slab(0.611, 0.275, 0.033, 0.011, 28, 7.8, ink),
  slab(0.47, 0.277, 0.17, 0.013, 27.8, 1.35, coral),
  slab(0.617, 0.277, 0.032, 0.015, 20, 1.6, ink),
]);
function model(sleeper: boolean): FurnitureAsset {
  return prop(0.78, 0.46, [
    slab(0.105, 0.055, 0.57, 0.35, 0, 4.9, ink),
    slab(0.275, 0.12, 0.23, 0.221, 4.9, 16, steel),
    slab(0.04, 0.042, 0.7, 0.38, 20.9, 4.2, stone),
    slab(0.075, 0.065, 0.63, 0.32, 25.1, 1.2, ink),
    slab(0.078, 0.105, 0.625, 0.215, 26.3, 9.4, sleeper ? teal : silver),
    ...[0.148, 0.35, 0.547].map((x) =>
      slab(x, 0.316, 0.112, 0.014, 30.7, 3.2, glass),
    ),
    slab(0.087, 0.312, 0.61, 0.019, 27.8, 1.8, sleeper ? gold : coral),
  ]);
}
const bench = prop(1.42, 0.54, [
  ...[0.12, 1.12].map((x) => slab(x, 0.08, 0.19, 0.37, 0, 13, ink)),
  slab(0.03, 0.044, 1.36, 0.465, 13, 3.8, steel),
  ...[0.048, 0.513, 0.978].flatMap((x) => [
    slab(x, 0.049, 0.419, 0.45, 16.8, 4.6, teal),
    slab(x, 0.048, 0.419, 0.11, 21.4, 8.2, teal),
    slab(x + 0.018, 0.067, 0.38, 0.09, 29.6, 1.2, stone),
  ]),
]);

export const tutorialStationCartoonAssets = Object.freeze({
  "rail-ticket-window": ticket,
  "map-board": mapBoard,
  "departure-clock": clock,
  "carriage-card": model(false),
  "sleeper-card": model(true),
  "wait-room": door(teal),
  exit: door(ink),
  "beijing-departure": door(coral),
  "station-seating-a": bench,
  "station-seating-b": bench,
});
