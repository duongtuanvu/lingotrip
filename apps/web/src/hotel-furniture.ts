/**
 * Each piece is constructed in the floor's two world axes and lifted only
 * vertically. The same declared rectangle drives navigation, contact and art.
 */
import {
  createFurnitureRenderer,
  slab as box,
  type FurnitureAsset,
} from "./projected-furniture.ts";

const wood = ["#ecdbc3", "#ae9479", "#8e775f"] as const;
const quartz = ["#deeced", "#9cb6be", "#718e9d"] as const;
const teal = ["#9dd0c2", "#5f9a8f", "#477c77"] as const;
const cushion = ["#badfd4", "#86b6ab", "#6b9d93"] as const;
const midnight = ["#7592a0", "#476476", "#385667"] as const;
const gold = ["#f1d88b", "#be9851", "#966e3e"] as const;
const cream = ["#f6f0dc", "#cec3ac", "#aa9d87"] as const;
const steel = ["#c7dce0", "#8ba7af", "#627e8a"] as const;
const seat = (d: number) => [
  box(0, 0, 0.98, d, 0, 8, midnight),
  box(0, 0, 0.98, d, 8, 12, teal),
  box(0, 0.1, 0.27, d - 0.2, 20, 28, teal),
  box(0, 0, 0.98, 0.16, 20, 13, teal),
  box(0, d - 0.16, 0.98, 0.16, 20, 13, teal),
  ...Array.from({ length: d > 1 ? 2 : 1 }, (_, i) => {
    const width = (d - 0.38) / (d > 1 ? 2 : 1);
    return box(0.32, 0.19 + i * width, 0.58, width - 0.025, 20, 5, cushion);
  }),
];
const shelf = () => [
  box(0, 0, 1.3, 0.62, 0, 8, midnight),
  box(0, 0, 1.3, 0.13, 8, 59, quartz),
  box(0, 0.12, 0.1, 0.5, 8, 59, quartz),
  box(1.2, 0.12, 0.1, 0.5, 8, 59, quartz),
  ...[10, 28, 46, 64].map((z) => box(0.1, 0.12, 1.1, 0.5, z, 3, quartz)),
  ...[13, 31, 49].flatMap((z, i) => [
    box(0.18, 0.17, 0.38, 0.37, z, 8, i === 1 ? teal : cream),
    box(0.7, 0.18, 0.36, 0.32, z, 7, i === 2 ? steel : cream),
  ]),
];
const reception = [
  box(0, 0, 4.3, 0.95, 0, 29, wood),
  box(0.05, 0.02, 4.21, 0.89, 29, 5, cream),
  box(0.06, 0.9, 4.16, 0.05, 5, 4, midnight),
  box(0.1, 0.91, 4.12, 0.045, 23, 2, gold),
];
const phone = {
  w: 0.36,
  d: 0.36,
  parts: [
    box(0, 0, 0.36, 0.36, 0, 4, midnight),
    box(0.02, 0.01, 0.31, 0.11, 4, 5, midnight),
    box(0.13, 0.17, 0.18, 0.12, 4, 1, steel),
  ],
};
const form = {
  w: 0.42,
  d: 0.34,
  parts: [
    box(0, 0, 0.42, 0.34, 0, 3, midnight),
    box(0.036, 0.031, 0.34, 0.28, 3, 1, cream),
    box(0.1, 0.12, 0.21, 0.015, 4, 1, steel),
    box(0.1, 0.18, 0.21, 0.015, 4, 1, steel),
  ],
};
const terminal = {
  w: 0.49,
  d: 0.36,
  parts: [
    box(0, 0, 0.49, 0.36, 0, 3, midnight),
    box(0.07, 0.04, 0.32, 0.13, 3, 12, midnight),
    box(0.11, 0.16, 0.24, 0.015, 6, 6, steel),
  ],
};
const assets: Record<string, FurnitureAsset> = {
  "guest-form": form,
  "stay-service-card": form,
  "room-assistance": phone,
  "service-phone": phone,
  "guest-services": terminal,
  "maintenance-desk": terminal,
  "key-card-stand": {
    w: 0.4,
    d: 0.32,
    parts: [
      box(0, 0, 0.4, 0.32, 0, 4, midnight),
      box(0.016, 0.04, 0.17, 0.21, 4, 3, gold),
      box(0.22, 0.06, 0.13, 0.14, 4, 6, steel),
    ],
  },
  "rate-display": {
    w: 0.66,
    d: 0.37,
    parts: [
      box(0.1, 0.08, 0.46, 0.26, 0, 3, midnight),
      box(0.29, 0.15, 0.07, 0.07, 3, 11, steel),
      box(0, 0.14, 0.66, 0.09, 14, 21, midnight),
      box(0.08, 0.225, 0.49, 0.015, 20, 3, steel),
      box(0.08, 0.225, 0.41, 0.015, 26, 3, cream),
    ],
  },
  "lobby-seats": { w: 0.98, d: 1.88, parts: seat(1.88) },
  "hotel-chair-west": { w: 0.98, d: 0.91, parts: seat(0.91) },
  "hotel-coffee-table": {
    w: 0.72,
    d: 0.75,
    parts: [
      ...[0.07, 0.53].flatMap((x) =>
        [0.07, 0.56].map((y) => box(x, y, 0.1, 0.1, 0, 17, midnight)),
      ),
      box(0, 0, 0.72, 0.75, 17, 5, wood),
      box(0.19, 0.17, 0.29, 0.32, 22, 2, teal),
    ],
  },
  "front-desk": { w: 4.3, d: 0.95, parts: reception },
  counter: { w: 1.3, d: 0.62, parts: shelf() },
  "room-supplies": { w: 1.3, d: 0.62, parts: shelf() },
  "linen-cart": {
    w: 1.03,
    d: 0.69,
    parts: [
      box(0.08, 0.06, 0.86, 0.57, 0, 7, midnight),
      box(0, 0, 1.03, 0.69, 7, 21, quartz),
      box(0.07, 0.07, 0.89, 0.55, 28, 3, wood),
      box(0.12, 0.13, 0.43, 0.4, 31, 8, cream),
      box(0.61, 0.16, 0.27, 0.35, 31, 5, cushion),
    ],
  },
  "washroom-display": {
    w: 1.22,
    d: 0.72,
    parts: [
      box(0, 0, 1.22, 0.17, 0, 65, quartz),
      box(0.15, 0.02, 0.92, 0.17, 37, 24, steel),
      box(0.02, 0.12, 1.18, 0.6, 0, 28, wood),
      box(0, 0.12, 1.22, 0.6, 28, 6, quartz),
      box(0.3, 0.31, 0.62, 0.32, 34, 2, steel),
      box(0.56, 0.22, 0.07, 0.07, 34, 14, midnight),
    ],
  },
  // The NPC's label, ID and conversation are unchanged; in this preview
  // only, a desk bell represents the employee instead of a second avatar.
  wang: {
    w: 0.32,
    d: 0.28,
    parts: [
      box(0, 0, 0.32, 0.28, 0, 3, midnight),
      box(0.025, 0.02, 0.27, 0.23, 3, 5, gold),
      box(0.085, 0.07, 0.16, 0.14, 8, 6, gold),
      box(0.135, 0.11, 0.06, 0.06, 14, 3, cream),
    ],
  },
};

const renderer = createFurnitureRenderer("hotel-geo-v2-", assets, 0x486477);
export const hotelFurnitureSize = renderer.size;
export const hotelFurnitureImage = renderer.image;
export const paintFurnitureContact = renderer.contact;
