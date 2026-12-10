import type Phaser from "phaser";
import {
  type Point,
  project,
  type NavigationRect,
} from "../../packages/core/world.ts";
import { floorPolygon } from "./apartment-art.ts";
import { type StyleId, palettes } from "./rooms.ts";
type Palette = (typeof palettes)[StyleId];
function fill(
  g: Phaser.GameObjects.Graphics,
  pts: Point[],
  color: number,
  alpha = 1,
) {
  g.fillStyle(color, alpha).fillPoints(pts, true);
}
function piece(
  g: Phaser.GameObjects.Graphics,
  r: NavigationRect,
  c: number,
  z = 0,
) {
  fill(g, floorPolygon(r, z), c);
}
function panel(
  g: Phaser.GameObjects.Graphics,
  from: Point,
  to: Point,
  z0: number,
  z1: number,
  color: number,
) {
  const p = project(from),
    q = project(to);
  fill(
    g,
    [
      { x: p.x, y: p.y - z0 },
      { x: q.x, y: q.y - z0 },
      { x: q.x, y: q.y - z1 },
      { x: p.x, y: p.y - z1 },
    ],
    color,
  );
}
export function drawRestaurantFloor(
  g: Phaser.GameObjects.Graphics,
  palette: Palette,
) {
  piece(g, { left: 0.43, right: 8.57, top: 0.43, bottom: 6.62 }, 0xbc9e7d);
  for (let y = 0.43; y < 6.62; y += 0.62) {
    for (let x = 0.43; x < 8.57; x += 0.62) {
      const zone = x > 5.0 || y < 1.31 || y > 5.75;
      const shade = (Math.round(x * 10) + Math.round(y * 10)) % 5;
      const c = zone
        ? shade < 2
          ? 0xd9c6ad
          : 0xd1bda3
        : shade < 2
          ? 0xc6a47e
          : 0xc3a183;
      const area = {
        left: x,
        right: Math.min(x + 0.62, 8.57),
        top: y,
        bottom: Math.min(y + 0.62, 6.62),
      };
      piece(g, area, c);
      g.lineStyle(0.61, 0x735c50, 0.22).strokePoints(floorPolygon(area), true);
    }
  }
  g.lineStyle(2, 0x74584a, 0.65).strokePoints(
    floorPolygon({ left: 0.43, right: 8.57, top: 0.43, bottom: 6.62 }),
    true,
  );
  piece(g, { left: 1.05, right: 4.21, top: 2.27, bottom: 5.31 }, 0xb29580);
  piece(g, { left: 1.12, right: 4.14, top: 2.34, bottom: 5.24 }, palette.floor);
  g.lineStyle(0.8, 0xe4d1b8, 0.68).strokePoints(
    floorPolygon({ left: 1.15, right: 4.11, top: 2.38, bottom: 5.2 }),
    true,
  );
}
export function drawRestaurantShell(
  g: Phaser.GameObjects.Graphics,
  palette: Palette,
) {
  const y = 0.43;
  panel(g, { x: 0.43, y }, { x: 8.57, y }, 0, 84, 0xe1cdaf);
  panel(g, { x: 0.43, y }, { x: 8.57, y }, 0, 9, 0x74574c);
  panel(g, { x: 0.43, y }, { x: 8.57, y }, 69, 83, 0x9c6f60);
  panel(g, { x: 0.43, y }, { x: 8.57, y }, 81, 84, 0xf3ddbb);
  for (let i = 0; i < 20; i++) {
    const x = 5.02 + 0.168 * i;
    panel(
      g,
      { x, y: y + 0.004 },
      { x: x + 0.04, y: y + 0.004 },
      10,
      70,
      0xa9836b,
    );
  }
  panel(g, { x: 0.43, y }, { x: 0.43, y: 6.25 }, 0, 25, palette.wall);
  const x1 = 0.92,
    x2 = 3.84;
  panel(g, { x: x1, y: y + 0.012 }, { x: x2, y: y + 0.012 }, 27, 65, 0xb6c5ad);
  for (const x of [x1, 1.91, 2.87, x2])
    panel(
      g,
      { x: x - 0.022, y: y + 0.02 },
      { x: x + 0.022, y: y + 0.02 },
      26,
      65,
      0x6d7974,
    );
  panel(g, { x: x1, y: y + 0.02 }, { x: x2, y: y + 0.02 }, 26, 29, 0x786d61);
}
