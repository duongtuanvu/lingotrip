import type { FurnitureAsset, Slab } from "./projected-furniture.ts";
import { slab } from "./projected-furniture.ts";

const cream = ["#fff5df", "#e8dbc8", "#c9b8a9"] as const;
const pearl = ["#e9f4ed", "#bfdbd3", "#8fb6b1"] as const;
const silver = ["#ddedec", "#abc9cd", "#799fa9"] as const;
const ocean = ["#507d9c", "#365b77", "#243e58"] as const;
const jade = ["#90dfce", "#50b2a2", "#398786"] as const;
const mint = ["#e2fff1", "#c3e9d9", "#90cfc3"] as const;
const amber = ["#ffe396", "#eeb855", "#b88333"] as const;
const coral = ["#f4b292", "#df8069", "#ad534e"] as const;
const glass = ["#b9def0", "#7babc7", "#527b9b"] as const;
const display = ["#6da6b5", "#467286", "#315369"] as const;

const asset = (w: number, d: number, parts: Slab[]): FurnitureAsset => ({
  w,
  d,
  parts,
});

const carriage = asset(3.6, 1.27, [
  slab(0.12, 0.06, 3.36, 1.15, 0, 7, ocean),
  slab(0, 0, 3.6, 1.27, 7, 47, pearl),
  slab(0.04, 1.25, 3.52, 0.02, 16, 5, jade),
  ...[0.23, 1.31, 2.68].flatMap((x) => [
    slab(x, 1.254, 0.67, 0.015, 30, 17, ocean),
    slab(x + 0.035, 1.268, 0.6, 0.012, 31, 14, glass),
    slab(x + 0.057, 1.278, 0.52, 0.004, 42, 1.4, mint),
  ]),
  slab(2.07, 1.253, 0.56, 0.022, 9, 41, ocean),
  slab(2.105, 1.273, 0.48, 0.012, 10, 40, silver),
  slab(2.21, 1.285, 0.26, 0.012, 30, 13, glass),
  slab(2.335, 1.295, 0.018, 0.008, 11, 38, ocean),
  slab(0.065, 0.05, 3.47, 1.17, 54, 3, silver),
  slab(0.12, 0.11, 3.36, 1.05, 57, 3, cream),
]);

// A low tray and receipt slot differentiate the vending machine from the
// slimmer fare reader. The footprint still belongs to the legacy geometry.
const vending = asset(0.64, 0.64, [
  slab(0.035, 0.04, 0.57, 0.56, 0, 5, ocean),
  slab(0, 0, 0.64, 0.64, 5, 39, jade),
  slab(0.036, 0.012, 0.568, 0.61, 44, 3, mint),
  slab(0.09, 0.615, 0.46, 0.024, 23, 17, ocean),
  slab(0.12, 0.637, 0.4, 0.011, 25, 13, display),
  slab(0.16, 0.645, 0.32, 0.006, 32, 2, mint),
  slab(0.19, 0.645, 0.25, 0.006, 28, 1.4, silver),
  slab(0.14, 0.617, 0.25, 0.022, 16, 3, cream),
  slab(0.2, 0.638, 0.16, 0.006, 17, 1, ocean),
  slab(0.43, 0.617, 0.11, 0.02, 15, 5, amber),
  // A contrasting protruding paper ticket distinguishes the tray from a reader.
  slab(0.13, 0.606, 0.38, 0.046, 7, 5.7, ocean),
  slab(0.215, 0.636, 0.21, 0.017, 9.7, 2.7, cream),
  slab(0.246, 0.65, 0.145, 0.005, 10.4, 0.65, coral),
]);

const fareReader = asset(0.64, 0.64, [
  slab(0.085, 0.075, 0.47, 0.49, 0, 4, ocean),
  slab(0.135, 0.115, 0.37, 0.41, 4, 25, silver),
  slab(0.082, 0.079, 0.48, 0.49, 29, 7, ocean),
  slab(0.11, 0.119, 0.42, 0.38, 36, 4, jade),
  slab(0.167, 0.324, 0.3, 0.105, 40, 0.9, mint),
  slab(0.217, 0.51, 0.205, 0.022, 22, 3, amber),
]);

const gate = asset(1.55, 0.55, [
  ...[0, 1.17].flatMap((x) => [
    slab(x + 0.012, 0.025, 0.356, 0.51, 0, 4, ocean),
    slab(x, 0, 0.38, 0.55, 4, 23, silver),
    slab(x + 0.018, 0.02, 0.344, 0.51, 27, 4, ocean),
    slab(x + 0.069, 0.31, 0.242, 0.16, 31, 1.4, jade),
    slab(x + 0.154, 0.537, 0.065, 0.014, 19, 3.8, mint),
  ]),
  slab(0.42, 0.22, 0.71, 0.092, 12, 8, glass),
  slab(0.42, 0.23, 0.71, 0.065, 20, 1.7, jade),
]);

const staffCounter = asset(1.42, 0.73, [
  slab(0.05, 0.045, 1.32, 0.64, 0, 5, ocean),
  slab(0, 0, 1.42, 0.73, 5, 24, jade),
  slab(0.14, 0.698, 1.14, 0.035, 10, 11, ocean),
  slab(0.27, 0.73, 0.88, 0.015, 15, 2, mint),
  slab(0, 0, 1.42, 0.73, 29, 4, silver),
  slab(0.025, 0.018, 1.37, 0.69, 33, 2, cream),
  slab(0.94, 0.21, 0.3, 0.27, 35, 3, ocean),
  slab(0.98, 0.2, 0.22, 0.045, 38, 9, display),
]);

const seats = asset(1.5, 0.55, [
  ...[0.08, 1.26].map((x) => slab(x, 0.1, 0.13, 0.35, 0, 11, ocean)),
  slab(0, 0.06, 1.5, 0.44, 10, 4, silver),
  ...[0.03, 0.52, 1.01].flatMap((x) => [
    slab(x, 0.04, 0.46, 0.42, 14, 5, amber),
    slab(x, 0.02, 0.46, 0.12, 19, 14, amber),
    slab(x + 0.029, 0.01, 0.4, 0.12, 33, 1.8, cream),
  ]),
]);

const alarm = asset(0.38, 0.45, [
  slab(0.057, 0.083, 0.266, 0.28, 0, 5, ocean),
  slab(0.11, 0.12, 0.16, 0.19, 5, 29, silver),
  slab(0, 0.16, 0.38, 0.29, 28, 17, coral),
  slab(0.095, 0.435, 0.19, 0.02, 31, 10, cream),
  slab(0.132, 0.452, 0.116, 0.013, 33, 6, coral),
]);

export const stationCartoonAssets = Object.freeze({
  train: carriage,
  "station-car-west": carriage,
  "station-car-east": carriage,
  "ticket-machine": vending,
  "ticket-control": fareReader,
  "card-gate": gate,
  "staff-counter": staffCounter,
  "priority-seats": seats,
  "assistance-alarm": alarm,
});
