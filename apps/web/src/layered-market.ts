import type Phaser from "phaser";
import type { Point, World } from "../../../packages/core/world.ts";

const xBasis = 31;
const yBasis = 22;

export function usesLayeredMarket(worldId: string, search: string) {
  return (
    worldId === "market" &&
    new URLSearchParams(search).get("layered") === "market"
  );
}

export const layerProject = ({ x, y }: Point): Point => ({
  x: (x - y) * xBasis,
  y: (x + y) * yBasis,
});

export const layerUnproject = ({ x, y }: Point): Point => ({
  x: (y / yBasis + x / xBasis) / 2,
  y: (y / yBasis - x / xBasis) / 2,
});

export function layerCamera(
  world: Pick<World, "width" | "height">,
  viewport: { width: number; height: number },
  at: Point,
) {
  const zoom = Math.max(0.82, Math.min(1.58, viewport.width / 760));
  const clamp = (v: number, min: number, max: number, half: number) =>
    min + half > max - half
      ? (min + max) / 2
      : Math.max(min + half, Math.min(v, max - half));
  return {
    zoom,
    x: clamp(
      at.x,
      -world.height * xBasis - 40,
      world.width * xBasis + 40,
      viewport.width / zoom / 2,
    ),
    y: clamp(
      at.y - 35,
      -120,
      (world.width + world.height) * yBasis + 52,
      viewport.height / zoom / 2,
    ),
  };
}

const props = {
  produce1: { art: "marketstall", height: 131 },
  produce2: { art: "marketstall", height: 131 },
  "fruit-crate": { art: "market-fruit-crate", height: 57 },
  "seasonal-fruit": { art: "market-fruit-crate", height: 60 },
  "vegetable-crate": { art: "market-vegetable-crate", height: 61 },
  "greens-shelf": { art: "market-vegetable-crate", height: 63 },
  "dry-goods": { art: "market-dry-sacks", height: 69 },
  aromatics: { art: "market-vegetable-crate", height: 53 },
  "flour-and-corn": { art: "market-dry-sacks", height: 60 },
  "market-scale": { art: "market-scale-prop", height: 56 },
  "fruit-sample": { art: "market-fruit-crate", height: 46 },
  "packing-station": { art: "counter", height: 62 },
  "produce-sign": { art: "city-wayfinding", height: 61 },
  "back-hutong": { art: "redgate", height: 110 },
} as const;

export function marketProp(id: string) {
  if (Object.hasOwn(props, id)) return props[id as keyof typeof props];
}

export function paintLayeredMarket(scene: Phaser.Scene, world: World) {
  const base = scene.add.graphics().setDepth(-30);
  const pavement = scene.add.graphics().setDepth(-20);
  const seams = scene.add.graphics().setDepth(-19);
  const p = [
    layerProject({ x: 0, y: 0 }),
    layerProject({ x: world.width, y: 0 }),
    layerProject({ x: world.width, y: world.height }),
    layerProject({ x: 0, y: world.height }),
  ];
  base
    .fillStyle(0x35524d)
    .fillPoints(
      [
        p[3],
        p[2],
        { x: p[2].x, y: p[2].y + 18 },
        { x: p[3].x, y: p[3].y + 18 },
      ],
      true,
    );
  base
    .fillStyle(0x47605a)
    .fillPoints(
      [
        p[2],
        p[1],
        { x: p[1].x, y: p[1].y + 18 },
        { x: p[2].x, y: p[2].y + 18 },
      ],
      true,
    );
  for (const rect of Object.values(world.navigation?.footprints ?? {})) {
    const border = [
      layerProject({ x: rect.left, y: rect.top }),
      layerProject({ x: rect.right, y: rect.top }),
      layerProject({ x: rect.right, y: rect.bottom }),
      layerProject({ x: rect.left, y: rect.bottom }),
    ];
    scene.add
      .graphics()
      .setDepth(-13)
      .fillStyle(0x987a5a, 0.52)
      .fillPoints(border, true);
  }
  const gray = [0xd6d2c1, 0xdbd8c8, 0xe2dece, 0xdcd7c5];
  const buff = [0xcbb89d, 0xcfbda0, 0xd8c7ac, 0xd2bea0];
  const green = [0xa6b895, 0xa2b392, 0xaabda1, 0xa6b999];
  for (let y = 0; y < world.height; y++)
    for (let x = 0; x < world.width; x++) {
      const alley =
        (y >= 6 && y <= 8) || (x >= 7 && x <= 8) || x === 2 || x === 12;
      const palette = alley
        ? gray
        : world.tiles[y * world.width + x] === 1
          ? green
          : buff;
      const quad = [
        layerProject({ x, y }),
        layerProject({ x: x + 1, y }),
        layerProject({ x: x + 1, y: y + 1 }),
        layerProject({ x, y: y + 1 }),
      ];
      pavement
        .fillStyle(palette[(x * 13 + y * 9) % palette.length])
        .fillPoints(quad, true);
      seams
        .lineStyle(0.6, 0x776b56, alley ? 0.22 : 0.13)
        .strokePoints(quad, true);
    }
}
