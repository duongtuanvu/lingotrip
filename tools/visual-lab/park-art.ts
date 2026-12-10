import type Phaser from "phaser";
import {
  type NavigationRect,
  type Point,
  project,
} from "../../packages/core/world.ts";
import { floorPolygon } from "./apartment-art.ts";
import { parkPaths } from "./park-room.ts";
import { type StyleId, palettes } from "./rooms.ts";
type Palette = (typeof palettes)[StyleId];
function fill(
  g: Phaser.GameObjects.Graphics,
  p: Point[],
  color: number,
  a = 1,
) {
  g.fillStyle(color, a).fillPoints(p, true);
}
function solid(
  g: Phaser.GameObjects.Graphics,
  r: NavigationRect,
  c: number,
  a = 1,
) {
  fill(g, floorPolygon(r), c, a);
}

export function drawParkFloor(
  g: Phaser.GameObjects.Graphics,
  palette: Palette,
) {
  const green = 0x819981,
    warm = 0xa9a989;
  solid(g, { left: 0, right: 9, top: 0, bottom: 8 }, green);
  const plot = { left: 3.05, right: 6.06, top: 2.47, bottom: 5.34 };
  solid(g, plot, 0x577963);
  solid(g, { left: 3.16, right: 5.95, top: 2.57, bottom: 5.22 }, 0x859a70);
  const curb = g.lineStyle(2.8, warm, 0.94);
  curb.strokePoints(floorPolygon(plot), true);
  for (let i = 0; i < 8; i++) {
    const x = 3.28 + (i % 4) * 0.74,
      y = 2.73 + Math.floor(i / 4) * 2.28;
    solid(
      g,
      { left: x, right: x + 0.32, top: y, bottom: y + 0.13 },
      i % 3 === 0 ? 0xa0ae81 : 0x8da272,
    );
  }
  for (const path of parkPaths) {
    solid(g, path, 0xd3cab4);
    for (let x = path.left; x < path.right - 0.001; x += 0.7) {
      for (let y = path.top; y < path.bottom - 0.001; y += 0.8) {
        const board = {
          left: x,
          right: Math.min(x + 0.7, path.right),
          top: y,
          bottom: Math.min(y + 0.8, path.bottom),
        };
        const verts = floorPolygon(board);
        const jump = (Math.round(x * 10) + Math.round(y * 10)) % 4;
        fill(
          g,
          verts,
          jump === 0 ? 0xcac3af : jump === 1 ? 0xe0d5ba : 0xd7ccb3,
        );
        g.lineStyle(0.68, 0x68685c, 0.24).strokePoints(verts, true);
      }
    }
    g.lineStyle(1.8, palette.wall, 0.45).strokePoints(floorPolygon(path), true);
  }
  // Quiet recessed channel outside the walking surface, not a wall or route.
  solid(g, { left: 0.1, right: 8.9, top: 7.74, bottom: 7.89 }, 0x63826a);
  solid(
    g,
    { left: 0.16, right: 8.84, top: 7.78, bottom: 7.83 },
    0xb2bd9a,
    0.65,
  );
}

export function drawParkShell(g: Phaser.GameObjects.Graphics) {
  // Low articulated perimeter seats/wall appear behind all player positions.
  const p = (x: number, y: number, z: number) => {
    const p = project({ x, y });
    return { x: p.x, y: p.y - z };
  };
  for (let i = 0; i < 7; i++) {
    const left = 0.65 + i * 1.1,
      right = left + 0.98,
      y = 0.24;
    fill(
      g,
      [p(left, y, 0), p(right, y, 0), p(right, y, 15), p(left, y, 15)],
      0x9aac95,
    );
    fill(
      g,
      [
        p(left, y, 15),
        p(right, y, 15),
        p(right, y - 0.12, 15),
        p(left, y - 0.12, 15),
      ],
      0xc3c9a9,
    );
    g.lineStyle(0.85, 0x5d7162, 0.66).strokePoints(
      [p(left, y, 0), p(right, y, 0), p(right, y, 15)],
      false,
    );
  }
}
