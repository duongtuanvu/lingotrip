import type Phaser from "phaser";
import {
  project,
  type Point,
  type NavigationRect,
} from "../../packages/core/world.ts";
import { floorPolygon } from "./apartment-art.ts";
import { metroTrackCut } from "./metro-room.ts";
import { type Room, type StyleId, palettes } from "./rooms.ts";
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
  z0: number,
  z1: number,
  color: number,
) {
  const p = project(a),
    q = project(b);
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

export function drawMetroFloor(
  g: Phaser.GameObjects.Graphics,
  room: Room,
  palette: Palette,
) {
  for (let x = 0.4; x < room.width - 0.4; x += 0.6) {
    for (let y = 0.35; y < 6.3; y += 0.6) {
      const tile: NavigationRect = {
        left: x,
        right: Math.min(room.width - 0.4, x + 0.6),
        top: y,
        bottom: Math.min(6.6, y + 0.6),
      };
      const pts = floorPolygon(tile);
      const light = (Math.round(x * 10) + Math.round(y * 10)) % 4 !== 0;
      fill(g, pts, light ? 0xd6dfd8 : 0xcad4cc);
      g.lineStyle(0.65, 0x526765, 0.2).strokePoints(pts, true);
    }
  }
  const stripe = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    color: number,
  ) => {
    fill(g, floorPolygon({ left: x0, right: x1, top: y0, bottom: y1 }), color);
  };
  stripe(0.4, 7.6, 0.45, 0.58, 0x5c7e79);
  stripe(0.4, 7.6, 5.15, 5.22, 0xa0b9ad);
  stripe(0.4, 7.6, 5.22, metroTrackCut.top, 0xb6c5bc);
  fill(g, floorPolygon(metroTrackCut, -7), 0x273b3d);
  stripe(0.4, 7.6, 6.89, 6.97, palette.backdrop);
}

export function drawMetroShell(
  g: Phaser.GameObjects.Graphics,
  palette: Palette,
) {
  wall(g, { x: 0.38, y: 0.34 }, { x: 7.62, y: 0.34 }, 0, 81, 0xa9c2bd);
  wall(g, { x: 0.38, y: 0.34 }, { x: 7.62, y: 0.34 }, 0, 6, 0x485b59);
  wall(g, { x: 0.38, y: 0.34 }, { x: 7.62, y: 0.34 }, 59, 67, 0x5c807f);
  wall(g, { x: 0.38, y: 0.34 }, { x: 7.62, y: 0.34 }, 74, 79, 0xe9f1e8);
  wall(g, { x: 0.38, y: 0.34 }, { x: 0.38, y: 6.3 }, 0, 30, palette.wall);
  for (const x of [0.48, 2.76, 5.05, 7.36]) {
    wall(g, { x, y: 0.33 }, { x: x + 0.071, y: 0.33 }, 7, 73, 0x758f8a);
  }
}
