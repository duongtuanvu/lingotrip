import type Phaser from "phaser";
import {
  project,
  type NavigationRect,
  type Point,
} from "../../packages/core/world.ts";
import { floorPolygon } from "./apartment-art.ts";
import { palettes, type Prop, type Room, type StyleId } from "./rooms.ts";

type Palette = (typeof palettes)[StyleId];
type Graphics = Phaser.GameObjects.Graphics;
function rect(left: number, top: number, right: number, bottom: number) {
  return { left, top, right, bottom };
}
function p(x: number, y: number, z = 0) {
  const at = project({ x, y });
  return { x: at.x, y: at.y - z };
}
function fill(g: Graphics, polygon: Point[], color: number, alpha = 1) {
  g.fillStyle(color, alpha).fillPoints(polygon, true);
}
function panel(
  g: Graphics,
  left: number,
  right: number,
  y: number,
  low: number,
  high: number,
  color: number,
) {
  fill(
    g,
    [p(left, y, low), p(right, y, low), p(right, y, high), p(left, y, high)],
    color,
  );
}
function sidePanel(
  g: Graphics,
  top: number,
  bottom: number,
  x: number,
  low: number,
  high: number,
  color: number,
) {
  fill(
    g,
    [p(x, top, low), p(x, bottom, low), p(x, bottom, high), p(x, top, high)],
    color,
  );
}
function box(
  g: Graphics,
  r: NavigationRect,
  lower: number,
  upper: number,
  surface: number,
  face: number,
  trim: number,
) {
  const a = floorPolygon(r, lower),
    b = floorPolygon(r, upper);
  fill(g, [a[0], a[3], b[3], b[0]], face);
  fill(g, [a[1], a[2], b[2], b[1]], face);
  fill(g, [a[2], a[3], b[3], b[2]], trim);
  fill(g, b, surface);
}
export function drawCafeGroundShadow(g: Graphics, r: NavigationRect) {
  const at = p((r.left + r.right) / 2, (r.top + r.bottom) / 2);
  g.fillStyle(0x212832, 0.22).fillEllipse(
    at.x,
    at.y,
    (r.right - r.left + r.bottom - r.top) * 34,
    (r.right - r.left + r.bottom - r.top) * 11,
  );
}

const cafeStyle: Record<
  StyleId,
  {
    wood: number;
    teak: number;
    ivory: number;
    upholstery: number;
    tile: number;
  }
> = {
  cozy: {
    wood: 0xae7755,
    teak: 0x784e3b,
    ivory: 0xf7e4c9,
    upholstery: 0xa65042,
    tile: 0xb2b8aa,
  },
  premium: {
    wood: 0xa27456,
    teak: 0x594741,
    ivory: 0xf3ead9,
    upholstery: 0x47716d,
    tile: 0x9fada6,
  },
  urban: {
    wood: 0x9a735f,
    teak: 0x5d4c46,
    ivory: 0xe8eddf,
    upholstery: 0x947141,
    tile: 0x99b2ab,
  },
};

export function drawCafeFloor(
  g: Graphics,
  room: Room,
  style: StyleId,
  palette: Palette,
) {
  const decor = cafeStyle[style];
  for (let x = 0; x < room.width; x += 0.6)
    for (let y = 0; y < room.height; y += 0.7) {
      const floor = floorPolygon(
        rect(
          x,
          y,
          Math.min(x + 0.6, room.width),
          Math.min(y + 0.7, room.height),
        ),
      );
      const kitchenArea = y < 2.74 && x < 3.75;
      fill(g, floor, kitchenArea ? decor.tile : palette.floorAlt);
      g.lineStyle(0.6, palette.backdrop, 0.19).strokePoints(floor, true);
    }
  const rug = rect(4.32, 1.02, 6.42, 4.1);
  fill(g, floorPolygon(rug), decor.upholstery, 0.32);
  g.lineStyle(1, decor.upholstery, 0.48).strokePoints(floorPolygon(rug), true);
}

