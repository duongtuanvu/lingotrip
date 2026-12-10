import { lifeFactory } from "../../../packages/core/life-factory-world.ts";
import { lifeOffice } from "../../../packages/core/life-office-world.ts";
import { lifeHome } from "../../../packages/core/life-worlds.ts";
import { useCartoonArt } from "./visual-defaults.ts";
import type Phaser from "phaser";
import type { Point, World } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";
import { dongchengCartoonAssets } from "./dongcheng-cartoon-assets.ts";
import { spatialNavigation } from "./market-navigation.ts";
import {
  createFurnitureRenderer,
  slab,
  type FurnitureAsset,
} from "./projected-furniture.ts";

const concrete = ["#dde4e4", "#abbdc3", "#899ea6"] as const;
const dark = ["#687d86", "#405e6b", "#2d4654"] as const;
const glass = ["#c8efee", "#8ab7be", "#608c9c"] as const;
const jade = ["#a0cfc0", "#499a8b", "#267268"] as const;
const coral = ["#f7bb8f", "#cf7b60", "#9e5545"] as const;
const light = ["#fff6de", "#efdfb9", "#ccb98f"] as const;
const blue = ["#9cd6f6", "#468fc0", "#23668d"] as const;
const grass = ["#afd39d", "#7bac7c", "#53855f"] as const;

