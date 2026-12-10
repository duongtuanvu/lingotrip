import { slab, type FurnitureAsset } from "./projected-furniture.ts";

const cream = ["#fff3da", "#e3d6bf", "#b9ac9c"] as const;
const oxblood = ["#c46866", "#a74b4f", "#773a47"] as const;
const red = ["#e88879", "#cb544e", "#9c3f43"] as const;
const navy = ["#56728e", "#385572", "#263d56"] as const;
const glass = ["#bce6ee", "#8bc0d1", "#6897b0"] as const;
const steel = ["#dce7e9", "#a9bdc5", "#7e9aa8"] as const;
const yellow = ["#fff0a7", "#edcf6b", "#aa893f"] as const;
const ink = ["#42536b", "#333f52", "#26364c"] as const;

const train: FurnitureAsset = {
  w: 3.65,
  d: 1.21,
  parts: [
    slab(0.085, 0.06, 3.48, 1.09, 0, 6, ink),
    slab(0, 0, 3.65, 1.21, 6, 45, cream),
    slab(0.045, 1.185, 3.56, 0.035, 7, 9, navy),
    slab(0.026, 1.19, 3.598, 0.031, 16, 6, red),
    ...[0.24, 1.34, 2.91].flatMap((x) => [
      slab(x, 1.19, 0.56, 0.04, 28, 17, ink),
      slab(x + 0.028, 1.228, 0.505, 0.018, 29.6, 13.8, glass),
      slab(x + 0.065, 1.243, 0.423, 0.01, 40.4, 1.1, steel),
    ]),
    slab(1.986, 1.19, 0.8, 0.055, 7, 41, ink),
    ...[2.021, 2.398].flatMap((x) => [
      slab(x, 1.239, 0.35, 0.019, 8, 38, red),
      slab(x + 0.046, 1.256, 0.259, 0.012, 28, 12, glass),
    ]),
    slab(0.065, 0.035, 3.52, 1.14, 51, 3.2, steel),
    slab(0.13, 0.079, 3.39, 1.04, 54, 3, cream),
  ],
};
const bench: FurnitureAsset = {
  w: 1.7,
  d: 0.68,
  parts: [
    ...[0.075, 1.47].map((x) => slab(x, 0.075, 0.154, 0.5, 0, 8.2, ink)),
    slab(0.036, 0.035, 1.628, 0.61, 8, 3, steel),
    ...[0.044, 0.587, 1.13].flatMap((x) => [
      slab(x, 0.063, 0.521, 0.55, 11, 6.5, oxblood),
      slab(x, 0.038, 0.521, 0.158, 17.5, 15, oxblood),
      slab(x + 0.035, 0.071, 0.45, 0.121, 32.5, 1.6, red),
    ]),
  ],
};
const kiosk: FurnitureAsset = {
  w: 0.72,
  d: 0.72,
  parts: [
    slab(0.04, 0.045, 0.64, 0.63, 0, 5.1, ink),
    slab(0, 0.015, 0.72, 0.69, 5, 36, navy),
    slab(0.046, 0.051, 0.628, 0.617, 41, 5.3, red),
    slab(0.11, 0.697, 0.5, 0.032, 25, 14, ink),
    slab(0.145, 0.726, 0.429, 0.018, 26.8, 10.4, glass),
    // Two on-screen choices and a low tray read separately at mobile zoom.
    slab(0.183, 0.741, 0.343, 0.009, 32, 2.8, cream),
    slab(0.183, 0.741, 0.291, 0.009, 28.5, 2.2, yellow),
    slab(0.484, 0.743, 0.042, 0.008, 28.5, 2.2, cream),
    slab(0.382, 0.715, 0.158, 0.026, 16, 5.4, yellow),
    slab(0.117, 0.716, 0.21, 0.028, 16, 2.5, cream),
    slab(0.211, 0.717, 0.217, 0.032, 8.6, 4.4, ink),
    slab(0.26, 0.745, 0.131, 0.014, 8.9, 2.7, cream),
  ],
};
const sign: FurnitureAsset = {
  w: 0.85,
  d: 0.5,
  parts: [
    slab(0.167, 0.099, 0.434, 0.3, 0, 5.6, steel),
    slab(0.348, 0.192, 0.103, 0.107, 5, 31, ink),
    slab(0, 0.153, 0.85, 0.163, 35, 17, ink),
    slab(0.066, 0.312, 0.593, 0.01, 42, 2.1, yellow),
    slab(0.663, 0.317, 0.108, 0.011, 40, 6, yellow),
  ],
};
const exit: FurnitureAsset = {
  w: 1.7,
  d: 0.64,
  parts: [
    ...[0, 1.46].flatMap((x) => [
      slab(x, 0.005, 0.24, 0.629, 0, 62, cream),
      ...[9, 18, 27, 36, 45, 54].map((h) =>
        slab(x + 0.02, 0.628, 0.2, 0.016, h, 1.25, oxblood),
      ),
    ]),
    slab(0, 0, 1.7, 0.64, 62, 8.5, oxblood),
    slab(0.228, 0.599, 1.244, 0.055, 55, 9, ink),
    slab(0.32, 0.65, 1.065, 0.022, 59, 2.4, yellow),
  ],
};

export const londonTubeCartoonAssets = Object.freeze({
  "tube-car-west": train,
  "tube-car-east": train,
  "tube-bench": bench,
  "ticket-kiosk": kiosk,
  "way-out": sign,
  "to-cafe": exit,
});