export function drawCafeWalls(
  g: Graphics,
  room: Room,
  style: StyleId,
  palette: Palette,
) {
  const decor = cafeStyle[style],
    height = room.wallHeight ?? 112;
  const door = room.props.find(
    (prop) => prop.silhouette === "cafe-glass-door",
  )?.footprint;
  if (!door) throw new Error("Café floorplan has no entrance");
  for (const [left, right] of [
    [0, door.left],
    [door.right, room.width],
  ]) {
    panel(g, left, right, 0, 0, height, decor.ivory);
    panel(g, left, right, 0, 0, 11, decor.teak);
    panel(g, left, right, 0, height - 3, height, palette.side);
  }
  panel(g, door.left, door.right, 0, 89, height, decor.ivory);
  sidePanel(g, 0, 4.7, 0, 0, height, palette.wall);
  sidePanel(g, 0, 4.7, 0, 0, 8, decor.teak);
  sidePanel(g, 0, 4.7, 0, height - 3, height, palette.side);
  // Far-wall window aligned to banquet seating, menu panel in staff area.
  panel(g, 4.37, 6.63, 0.024, 44, 95, decor.teak);
  panel(g, 4.45, 6.55, 0.037, 48, 91, 0xafc9c8);
  panel(g, 4.45, 6.55, 0.04, 48, 69, 0x88aab0);
  panel(g, 5.46, 5.53, 0.056, 48, 91, decor.teak);
  panel(g, 4.36, 6.65, 0.059, 43, 48, decor.wood);
  panel(g, 0.83, 3.0, 0.033, 77, 105, decor.teak);
  panel(g, 0.91, 2.92, 0.05, 80, 102, 0x314844);
  // Line strokes suggest a menu board without inventing learner text.
  for (const [left, right, z] of [
    [1.04, 2.73, 97],
    [1.05, 1.78, 91],
    [2.02, 2.75, 91],
    [1.04, 1.61, 85],
    [2.04, 2.65, 85],
  ])
    g.lineStyle(1.4, decor.ivory, 0.75).strokePoints([
      p(left, 0.059, z),
      p(right, 0.059, z),
    ]);
}

function ellipsePoints(
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  z: number,
) {
  return Array.from({ length: 24 }, (_, i) =>
    p(
      x + radiusX * Math.cos((i * Math.PI) / 12),
      y + radiusY * Math.sin((i * Math.PI) / 12),
      z,
    ),
  );
}