function frontage(
  w: number,
  d: number,
  h: number,
  trim: typeof jade | typeof coral | typeof blue,
): FurnitureAsset {
  const door = w / 2;
  return {
    w,
    d,
    parts: [
      slab(0, 0, w, d, 0, h, concrete),
      ...Array.from({ length: Math.floor((h - 36) / 19) }, (_, i) => [
        slab(0.12, d, w - 0.24, 0.03, 36 + i * 19, 12, glass),
        ...Array.from({ length: Math.ceil(w / 0.63) - 1 }, (_, j) =>
          slab(0.4 + j * 0.55, d, 0.055, 0.06, 36 + i * 19, 12, dark),
        ),
      ]).flat(),
      slab(0.05, d, w - 0.1, 0.06, 0, 28, dark),
      slab(0.16, d + 0.06, w - 0.32, 0.02, 4, 17, glass),
      slab(door - 0.52, d + 0.08, 1.04, 0.1, 0, 24, trim),
      slab(door - 0.42, d + 0.2, 0.84, 0.04, 1, 20, dark),
      slab(door - 0.36, d + 0.25, 0.72, 0.035, 4, 16, glass),
      slab(door - 0.015, d + 0.3, 0.03, 0.02, 1, 22, dark),
      slab(0, d - 0.05, w, 0.65, 25, 6, trim),
      slab(door - 0.46, d + 0.6, 0.92, 0.03, 26, 3, light),
      slab(0.12, 0.15, w - 0.24, d - 0.28, h, 4, dark),
    ],
  };
}
function sign(trim: typeof jade | typeof coral | typeof blue): FurnitureAsset {
  return {
    w: 0.54,
    d: 0.28,
    parts: [
      slab(0.18, 0.06, 0.16, 0.16, 0, 34, dark),
      slab(0, 0.06, 0.54, 0.16, 28, 14, trim),
      slab(0.08, 0.23, 0.38, 0.025, 33, 4, light),
    ],
  };
}
const lamp: FurnitureAsset = {
  w: 0.4,
  d: 0.42,
  parts: [
    slab(0.09, 0.14, 0.22, 0.18, 0, 4, dark),
    slab(0.17, 0.22, 0.06, 0.06, 4, 54, dark),
    slab(0.11, 0.12, 0.26, 0.2, 56, 3, dark),
    slab(0.14, 0.14, 0.2, 0.16, 53, 3, light),
  ],
};
const planter: FurnitureAsset = {
  w: 0.84,
  d: 0.7,
  parts: [
    slab(0, 0, 0.84, 0.7, 0, 7, concrete),
    slab(0.08, 0.08, 0.68, 0.54, 7, 3, grass),
    slab(0.36, 0.28, 0.14, 0.14, 10, 25, coral),
    slab(0.06, 0.06, 0.72, 0.62, 26, 19, grass),
  ],
};
const signals: FurnitureAsset = {
  w: 0.44,
  d: 0.46,
  parts: [
    slab(0.14, 0.16, 0.16, 0.19, 0, 4, concrete),
    slab(0.194, 0.22, 0.065, 0.065, 4, 52, dark),
    slab(0.1, 0.19, 0.27, 0.21, 34, 21, dark),
    slab(0.16, 0.4, 0.14, 0.025, 49, 3, coral),
    slab(0.16, 0.4, 0.14, 0.025, 43, 3, light),
    slab(0.16, 0.4, 0.14, 0.025, 37, 3, jade),
  ],
};
const mailbox: FurnitureAsset = {
  w: 0.53,
  d: 0.4,
  parts: [
    slab(0.07, 0.05, 0.39, 0.3, 0, 25, jade),
    slab(0.02, 0.02, 0.49, 0.35, 25, 4, jade),
    slab(0.15, 0.36, 0.22, 0.02, 18, 2, dark),
  ],
};
const metro: FurnitureAsset = {
  w: 2.05,
  d: 1.45,
  parts: [
    slab(0, 0, 2.05, 1.45, 0, 8, dark),
    slab(0.1, 0.25, 0.11, 1.1, 8, 34, blue),
    slab(1.84, 0.25, 0.11, 1.1, 8, 34, blue),
    slab(0.1, 0.23, 1.85, 0.26, 35, 7, blue),
    slab(0.65, 0.5, 0.75, 0.04, 37, 3, light),
    ...[0.45, 0.66, 0.87, 1.08].map((y, i) =>
      slab(0.26, y, 1.53, 0.2, 8, 8 - i * 2, concrete),
    ),
  ],
};
const busShelter: FurnitureAsset = {
  w: 1.58,
  d: 0.64,
  parts: [
    slab(0, 0, 1.58, 0.64, 0, 3, concrete),
    slab(0.04, 0.04, 1.5, 0.09, 3, 34, glass),
    slab(0.04, 0.04, 0.06, 0.6, 3, 36, dark),
    slab(1.48, 0.04, 0.06, 0.6, 3, 36, dark),
    slab(0.16, 0.16, 1.24, 0.31, 12, 4, jade),
    slab(0, 0, 1.58, 0.64, 39, 3, blue),
    slab(1.08, 0.65, 0.4, 0.03, 31, 3, light),
  ],
};
const directions: FurnitureAsset = {
  w: 0.76,
  d: 0.32,
  parts: [
    slab(0.13, 0.1, 0.12, 0.16, 0, 28, dark),
    slab(0.53, 0.1, 0.12, 0.16, 0, 28, dark),
    slab(0, 0, 0.76, 0.28, 25, 18, jade),
    slab(0.08, 0.28, 0.6, 0.022, 27, 13, light),
    slab(0.12, 0.304, 0.5, 0.025, 36, 1, blue),
    slab(0.12, 0.304, 0.35, 0.025, 31, 1, coral),
    slab(0.44, 0.306, 0.022, 0.02, 29, 9, jade),
  ],
};
const helpKiosk: FurnitureAsset = {
  w: 0.61,
  d: 0.5,
  parts: [
    slab(0.12, 0.08, 0.37, 0.32, 0, 5, concrete),
    slab(0.08, 0.07, 0.45, 0.34, 5, 31, blue),
    slab(0.15, 0.416, 0.3, 0.035, 16, 13, glass),
    slab(0.22, 0.454, 0.12, 0.025, 10, 3, light),
    slab(0.05, 0.06, 0.51, 0.38, 34, 2, dark),
  ],
};
const officeFrontage: FurnitureAsset = {
  w: lifeOffice.facade.right - lifeOffice.facade.left,
  d: lifeOffice.facade.bottom - lifeOffice.facade.top,
  parts: [
    slab(0, 0, 1.36, 1.14, 0, 57, concrete),
    slab(0, 1.12, 0.23, 0.46, 0, 31, dark),
    slab(1.13, 1.12, 0.23, 0.46, 0, 31, dark),
    slab(0, 1.1, 1.36, 0.48, 31, 26, concrete),
    slab(0.13, 1.58, 1.1, 0.025, 39, 13, glass),
    slab(0.64, 1.58, 0.05, 0.03, 39, 13, dark),
    slab(0.06, 1.46, 1.24, 0.29, 28, 5, jade),
    slab(0.41, 1.75, 0.54, 0.019, 29, 2, light),
    slab(0.04, 0.03, 1.28, 1.51, 57, 3, dark),
  ],
};
const officeDoor: FurnitureAsset = {
  w: 0.9,
  d: 0.31,
  parts: [
    slab(0, 0, 0.9, 0.31, 0, 2, dark),
    slab(0, 0.05, 0.08, 0.052, 2, 24, jade),
    slab(0.82, 0.05, 0.08, 0.052, 2, 24, jade),
    slab(0, 0.05, 0.9, 0.052, 26, 2, jade),
    slab(0.09, 0.07, 0.11, 0.029, 3, 20, glass),
    slab(0.7, 0.07, 0.11, 0.029, 3, 20, glass),
  ],
};
const factoryFrontage = frontage(2.25, 1.25, 40, coral);
const factoryDoor: FurnitureAsset = {
  w: 0.9,
  d: 0.31,
  parts: [
    slab(0, 0, 0.9, 0.31, 0, 2, concrete),
    slab(0, 0.17, 0.08, 0.085, 2, 21, coral),
    slab(0.82, 0.17, 0.08, 0.085, 2, 21, coral),
    slab(0, 0.17, 0.9, 0.085, 23, 3, coral),
    slab(0.08, 0.17, 0.74, 0.085, 2, 21, glass),
  ],
};
const assets: Readonly<Record<string, FurnitureAsset>> = {
  [lifeFactory.facadeId]: factoryFrontage,
  [lifeFactory.door]: factoryDoor,
  [lifeOffice.facadeId]: officeFrontage,
  [lifeOffice.door]: officeDoor,
  tower: frontage(3.1, 2.3, 98, blue),
  "to-hotel": frontage(3.25, 2.35, 88, jade),
  "to-shop": frontage(2.45, 1.85, 39, coral),
  "back-metro": metro,
  "to-hutong": frontage(1.7, 1.0, 40, blue),
  "to-park": planter,
  "taxi-to-pek": sign(coral),
  "lamp-street": lamp,
  "lamp-two": lamp,
  "tree-street": planter,
  placard: directions,
  "crossing-guide": sign(blue),
  "taxi-board": sign(coral),
  "direction-board": directions,
  "bus-stop-sign": busShelter,
  "health-sign": sign(jade),
  "post-box": mailbox,
  "walkway-guide": directions,
  "lane-marker": sign(blue),
  newsstand: frontage(1.38, 0.7, 34, coral),
  "traffic-info": signals,
  "help-point": helpKiosk,
  "clinic-board": sign(jade),
  "entry-model": frontage(1.7, 0.7, 39, jade),
  "signal-model": signals,
  "temperature-kiosk": helpKiosk,
};

