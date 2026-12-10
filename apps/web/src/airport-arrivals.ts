import type Phaser from "phaser";
import { type Point, type World } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";
import { spatialNavigation } from "./market-navigation.ts";
import {
  createFurnitureRenderer,
  slab,
  type FurnitureAsset,
} from "./projected-furniture.ts";

const navy = ["#4d667d", "#304b64", "#243b53"] as const;
const steel = ["#e8f0f2", "#aabfc9", "#849eab"] as const;
const glass = ["#a4c7d9", "#6997b1", "#4c7490"] as const;
const slate = ["#748e9a", "#526676", "#3e5262"] as const;
const charcoal = ["#647683", "#404e5e", "#344552"] as const;
const signal = ["#f6d783", "#c7a151", "#9e7b38"] as const;
const teal = ["#a8d2c9", "#628d91", "#457573"] as const;
const coral = ["#db9a9b", "#b6737a", "#905c6c"] as const;
const light = ["#edf2e9", "#c6d3cf", "#9caeac"] as const;

const suitcase = (
  x: number,
  y: number,
  z: number,
  color: FurnitureAsset["parts"][number]["paint"],
) => [
  slab(x, y, 0.38, 0.27, z, 12, color),
  slab(x + 0.12, y + 0.08, 0.14, 0.055, z + 12, 3, charcoal),
];
const reclaimBelt: FurnitureAsset = {
  w: 3.5,
  d: 1.47,
  parts: [
    slab(0.12, 0.15, 3.25, 1.17, 0, 12, slate),
    slab(0, 0, 3.5, 1.47, 12, 5, steel),
    slab(0.12, 0.13, 3.26, 1.21, 17, 2, charcoal),
    ...Array.from({ length: 19 }, (_, i) =>
      slab(0.17 + i * 0.17, 0.21, 0.024, 1.04, 19, 0.5, slate),
    ),
    slab(0.68, 0.47, 2.16, 0.53, 19, 3, navy),
    ...suitcase(0.32, 0.98, 19, coral),
    ...suitcase(1.61, 1.01, 19, teal),
    ...suitcase(2.93, 0.4, 19, signal),
  ],
};
const trolley: FurnitureAsset = {
  w: 0.75,
  d: 0.46,
  parts: [
    ...[0.05, 0.6].map((x) => slab(x, 0.3, 0.1, 0.1, 0, 6, charcoal)),
    slab(0, 0.04, 0.75, 0.36, 6, 4, steel),
    slab(0.04, 0.04, 0.06, 0.06, 10, 25, slate),
    slab(0.04, 0.34, 0.06, 0.06, 10, 25, slate),
    slab(0.02, 0.015, 0.1, 0.41, 34, 5, teal),
    ...suitcase(0.21, 0.08, 10, teal),
  ],
};
const desk = (w: number, accent = teal): FurnitureAsset => ({
  w,
  d: 0.83,
  parts: [
    slab(0.08, 0.07, w - 0.16, 0.69, 0, 6, slate),
    slab(0, 0.02, w, 0.79, 6, 25, steel),
    slab(0, 0, w, 0.83, 31, 5, light),
    slab(0.12, 0.796, w - 0.24, 0.025, 12, 5, accent),
    slab(0.16, 0.13, 0.47, 0.12, 36, 14, navy),
    slab(0.18, 0.246, 0.43, 0.02, 38, 9, glass),
  ],
});
const information = (w = 0.76, height = 51): FurnitureAsset => ({
  w,
  d: 0.36,
  parts: [
    slab(w / 2 - 0.19, 0.02, 0.38, 0.32, 0, 5, slate),
    slab(w / 2 - 0.07, 0.08, 0.14, 0.18, 5, height - 23, steel),
    slab(0, 0.045, w, 0.16, height - 20, 20, navy),
    ...[0, 1, 2].map((row) =>
      slab(
        0.11,
        0.205,
        w - 0.22 - row * 0.08,
        0.018,
        height - 15 + row * 4,
        1.8,
        row === 2 ? signal : light,
      ),
    ),
  ],
});
const bench: FurnitureAsset = {
  w: 1.82,
  d: 0.57,
  parts: [
    ...[0.05, 0.84, 1.65].map((x) => slab(x, 0.11, 0.11, 0.34, 0, 12, slate)),
    ...[0.01, 0.62, 1.23].flatMap((x) => [
      slab(x, 0, 0.58, 0.49, 12, 5, teal),
      slab(x, 0, 0.58, 0.13, 17, 18, teal),
    ]),
  ],
};
const doorway = (express: boolean): FurnitureAsset => ({
  w: 2.16,
  d: 0.63,
  parts: [
    slab(0, 0.03, 2.16, 0.58, 0, 3, slate),
    slab(0, 0, 0.21, 0.63, 3, 77, steel),
    slab(1.95, 0, 0.21, 0.63, 3, 77, steel),
    slab(0, 0, 2.16, 0.63, 77, 14, express ? navy : slate),
    slab(0.28, 0.62, 1.6, 0.02, 78, 4, signal),
    ...(express
      ? Array.from({ length: 4 }, (_, i) =>
          slab(
            0.28,
            0.045 + 0.112 * i,
            1.6,
            0.11,
            3,
            8 - i * 1.5,
            i % 2 ? slate : charcoal,
          ),
        )
      : [slab(0, 0.035, 2.16, 0.14, 5, 50, glass)]),
  ],
});
const assets: Record<string, FurnitureAsset> = {
  // The legacy terminal represents the concourse architecture itself.
  terminal: {
    w: 2.25,
    d: 0.34,
    parts: [
      slab(0.04, 0.04, 0.19, 0.22, 0, 62, steel),
      slab(2.02, 0.04, 0.19, 0.22, 0, 62, steel),
      slab(0, 0, 2.25, 0.34, 60, 9, navy),
    ],
  },
  carousel: reclaimBelt,
  "reclaim-belt-2": reclaimBelt,
  "bags-info": information(0.78, 58),
  "carry-on-stand": trolley,
  "trolley-parking-1": trolley,
  "trolley-parking-2": trolley,
  "check-in-counter": desk(2.15),
  "airline-help": desk(2.05),
  "bag-help": desk(1.7),
  "document-holder": {
    w: 0.64,
    d: 0.43,
    parts: [
      slab(0.07, 0.05, 0.5, 0.31, 0, 24, steel),
      slab(0, 0, 0.64, 0.43, 24, 4, navy),
      slab(0.09, 0.045, 0.46, 0.34, 28, 2, light),
      slab(0.18, 0.18, 0.28, 0.015, 30, 1, glass),
    ],
  },
  "boarding-display": information(1.07, 63),
  "flight-status": information(1.18, 56),
  "connection-info": information(0.86, 54),
  "cabin-guide": information(0.68, 48),
  "seat-guide": information(0.84, 50),
  "route-screen": information(0.88, 49),
  "weather-screen": information(0.79, 50),
  "waiting-area": bench,
  "waiting-bench-2": bench,
  "announcement-speaker": {
    w: 0.49,
    d: 0.36,
    parts: [
      slab(0.13, 0.07, 0.23, 0.24, 0, 48, steel),
      slab(0, 0.09, 0.49, 0.23, 48, 13, navy),
      slab(0.08, 0.319, 0.33, 0.02, 52, 5, slate),
    ],
  },
  "contact-console": desk(0.84),
  "water-station": {
    w: 0.72,
    d: 0.55,
    parts: [
      slab(0, 0, 0.72, 0.55, 0, 25, steel),
      slab(0, 0, 0.72, 0.55, 25, 4, navy),
      slab(0.09, 0.1, 0.54, 0.34, 29, 2, glass),
      slab(0.32, 0.12, 0.08, 0.09, 31, 9, slate),
    ],
  },
  planter: {
    w: 0.75,
    d: 0.62,
    parts: [
      slab(0, 0, 0.75, 0.62, 0, 10, navy),
      slab(0.1, 0.1, 0.55, 0.42, 10, 2, charcoal),
      ...[0.16, 0.31, 0.47].map((x, i) =>
        slab(x, 0.18, 0.18, 0.23, 12, 16 + i * 6, teal),
      ),
    ],
  },
  "express-gate": doorway(true),
  taxi: doorway(false),
};
export const airportFurniture = createFurnitureRenderer(
  "pek-arrivals-geo-v1-",
  assets,
  0x42596a,
);

