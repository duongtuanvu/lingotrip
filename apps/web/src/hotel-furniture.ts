/**
 * Each piece is constructed in the floor's two world axes and lifted only
 * vertically. The same declared rectangle drives navigation, contact and art.
 */
import type Phaser from "phaser";
import type { Point } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";

type Slab = {
  x: number;
  y: number;
  w: number;
  d: number;
  z: number;
  h: number;
  paint: readonly [string, string, string];
};
const wood = ["#ecdbc3", "#ae9479", "#8e775f"] as const;
const quartz = ["#deeced", "#9cb6be", "#718e9d"] as const;
const teal = ["#9dd0c2", "#5f9a8f", "#477c77"] as const;
const cushion = ["#badfd4", "#86b6ab", "#6b9d93"] as const;
const midnight = ["#7592a0", "#476476", "#385667"] as const;
const gold = ["#f1d88b", "#be9851", "#966e3e"] as const;
const cream = ["#f6f0dc", "#cec3ac", "#aa9d87"] as const;
const steel = ["#c7dce0", "#8ba7af", "#627e8a"] as const;
const box = (
  x: number,
  y: number,
  w: number,
  d: number,
  z: number,
  h: number,
  paint: Slab["paint"],
): Slab => ({ x, y, w, d, z, h, paint });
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
const assets: Record<string, { w: number; d: number; parts: Slab[] }> = {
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

export function hotelFurnitureSize(id: string) {
  const a = assets[id];
  return a ? { halfX: a.w / 2, halfY: a.d / 2 } : undefined;
}
function slabPoints(s: Slab, center: Point, lift: number) {
  const { x, y, w, d } = s;
  return [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + d },
    { x, y: y + d },
  ].map((p) => {
    const ground = layerProject({ x: p.x - center.x, y: p.y - center.y });
    return { x: ground.x, y: ground.y - lift };
  });
}
export function hotelFurnitureImage(
  scene: Phaser.Scene,
  id: string,
  at: Point,
  lift: number,
) {
  const a = assets[id];
  if (!a) return;
  const key = "hotel-geo-v2-" + id;
  const origin = { x: 128, y: 116 };
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, 256, 192);
    if (!texture) return;
    const ctx = texture.getContext();
    const center = { x: a.w / 2, y: a.d / 2 };
    const poly = (points: Point[], color: string) => {
      ctx.beginPath();
      points.forEach((p, i) =>
        i
          ? ctx.lineTo(p.x + origin.x, p.y + origin.y)
          : ctx.moveTo(p.x + origin.x, p.y + origin.y),
      );
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };
    for (const s of a.parts) {
      const low = slabPoints(s, center, s.z);
      const high = slabPoints(s, center, s.z + s.h);
      poly([high[1], high[2], low[2], low[1]], s.paint[2]);
      poly([high[2], high[3], low[3], low[2]], s.paint[1]);
      poly(high, s.paint[0]);
    }
    texture.refresh();
  }
  return scene.add
    .image(at.x, at.y - lift, key)
    .setOrigin(origin.x / 256, origin.y / 192)
    .setDepth(at.y);
}
export function paintFurnitureContact(
  scene: Phaser.Scene,
  id: string,
  p: Point,
) {
  const a = assets[id];
  if (!a) return;
  const x = a.w / 2;
  const y = a.d / 2;
  scene.add
    .graphics()
    .setDepth(-10)
    .fillStyle(0x486477, 0.21)
    .fillPoints(
      [
        { x: -x - 0.03, y: -y },
        { x: x + 0.07, y: -y },
        { x: x + 0.07, y: y + 0.07 },
        { x: -x - 0.03, y: y + 0.07 },
      ].map((q) => {
        const c = layerProject(q);
        return { x: p.x + c.x, y: p.y + c.y };
      }),
      true,
    );
}