const standardFurniture = createFurnitureRenderer(
  "dongcheng-v1-",
  assets,
  0x3b4d57,
);
export const usesLayeredDongcheng = (id: string, search: string) =>
  id === "dongcheng" &&
  new URLSearchParams(search).get("dongcheng") !== "legacy";

export function usesDongchengCartoon(id: string, search: string) {
  if (!usesLayeredDongcheng(id, search)) return false;
  const params = new URLSearchParams(search);
  const local = params.get("dongchengArt");
  return local === "cartoon" || (local !== "original" && useCartoonArt(params));
}

const cartoonFurniture = createFurnitureRenderer(
  "dongcheng-cartoon-v1-",
  dongchengCartoonAssets,
  0x526461,
);
const cartoonScenes = new WeakSet<Phaser.Scene>();

export const dongchengFurniture: typeof standardFurniture = {
  size: standardFurniture.size,
  image: (scene, id, at, lift) =>
    (cartoonScenes.has(scene)
      ? cartoonFurniture.image(scene, id, at, lift)
      : undefined) ?? standardFurniture.image(scene, id, at, lift),
  contact: (scene, id, at) => {
    if (cartoonScenes.has(scene) && cartoonFurniture.size(id)) {
      cartoonFurniture.contact(scene, id, at);
    } else {
      standardFurniture.contact(scene, id, at);
    }
  },
};