export const usesLayeredAirport = (id: string, search: string) =>
  id === "pek-arrivals" &&
  new URLSearchParams(search).get("airport") !== "legacy";

const positions: Readonly<Record<string, Point>> = {
  terminal: { x: 4.28, y: 0.63 },
  carousel: { x: 10.8, y: 2.68 },
  planter: { x: 15.04, y: 9.48 },
  mei: { x: 6.13, y: 4.93 },
  zhang: { x: 12.73, y: 6.95 },
  liu: { x: 12.19, y: 9.24 },
  "bags-info": { x: 9.55, y: 4.04 },
  "express-gate": { x: 5.5, y: 11.18 },
  taxi: { x: 13.55, y: 11.18 },
  "boarding-display": { x: 2.16, y: 1.76 },
  "flight-status": { x: 2.23, y: 3.12 },
  "check-in-counter": { x: 4.13, y: 2.6 },
  "bag-help": { x: 12.78, y: 5.42 },
  "connection-info": { x: 14.23, y: 4.9 },
  "seat-guide": { x: 2.09, y: 5.66 },
  "cabin-guide": { x: 2.08, y: 7.06 },
  "carry-on-stand": { x: 4.58, y: 3.83 },
  "document-holder": { x: 3.27, y: 3.75 },
  "waiting-area": { x: 10.72, y: 6.97 },
  "airline-help": { x: 4.53, y: 5.92 },
  "announcement-speaker": { x: 10.29, y: 8.29 },
  "route-screen": { x: 6.39, y: 2.15 },
  "weather-screen": { x: 14.79, y: 6.27 },
  "contact-console": { x: 2.14, y: 8.69 },
  "water-station": { x: 10.65, y: 9.67 },
};
const decoration: readonly {
  id: string;
  kind: "building";
  x: number;
  y: number;
}[] = [
  { id: "reclaim-belt-2", kind: "building", x: 12.08, y: 1.01 },
  { id: "waiting-bench-2", kind: "building", x: 9.43, y: 6.12 },
  { id: "trolley-parking-1", kind: "building", x: 14.78, y: 2.22 },
  { id: "trolley-parking-2", kind: "building", x: 14.78, y: 3.19 },
];

