import type Phaser from "phaser";
import {
  project,
  type NavigationRect,
  type Point,
} from "../../packages/core/world.ts";
import { floorPolygon } from "./apartment-art.ts";
import type { palettes, Prop, Room, StyleId } from "./rooms.ts";

type Palette = (typeof palettes)[StyleId];

function p(x: number, y: number, height = 0) {
  const point = project({ x, y });
  return { x: point.x, y: point.y - height };
}

function fill(
  g: Phaser.GameObjects.Graphics,
  points: Point[],
  color: number,
  alpha = 1,
) {
  g.fillStyle(color, alpha).fillPoints(points, true);
}

function front(
  g: Phaser.GameObjects.Graphics,
  x0: number,
  x1: number,
  y: number,
  z0: number,
  z1: number,
  color: number,
) {
  fill(g, [p(x0, y, z0), p(x1, y, z0), p(x1, y, z1), p(x0, y, z1)], color);
}

function side(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  color: number,
) {
  fill(g, [p(x, y0, z0), p(x, y1, z0), p(x, y1, z1), p(x, y0, z1)], color);
}

function line(
  g: Phaser.GameObjects.Graphics,
  a: Point,
  b: Point,
  width: number,
  color: number,
) {
  g.lineStyle(width, color).lineBetween(a.x, a.y, b.x, b.y);
}

function panel(
  g: Phaser.GameObjects.Graphics,
  r: NavigationRect,
  bottom: number,
  top: number,
  palette: Palette,
) {
  front(g, r.left, r.right, r.bottom, bottom, top, palette.front);
  side(g, r.right, r.top, r.bottom, bottom, top, palette.side);
  fill(g, floorPolygon(r, top), palette.top);
}

export function drawWorkplaceFloor(
  g: Phaser.GameObjects.Graphics,
  room: Room,
  palette: Palette,
) {
  for (let y = 0; y < room.height; y++) {
    for (let x = 0; x < room.width; x++) {
      const tile = floorPolygon({
        left: x,
        top: y,
        right: x + 1,
        bottom: y + 1,
      });
      fill(
        g,
        tile,
        (x * 5 + y * 3) % 11 < 4 ? palette.floorAlt : palette.floor,
      );
      g.lineStyle(0.6, palette.backdrop, 0.13).strokePoints(tile, true);
    }
  }
  // Painted circulation lane between loading/inspection and the receiving door.
  fill(
    g,
    floorPolygon({ left: 4.25, top: 2.08, right: 8.72, bottom: 4.2 }),
    palette.wall,
    0.31,
  );
  for (const y of [2.08, 4.2]) {
    for (let x = 4.25; x < 8.5; x += 0.57)
      line(g, p(x, y), p(x + 0.27, y), 1.45, 0xe1ca81);
  }
  const receive = { left: 7.0, top: 4.93, right: 8.3, bottom: 5.96 };
  g.lineStyle(1.25, 0xe1ca81, 0.8).strokePoints(floorPolygon(receive), true);
}

export function drawWorkplaceShell(
  g: Phaser.GameObjects.Graphics,
  room: Room,
  palette: Palette,
) {
  const wallHeight = room.wallHeight ?? 102;
  const door = room.props.find(
    (prop) => prop.workplaceKind === "door",
  )!.footprint;
  for (const [start, end] of [
    [0, door.left],
    [door.right, room.width],
  ]) {
    front(g, start, end, 0, 0, wallHeight, palette.wall);
    front(g, start, end, 0.015, 0, 5, palette.backdrop);
    front(g, start, end, 0.015, wallHeight - 3, wallHeight, palette.floorAlt);
  }
  front(g, door.left, door.right, 0, 60, wallHeight, palette.wall);
  front(
    g,
    door.left - 0.04,
    door.right + 0.04,
    0.022,
    59,
    62,
    palette.floorAlt,
  );
  for (const x of [door.left, door.right])
    front(g, x - 0.028, x + 0.028, 0.024, 0, 62, palette.floorAlt);

  side(g, 0, 0, 5.22, 0, wallHeight, palette.floorAlt);
  side(g, 0.02, 0, 5.22, 0, 5, palette.backdrop);
  side(g, 0.025, 0, 5.22, wallHeight - 3, wallHeight, palette.wall);
  side(g, 0.031, 1.03, 3.97, 42, 91, palette.backdrop);
  side(g, 0.042, 1.16, 3.84, 47, 86, 0xbcd5d9);
  side(g, 0.048, 1.16, 3.84, 47, 63, 0x8aafbe);
  side(g, 0.055, 2.44, 2.53, 47, 86, palette.backdrop);
  side(g, 0.06, 1.02, 3.98, 39, 43, palette.side);
}

export function drawWorkplaceProp(
  g: Phaser.GameObjects.Graphics,
  prop: Prop,
  palette: Palette,
): boolean {
  const r = prop.footprint;
  switch (prop.workplaceKind) {
    case "desk": {
      for (const x of [r.left + 0.16, r.right - 0.16]) {
        panel(
          g,
          {
            left: x - 0.035,
            right: x + 0.035,
            top: r.top + 0.04,
            bottom: r.bottom - 0.04,
          },
          0,
          42,
          palette,
        );
      }
      panel(g, r, 41, 44, palette);
      const mount = prop.attachments?.[0];
      if (mount) {
        const { x, y } = mount.point;
        fill(
          g,
          floorPolygon(
            {
              left: x - 0.22,
              right: x + 0.22,
              top: y - 0.14,
              bottom: y + 0.17,
            },
            mount.z,
          ),
          palette.backdrop,
        );
        front(g, x - 0.22, x + 0.22, y - 0.12, mount.z, mount.z + 12, 0x436077);
        front(
          g,
          x - 0.19,
          x + 0.19,
          y - 0.121,
          mount.z + 1,
          mount.z + 10,
          0x77a2b3,
        );
      }
      return true;
    }
    case "rack":
      for (const x of [r.left, r.right])
        for (const y of [r.top, r.bottom])
          line(g, p(x, y), p(x, y, 72), 3.3, palette.backdrop);
      for (const z of [13, 31, 48, 66]) panel(g, r, z - 2, z, palette);
      return true;
    case "parcels": {
      panel(g, { ...r, right: r.left + 0.38 }, 0, 13, palette);
      panel(g, { ...r, left: r.left + 0.39 }, 0, 18, palette);
      return true;
    }
    case "door":
      front(g, r.left, r.right, 0.1, 0, 59, palette.backdrop);
      front(g, r.left + 0.08, r.right - 0.08, 0.12, 4, 55, 0x6798ad);
      front(g, 7.32, 7.43, 0.14, 0, 58, palette.side);
      line(g, p(7.16, 0.15, 34), p(7.16, 0.15, 42), 2, palette.floorAlt);
      line(g, p(7.59, 0.15, 34), p(7.59, 0.15, 42), 2, palette.floorAlt);
      return true;
    default:
      return false;
  }
}
