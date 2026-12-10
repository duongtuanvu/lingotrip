import type Phaser from "phaser";
import {
  project,
  type Point,
  type NavigationRect,
} from "../../packages/core/world.ts";
import { floorPolygon } from "./apartment-art.ts";
import { annexDividers } from "./apartment-annex.ts";
import { type Prop, type Room, type StyleId, palettes } from "./rooms.ts";
type Palette = (typeof palettes)[StyleId];

function fill(
  g: Phaser.GameObjects.Graphics,
  points: Point[],
  color: number,
  alpha = 1,
) {
  g.fillStyle(color, alpha).fillPoints(points, true);
}
function wall(
  g: Phaser.GameObjects.Graphics,
  a: Point,
  b: Point,
  h: number,
  color: number,
  bottom = 0,
) {
  const p = project(a),
    q = project(b);
  fill(
    g,
    [
      { x: p.x, y: p.y - bottom },
      { x: q.x, y: q.y - bottom },
      { x: q.x, y: q.y - h },
      { x: p.x, y: p.y - h },
    ],
    color,
  );
}

export function drawAnnexFloor(
  g: Phaser.GameObjects.Graphics,
  room: Room,
  palette: Palette,
) {
  for (let x = 0; x < room.width; x += 0.5) {
    for (let y = 0; y < room.height; y += 0.5) {
      const tile = floorPolygon({
        left: x,
        top: y,
        right: x + 0.5,
        bottom: y + 0.5,
      });
      const shade = Math.round((x + y) * 2) % 2 === 0;
      const material =
        x < 3.69
          ? y < 4
            ? shade
              ? 0xd4ba96
              : 0xc8ac88
            : shade
              ? 0xb2c4c2
              : 0xacbbb8
          : x >= 5.5 && y < 4
            ? shade
              ? 0xd7dbd0
              : 0xced2c7
            : shade
              ? palette.floorAlt
              : palette.floor;
      fill(g, tile, material);
      g.lineStyle(0.55, palette.backdrop, 0.2).strokePoints(tile, true);
    }
  }
  const rug = { left: 0.49, right: 3.28, top: 0.18, bottom: 2.92 };
  fill(g, floorPolygon(rug), 0xafaba3, 0.68);
  g.lineStyle(0.9, 0xf4eadb, 0.77).strokePoints(floorPolygon(rug), true);
}

export function drawAnnexShell(
  g: Phaser.GameObjects.Graphics,
  room: Room,
  palette: Palette,
) {
  wall(g, { x: 0, y: 0 }, { x: room.width, y: 0 }, 89, palette.wall);
  wall(g, { x: 0, y: 0 }, { x: room.width, y: 0 }, 5, palette.backdrop);
  wall(g, { x: 0, y: 0 }, { x: 0, y: room.height }, 39, palette.floorAlt);
  wall(
    g,
    { x: 0, y: room.height },
    { x: 3.69, y: room.height },
    23,
    palette.floorAlt,
  );
  // The cutaways use the very same rectangles that block navigation.
  for (const divider of annexDividers) {
    if (divider.right - divider.left < divider.bottom - divider.top)
      wall(
        g,
        { x: divider.right, y: divider.top },
        { x: divider.right, y: divider.bottom },
        29,
        0x858d8b,
      );
    else
      wall(
        g,
        { x: divider.left, y: divider.bottom },
        { x: divider.right, y: divider.bottom },
        29,
        0x929997,
      );
    fill(g, floorPolygon(divider, 29), 0xdde6df);
  }
}

export function drawAnnexPortal(
  g: Phaser.GameObjects.Graphics,
  prop: Prop,
  palette: Palette,
) {
  if (prop.silhouette !== "annex-portal") return false;
  const f = prop.footprint;
  const y = (f.top + f.bottom) / 2;
  const inner = 0.13;
  const trim = 0xd3b699;
  wall(
    g,
    { x: f.left, y },
    { x: f.right, y },
    prop.height,
    trim,
    prop.height - 8,
  );
  wall(g, { x: f.left, y }, { x: f.left + inner, y }, prop.height, trim);
  wall(g, { x: f.right - inner, y }, { x: f.right, y }, prop.height, trim);
  const threshold: NavigationRect = {
    left: f.left,
    right: f.right,
    top: y - 0.1,
    bottom: y + 0.12,
  };
  fill(g, floorPolygon(threshold), palette.top);
  g.lineStyle(1.3, palette.backdrop, 0.9).strokePoints(
    floorPolygon(threshold),
    true,
  );
  return true;
}