const positions: Record<string, Point> = {
  tower: { x: 3.0, y: 1.5 },
  "to-hotel": { x: 10.7, y: 1.55 },
  "to-shop": { x: 14.44, y: 2.0 },
  "back-metro": { x: 4.03, y: 4.18 },
  "to-hutong": { x: 6.4, y: 1.65 },
  "to-park": { x: 13.7, y: 11.7 },
  "taxi-to-pek": { x: 1.2, y: 8.85 },
  li: { x: 10.7, y: 5.7 },
  placard: { x: 7.25, y: 3.9 },
  "lamp-street": { x: 6.9, y: 6.15 },
  "lamp-two": { x: 14.15, y: 8.7 },
  "tree-street": { x: 15.6, y: 5.85 },
  "crossing-guide": { x: 10.05, y: 6.14 },
  "taxi-board": { x: 2.5, y: 8.85 },
  "direction-board": { x: 12.98, y: 4.6 },
  "bus-stop-sign": { x: 2.0, y: 6.05 },
  "health-sign": { x: 13, y: 5.9 },
  "post-box": { x: 12.15, y: 10.35 },
  "walkway-guide": { x: 6.9, y: 8.75 },
  "lane-marker": { x: 11.1, y: 8.75 },
  newsstand: { x: 4.7, y: 11.5 },
  "traffic-info": { x: 7.6, y: 6.15 },
  "help-point": { x: 15.6, y: 9.4 },
  "clinic-board": { x: 15.6, y: 4.3 },
  "entry-model": { x: 9.3, y: 11.8 },
  "signal-model": { x: 7.6, y: 8.75 },
  "temperature-kiosk": { x: 4.8, y: 10.35 },
};

const sidewalk = [
  { left: 0.7, top: 3.8, right: 16.25, bottom: 6.48 },
  { left: 0.7, top: 8.48, right: 16.25, bottom: 12.68 },
] as const;
export const dongchengCrosswalk = {
  left: 7.9,
  top: 6.4,
  right: 9.5,
  bottom: 8.53,
};
const frontagePaths = [
  ...["to-hotel", "to-shop", "to-hutong"].map((id) => ({
    left: positions[id].x - 0.56,
    top: positions[id].y + assets[id].d / 2,
    right: positions[id].x + 0.56,
    bottom: 4.2,
  })),
];
const grounds = [...sidewalk, dongchengCrosswalk, ...frontagePaths];

export function dongchengStreet(base: World, exposeLifeHome = false): World {
  if (base.id !== "dongcheng") return base;
  const entities = base.entities.map((e) => ({ ...e, ...positions[e.id] }));
  if (exposeLifeHome)
    entities.push(
      {
        id: lifeHome.door,
        kind: "portal",
        ...lifeHome.entrance,
        target: lifeHome.world,
        label: "Xem căn hộ mẫu Đông Thành",
      },
      {
        id: lifeOffice.facadeId,
        kind: "building",
        x: (lifeOffice.facade.left + lifeOffice.facade.right) / 2,
        y: (lifeOffice.facade.top + lifeOffice.facade.bottom) / 2,
      },
      {
        id: lifeOffice.door,
        kind: "portal",
        ...lifeOffice.entrance,
        target: lifeOffice.world,
        label: "Vào văn phòng Đông Thành",
      },
      {
        id: lifeFactory.facadeId,
        kind: "building",
        x: (lifeFactory.facade.left + lifeFactory.facade.right) / 2,
        y: (lifeFactory.facade.top + lifeFactory.facade.bottom) / 2,
      },
      {
        id: lifeFactory.door,
        kind: "portal",
        ...lifeFactory.entrance,
        target: lifeFactory.world,
        label: "Vào phòng thực hành kiểm tra nhãn",
      },
    );
  const world = spatialNavigation(
    { ...base, entities },
    exposeLifeHome
      ? [
          ...grounds,
          { left: 2.0, top: 2.7, right: 3.1, bottom: 4.2 },
          lifeOffice.ground,
          lifeFactory.ground,
        ]
      : grounds,
    Object.fromEntries(
      entities.flatMap((e) => {
        const size = dongchengFurniture.size(e.id);
        return size && e.id !== lifeOffice.door && e.id !== lifeFactory.door
          ? [[e.id, size] as const]
          : [];
      }),
    ),
  );
  const navigation = world.navigation!;
  const approaches = { ...navigation.approaches };
  for (const id of ["to-hotel", "to-shop", "to-hutong"])
    approaches[id] = {
      x: positions[id].x,
      y: positions[id].y + assets[id].d / 2 + 0.45,
    };
  approaches["back-metro"] = {
    x: positions["back-metro"].x,
    y: 5.35,
  };
  if (exposeLifeHome) {
    approaches[lifeHome.door] = { ...lifeHome.doorstep };
    approaches[lifeOffice.door] = { ...lifeOffice.doorstep };
    approaches[lifeFactory.door] = { ...lifeFactory.doorstep };
  }
  return { ...world, navigation: { ...navigation, approaches } };
}