export function drawCafeProp(
  g: Graphics,
  ground: Graphics,
  prop: Prop,
  style: StyleId,
) {
  const model = prop.silhouette;
  if (!model?.startsWith("cafe-")) return false;
  const { left, top, right, bottom } = prop.footprint;
  const r = prop.footprint,
    height = prop.height,
    decor = cafeStyle[style];
  drawCafeGroundShadow(ground, r);
  if (model === "cafe-counter") {
    box(g, r, 0, height - 7, decor.teak, decor.wood, decor.wood);
    for (let x = left + 0.11; x < right - 0.1; x += 0.17)
      panel(g, x, x + 0.06, bottom + 0.013, 4, height - 7, decor.teak);
    box(
      g,
      rect(left - 0.06, top - 0.07, right + 0.04, bottom + 0.055),
      height - 7,
      height,
      decor.ivory,
      decor.wood,
      decor.wood,
    );
    // A compact till and glass bakery display sit on the counter, away from aisle.
    box(
      g,
      rect(right - 0.75, top + 0.24, right - 0.37, bottom - 0.28),
      height,
      height + 4,
      decor.teak,
      decor.teak,
      decor.teak,
    );
    panel(
      g,
      right - 0.72,
      right - 0.4,
      bottom - 0.28,
      height + 4,
      height + 15,
      0x2e4750,
    );
    const display = rect(left + 0.22, top + 0.11, left + 1.45, bottom - 0.26);
    box(g, display, height, height + 3, decor.wood, decor.teak, decor.teak);
    for (let x = display.left + 0.19; x < display.right - 0.1; x += 0.33) {
      const a = p(x, (display.top + display.bottom) / 2, height + 5);
      g.fillStyle(0xdbad68).fillEllipse(a.x, a.y, 12, 6);
    }
    fill(g, floorPolygon(display, height + 19), 0xa7c8c8, 0.34);
    g.lineStyle(1, 0xd4eeed, 0.65).strokePoints(
      floorPolygon(display, height + 19),
      true,
    );
  } else if (model === "cafe-shelf") {
    box(g, r, 0, 7, decor.wood, decor.teak, decor.teak);
    box(
      g,
      rect(left, top, right, top + 0.14),
      7,
      height,
      decor.wood,
      decor.teak,
      decor.wood,
    );
    for (const x of [left, right - 0.1])
      box(
        g,
        rect(x, top, x + 0.1, bottom),
        7,
        height,
        decor.wood,
        decor.wood,
        decor.teak,
      );
    for (const z of [height * 0.35, height * 0.67, height])
      box(g, r, z - 3, z, decor.ivory, decor.wood, decor.wood);
    for (const z of [height * 0.35, height * 0.67])
      for (let x = left + 0.18; x < right - 0.15; x += 0.25) {
        const cup = p(x, top + (bottom - top) * 0.44, z + 5);
        g.fillStyle(decor.ivory).fillRoundedRect(cup.x - 3, cup.y - 4, 8, 8, 1);
        g.fillStyle(decor.upholstery).fillEllipse(cup.x + 1, cup.y - 4, 7, 3);
      }
  } else if (model === "cafe-banquette") {
    box(g, r, 0, 15, decor.teak, decor.teak, decor.wood);
    box(
      g,
      rect(left, top, right, top + 0.2),
      14,
      height,
      decor.upholstery,
      decor.teak,
      decor.upholstery,
    );
    box(
      g,
      rect(left + 0.03, top + 0.21, right - 0.03, bottom - 0.03),
      15,
      22,
      decor.upholstery,
      decor.teak,
      decor.upholstery,
    );
  } else if (model === "cafe-roundtable") {
    const x = (left + right) / 2,
      y = (top + bottom) / 2;
    box(
      g,
      rect(x - 0.08, y - 0.08, x + 0.08, y + 0.08),
      0,
      height,
      decor.teak,
      decor.teak,
      decor.teak,
    );
    fill(
      g,
      ellipsePoints(x, y, (right - left) / 2, (bottom - top) / 2, height - 4),
      decor.teak,
    );
    fill(
      g,
      ellipsePoints(x, y, (right - left) / 2, (bottom - top) / 2, height),
      decor.wood,
    );
    const cup = p(x - 0.16, y - 0.18, height + 3);
    g.fillStyle(decor.ivory).fillRoundedRect(cup.x - 3, cup.y - 5, 9, 9, 2);
    g.fillStyle(0x6e4b40).fillEllipse(cup.x + 1, cup.y - 5, 8, 3);
  } else if (model === "cafe-chair") {
    for (const x of [left + 0.09, right - 0.14])
      for (const y of [top + 0.09, bottom - 0.14])
        box(
          g,
          rect(x, y, x + 0.055, y + 0.055),
          0,
          18,
          decor.wood,
          decor.teak,
          decor.wood,
        );
    box(g, r, 17, 21, decor.ivory, decor.teak, decor.upholstery);
    box(
      g,
      rect(left, bottom - 0.12, right, bottom),
      20,
      height,
      decor.upholstery,
      decor.teak,
      decor.wood,
    );
  } else {
    // Low-glare glass entry in the wall aperture, aligned to the same plane.
    panel(g, left - 0.03, right + 0.03, 0.07, 0, height, decor.teak);
    panel(g, left + 0.08, right - 0.08, 0.085, 6, height - 5, 0x537682);
    panel(g, left + 0.12, right - 0.12, 0.096, 39, height - 7, 0x8cb1b3);
    panel(
      g,
      (left + right) / 2 - 0.03,
      (left + right) / 2 + 0.03,
      0.108,
      6,
      height - 5,
      decor.teak,
    );
    panel(g, right - 0.28, right - 0.2, 0.112, 28, 43, decor.ivory);
  }
  return true;
}