export function airportArrivals(base: World): World {
  const entities = [
    ...base.entities.map((e) => ({ ...e, ...positions[e.id] })),
    ...decoration,
  ];
  return spatialNavigation(
    { ...base, entities },
    [
      {
        left: 0.48,
        top: 0.42,
        right: base.width - 0.48,
        bottom: base.height - 0.54,
      },
    ],
    Object.fromEntries(
      entities.flatMap((e) => {
        const size = airportFurniture.size(e.id);
        return size && e.kind !== "portal" ? [[e.id, size] as const] : [];
      }),
    ),
  );
}

export function paintAirportArrivals(
  scene: Phaser.Scene,
  world: World,
  cartoon = false,
) {
  const ground = scene.add.graphics().setDepth(-24);
  const poly = (x: number, y: number, w: number, d: number) =>
    [
      { x, y },
      { x: x + w, y },
      { x: x + w, y: y + d },
      { x, y: y + d },
    ].map(layerProject);
  for (let y = 0; y < world.height; y++)
    for (let x = 0; x < world.width; x++)
      ground
        .fillStyle(
          cartoon
            ? (x + y) % 2
              ? 0xe6dfd2
              : 0xf1e9da
            : (x + y) % 2
              ? 0xdde8ee
              : 0xe7eff4,
        )
        .fillPoints(poly(x, y, 1, 1), true)
        .lineStyle(0.75, cartoon ? 0x9d9585 : 0x8ba5b3, 0.42)
        .strokePoints(poly(x, y, 1, 1), true);
  const lanes = scene.add.graphics().setDepth(-23);
  const strip = (
    x: number,
    y: number,
    w: number,
    d: number,
    tint: number,
    alpha = 1,
  ) => lanes.fillStyle(tint, alpha).fillPoints(poly(x, y, w, d), true);
  // The clear central aisle leads directly from the front departures to the two counters.
  strip(7.13, 0.44, 1.9, 10.2, cartoon ? 0xa8c6c4 : 0x9bbdce, 0.38);
  strip(7.13, 0.44, 0.035, 10.5, 0x6b8ea4, 0.55);
  strip(8.99, 0.44, 0.035, 10.5, 0x6b8ea4, 0.55);
  strip(1.1, 1.06, 5.5, 6.55, 0xbad9d9, 0.42);
  strip(9.25, 0.49, 6.15, 3.94, cartoon ? 0xb1c4cc : 0xaec5d5, 0.5);
  strip(10.2, 4.72, 5.06, 1.43, 0xdabf91, 0.29);
  if (cartoon) {
    strip(0.24, 0.16, world.width - 0.48, 1.07, 0xfff4d6, 0.29);
    strip(0.65, 1.11, world.width - 1.3, 0.37, 0xfff4d6, 0.11);
  }
  // Waiting tiles and trolley bays don't take floor space from the aisle.
  strip(8.85, 5.74, 3.1, 1.63, 0xaec5d5, 0.29);
  for (let y = 1.7; y < 3.68; y += 0.31)
    strip(14.37, y, 0.79, 0.025, 0xc9a967, 0.7);
  for (const [x, c] of [
    [5.5, 0x2471a0],
    [13.55, 0x7b8a90],
  ] as const) {
    strip(x - 1.1, 9.87, 2.2, 1.62, c, 0.34);
    strip(x - 1.1, 9.83, 2.2, 0.06, c, 0.87);
    if (cartoon) {
      // Painted floor arrows distinguish the two exit lanes without adding walls.
      const arrow = [
        { x: x - 0.08, y: 10.11 },
        { x: x + 0.08, y: 10.11 },
        { x: x + 0.08, y: 10.83 },
        { x: x + 0.29, y: 10.83 },
        { x, y: 11.2 },
        { x: x - 0.29, y: 10.83 },
        { x: x - 0.08, y: 10.83 },
      ].map(layerProject);
      lanes.fillStyle(0xfff8e6, 0.92).fillPoints(arrow, true);
    }
  }
  const wall = scene.add.graphics().setDepth(-17);
  const vertical = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    low: number,
    high: number,
    color: number,
    alpha = 1,
  ) => {
    const a = layerProject({ x: x1, y: y1 }),
      b = layerProject({ x: x2, y: y2 });
    wall.fillStyle(color, alpha).fillPoints(
      [
        { x: a.x, y: a.y - low },
        { x: b.x, y: b.y - low },
        { x: b.x, y: b.y - high },
        { x: a.x, y: a.y - high },
      ],
      true,
    );
  };
  for (let x = 0; x < world.width; x += 2) {
    vertical(x, 0, x + 2, 0, 0, 14, cartoon ? 0x9fb5ae : 0x91a9b7);
    vertical(x, 0, x + 2, 0, 14, 62, cartoon ? 0xcae4e8 : 0xb9dce9);
    vertical(
      x + 0.2,
      0,
      x + 0.93,
      0,
      35,
      53,
      cartoon ? 0xfff2dc : 0xe7f4f6,
      0.65,
    );
    vertical(x, 0, x + 2, 0, 14, 17, 0x6a8a9a);
    vertical(x, 0, x + 2, 0, 59, 64, 0x668593);
    vertical(x, 0, x + 0.057, 0, 14, 62, 0x6c8e9e);
    vertical(x + 1, 0, x + 1.037, 0, 14, 62, 0x86a7b7);
  }
  vertical(0, 0, 0, world.height, 0, 23, 0xb2c8d2);
  vertical(0, 0, 0, world.height, 22, 24, 0x698b9b);
  // Cutaway at front keeps both doors visible and physically connects the perimeter at each side.
  for (const [left, right] of [
    [0, 4.42],
    [6.58, 12.47],
    [14.63, world.width],
  ]) {
    vertical(left, 11.18, right, 11.18, 0, 13, 0xa2bac7);
    vertical(left, 11.18, right, 11.18, 12, 14, 0x6a8798);
  }
  for (const [id, label, bg] of [
    ["express-gate", "Airport Express", "#244c73"],
    ["taxi", "Taxi", "#405968"],
  ] as const) {
    const e = world.entities.find((item) => item.id === id)!;
    const p = layerProject(e);
    scene.add
      .text(p.x, p.y - 83, label, {
        fontFamily: "system-ui, sans-serif",
        fontStyle: "bold",
        fontSize: "12px",
        backgroundColor: bg,
        color: "#ffffff",
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(p.y + 1);
  }
}