export function paintDongchengStreet(
  scene: Phaser.Scene,
  world: World,
  search = globalThis.location?.search ?? "",
) {
  const cartoon = usesDongchengCartoon(world.id, search);
  if (cartoon) {
    cartoonScenes.add(scene);
    scene.game.canvas.dataset.dongchengArt = "cartoon";
    scene.events.once("shutdown", () => {
      cartoonScenes.delete(scene);
      delete scene.game.canvas.dataset.dongchengArt;
    });
  } else {
    cartoonScenes.delete(scene);
  }
  const ground = scene.add.graphics().setDepth(-24);
  const patch = (x: number, y: number, w: number, h: number, color: number) => {
    ground.fillStyle(color, 1).fillPoints(
      [
        { x, y },
        { x: x + w, y },
        { x: x + w, y: y + h },
        { x, y: y + h },
      ].map(layerProject),
      true,
    );
  };
  patch(0, 0, world.width, world.height, cartoon ? 0xabc2b9 : 0x9caeaa);
  patch(0.68, 0.5, 15.6, 3.55, cartoon ? 0xc6d8ca : 0x9dadb2);
  patch(0, 6.48, world.width, 2.0, cartoon ? 0x52677b : 0x505d68);
  if (world.entities.some(({ id }) => id === lifeHome.door)) {
    patch(2.0, 2.7, 1.1, 1.42, cartoon ? 0xf3e7d6 : 0xc3cfd1);
    patch(2.0, 3.68, 1.1, 0.08, 0xb5a68e);
  }
  if (world.entities.some(({ id }) => id === lifeOffice.door)) {
    const { left, right, top, bottom } = lifeOffice.ground;
    patch(left, top, right - left, bottom - top, 0xe0e9e6);
    patch(left, top + 0.22, right - left, 0.07, 0x88a3a0);
  }
  for (const walk of [...sidewalk, ...frontagePaths]) {
    for (let x = walk.left, i = 0; x < walk.right; x += 0.72, i++)
      for (let y = walk.top, j = 0; y < walk.bottom; y += 0.54, j++)
        patch(
          x,
          y,
          Math.min(0.705, walk.right - x),
          Math.min(0.527, walk.bottom - y),
          cartoon
            ? [0xf6edda, 0xefe2cb, 0xf4e7d1, 0xf1e7d5][((i * 7) ^ (j * 11)) & 3]
            : (i + j) % 2
              ? 0xc3cfd1
              : 0xd0d9d9,
        );
  }
  if (world.entities.some(({ id }) => id === lifeFactory.door)) {
    const { left, right, top, bottom } = lifeFactory.ground;
    patch(left, top, right - left, bottom - top, 0xe4dccf);
    patch(left, top + 0.14, right - left, 0.09, 0xb48462);
  }
  for (const y of [6.52, 8.37])
    patch(0.68, y, 15.57, 0.055, cartoon ? 0xc5c5ae : 0x94a8b3);
  for (let x = 0.8; x < 16; x += 1.23)
    if (x < 6.9 || x > 9.5) patch(x, 7.44, 0.55, 0.05, 0xbcc8ce);
  for (let y = 6.58; y < 8.36; y += 0.32) patch(7.9, y, 1.6, 0.17, 0xf8f2dc);
  for (const y of [6.2, 8.49]) patch(7.9, y, 1.6, 0.25, 0xd9b762);
  for (const x of [2.1, 5.8, 10.7, 14.44])
    patch(x - 0.52, 3.8, 1.04, 0.62, 0x9faeb4);
  patch(12.9, 11.1, 2.2, 1.49, cartoon ? 0xb1cfa6 : 0xb2c6a7);
  if (cartoon) {
    for (const y of [6.27, 8.55]) {
      for (let x = 8.02; x < 9.4; x += 0.19) {
        patch(x, y, 0.06, 0.045, 0xb68b43);
        patch(x, y + 0.1, 0.06, 0.045, 0xb68b43);
      }
    }
  }
}

const returnDoors: Readonly<Record<string, readonly [string, string]>> = {
  dongzhimen: ["east-street", "back-metro"],
  "pek-arrivals": ["taxi", "taxi-to-pek"],
  hutong: ["return-street", "to-hutong"],
  hotel: ["leave-lobby", "to-hotel"],
  convenience: ["back-shop", "to-shop"],
  beihai: ["back-park", "to-park"],
};

export function dongchengArrival(
  from: string,
  portal: string,
  base: World,
  search: string,
) {
  if (!usesLayeredDongcheng(base.id, search)) return;
  const pair = Object.hasOwn(returnDoors, from) ? returnDoors[from] : undefined;
  if (pair?.[0] === portal)
    return dongchengStreet(base).navigation?.approaches[pair[1]];
}
