import { marketSouthStaffFloor } from "./market-staffed-stalls.ts";
import { marketCartoonStone } from "./market-cartoon.ts";
import {
  marketSeamOpacity,
  marketSeamRuns,
  marketStone,
} from "./market-paving.ts";
import { marketFloorSurface, marketRenderMode } from "./market-floor-plan.ts";
import { marketArtForEntity } from "./world-art-registry.ts";
import type Phaser from "phaser";
import type { Point, World } from "../../../packages/core/world.ts";

export const marketDistantRoofs = {
  key: "market-distant-roofs-v1",
  url: "/art/market/distant-roofs-v1.webp",
} as const;

const xBasis = 31;
const yBasis = 22;

export function usesLayeredMarket(worldId: string, search: string) {
  return marketRenderMode(worldId, search) !== "legacy";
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
  framing?: { zoom: number; leadY: number },
) {
  const zoom =
    framing?.zoom ?? Math.max(0.82, Math.min(1.58, viewport.width / 760));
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
      at.y - (framing?.leadY ?? 35),
      -120,
      (world.width + world.height) * yBasis + 52,
      viewport.height / zoom / 2,
    ),
  };
}

/** Render-space follow: elapsed-time based, with a subpixel settle threshold. */
export function followLayerCamera(
  center: Point,
  target: Point,
  deltaMs: number,
  reducedMotion: boolean,
  responseMs = 66,
): Point {
  if (
    reducedMotion ||
    Math.hypot(target.x - center.x, target.y - center.y) <= 0.25
  )
    return { x: target.x, y: target.y };
  const alpha = -Math.expm1(-Math.max(0, Math.min(deltaMs, 80)) / responseMs);
  return {
    x: center.x + (target.x - center.x) * alpha,
    y: center.y + (target.y - center.y) * alpha,
  };
}

export const marketProp = marketArtForEntity;

export function paintLayeredMarket(
  scene: Phaser.Scene,
  world: World,
  polish = false,
  cartoon = false,
) {
  const base = scene.add.graphics().setDepth(-30);
  const pavement = scene.add.graphics().setDepth(-20);
  const seams = scene.add.graphics().setDepth(-19);
  const p = [
    layerProject({ x: 0, y: 0 }),
    layerProject({ x: world.width, y: 0 }),
    layerProject({ x: world.width, y: world.height }),
    layerProject({ x: 0, y: world.height }),
  ];
  if (!polish)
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
  if (!polish)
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
  if (polish) {
    const strip = (
      left: number,
      top: number,
      right: number,
      bottom: number,
      color: number,
    ) => {
      base.fillStyle(color).fillPoints(
        [
          { x: left, y: top },
          { x: right, y: top },
          { x: right, y: bottom },
          { x: left, y: bottom },
        ].map(layerProject),
        true,
      );
    };
    strip(-12, -12, world.width + 12, world.height + 12, 0xb9ad97);
    strip(-4, -4, world.width + 4, 2, 0xaaa596);
    strip(-8, -5.8, world.width + 8, -2.75, 0xa4a28d);
    // Keep the far roofline behind projected paving and every gameplay prop.
    // It is not an entity and has no hitbox, shadow, or navigation state.
    if (scene.textures.exists(marketDistantRoofs.key)) {
      // A continuous far block is drawn along a single horizon. Rotated or
      // stacked cutouts would read as floating buildings on the street plane.
      const horizon = layerProject({ x: 7, y: -2.2 }).y;
      base.fillStyle(0xa8a08c).fillRect(-690, horizon - 18, 1760, 36);
      for (const [index, x] of [-518, -258, 2, 262, 522, 782].entries())
        scene.add
          .image(x, horizon, marketDistantRoofs.key)
          .setOrigin(0.5, 0.91)
          .setDisplaySize(280, 119)
          .setFlipX(index % 2 === 1)
          .setDepth(-21)
          .setTint(0xe3d9c5);
    }
    strip(-2.6, 1.6, 1.25, world.height + 4, 0xc7bba4);
    strip(-3.5, 8.4, 3, 11.35, 0xd3c6ae);
    strip(
      world.width - 0.45,
      1.4,
      world.width + 2.3,
      world.height + 2.3,
      0xc1b299,
    );
    strip(
      -0.55,
      world.height - 0.44,
      world.width + 0.9,
      world.height + 1.35,
      0xcab99e,
    );
    // A lighter gutter divides outside traffic from the apron. It is
    // decorative, not an additional explorable area.
    strip(
      world.width + 1.85,
      0.4,
      world.width + 2.06,
      world.height + 2.3,
      0x9c917e,
    );
    strip(-2.33, 2.2, -2.15, 8.4, 0xa29885);
    strip(-2.33, 11.35, -2.15, world.height + 3, 0xa29885);
    strip(
      -0.6,
      world.height + 1.4,
      world.width + 1.05,
      world.height + 1.74,
      0xa89880,
    );
    for (let x = 0; x < world.width; x += 2)
      strip(x, world.height + 0.25, x + 0.6, world.height + 0.29, 0xb9a790);
    // The raised plinth makes the north limit visible between the short
    // brick panels: this is a service edge, not an invisible walking exit.
    const curb = scene.add.graphics().setDepth(-14);
    const a = layerProject({ x: 0.72, y: 2.06 });
    const b = layerProject({ x: world.width - 0.65, y: 2.06 });
    const c = layerProject({ x: world.width - 0.65, y: 2.28 });
    const d = layerProject({ x: 0.72, y: 2.28 });
    const raised = (pt: Point) => ({ x: pt.x, y: pt.y - 8 });
    curb.fillStyle(0x8b7966).fillPoints([raised(d), raised(c), c, d], true);
    curb.fillStyle(0xc2b29a).fillPoints([a, b, c, d].map(raised), true);
  }
  for (const rect of polish
    ? []
    : Object.values(world.navigation?.footprints ?? {})) {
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
      const surface = polish
        ? marketFloorSurface({ x: x + 0.5, y: y + 0.5 })
        : undefined;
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
        .fillStyle(
          surface
            ? cartoon
              ? marketCartoonStone(marketStone(x, y, surface, true))
              : marketStone(x, y, surface)
            : palette[(x * 13 + y * 9) % palette.length],
        )
        .fillPoints(quad, true);
      if (surface) {
        seams.lineStyle(0.55, 0x66584b, marketSeamOpacity(surface));
        for (const run of marketSeamRuns(x, y, world.width, world.height))
          seams.strokePoints(
            run.map((corner) => quad[corner]),
            false,
          );
      } else {
        seams
          .lineStyle(0.6, 0x776b56, alley ? 0.22 : 0.13)
          .strokePoints(quad, true);
      }
    }
  if (polish && cartoon) {
    const { left, top, right, bottom } = marketSouthStaffFloor;
    const staffBand = [
      layerProject({ x: left, y: top }),
      layerProject({ x: right, y: top }),
      layerProject({ x: right, y: bottom }),
      layerProject({ x: left, y: bottom }),
    ];
    // A tile inlay distinguishes the staff side while leaving the customer aisle unmarked.
    const floorInlay = scene.add.graphics().setDepth(-18);
    floorInlay.fillStyle(0x826c55, 0.28).fillPoints(staffBand, true);
    floorInlay.lineStyle(1.1, 0x986e4c, 0.65).strokePoints(staffBand, true);
  }
}
