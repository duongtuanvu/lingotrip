import type Phaser from "phaser";
import {
  project,
  type NavigationRect,
  type Point,
} from "../../packages/core/world.ts";
import { floorPolygon } from "./apartment-art.ts";
import { palettes, type Prop, type Room, type StyleId } from "./rooms.ts";

type Palette = (typeof palettes)[StyleId];
type Graphic = Phaser.GameObjects.Graphics;
function at(x: number, y: number, z = 0) {
  const onFloor = project({ x, y });
  return { x: onFloor.x, y: onFloor.y - z };
}
function r(
  left: number,
  top: number,
  right: number,
  bottom: number,
): NavigationRect {
  return { left, top, right, bottom };
}
function fill(g: Graphic, polygon: Point[], color: number, alpha = 1) {
  g.fillStyle(color, alpha).fillPoints(polygon, true);
}
function wall(
  g: Graphic,
  left: number,
  right: number,
  y: number,
  base: number,
  top: number,
  color: number,
) {
  fill(
    g,
    [
      at(left, y, base),
      at(right, y, base),
      at(right, y, top),
      at(left, y, top),
    ],
    color,
  );
}
function sides(
  g: Graphic,
  left: number,
  right: number,
  x: number,
  base: number,
  top: number,
  color: number,
) {
  fill(
    g,
    [
      at(x, left, base),
      at(x, right, base),
      at(x, right, top),
      at(x, left, top),
    ],
    color,
  );
}
function box(
  g: Graphic,
  rect: NavigationRect,
  bottom: number,
  top: number,
  plane: number,
  wall: number,
) {
  const a = floorPolygon(rect, bottom),
    b = floorPolygon(rect, top);
  fill(g, [a[1], a[2], b[2], b[1]], wall);
  fill(g, [a[2], a[3], b[3], b[2]], wall);
  fill(g, b, plane);
}
const retail: Record<
  StyleId,
  { soft: number; frame: number; stripe: number; cartons: number[] }
> = {
  cozy: {
    soft: 0xe2d9bf,
    frame: 0x695c4c,
    stripe: 0x70a496,
    cartons: [0xbc8163, 0xd9b27d, 0x749b8f, 0xaaa2bd],
  },
  premium: {
    soft: 0xe6eae2,
    frame: 0x46594f,
    stripe: 0x55958a,
    cartons: [0xb77b65, 0xd5be86, 0x77a09c, 0x7d83a4],
  },
  urban: {
    soft: 0xd8e4da,
    frame: 0x435b58,
    stripe: 0x619892,
    cartons: [0xad715f, 0xdab785, 0x8eb296, 0x8096bd],
  },
};

export function drawStoreFloor(
  floor: Graphic,
  walls: Graphic,
  room: Room,
  style: StyleId,
  palette: Palette,
) {
  const pane = retail[style],
    height = room.wallHeight ?? 107;
  for (let x = 0; x < room.width; x += 0.72)
    for (let y = 0; y < room.height; y += 0.72) {
      const tile = floorPolygon(
        r(
          x,
          y,
          Math.min(room.width, x + 0.72),
          Math.min(room.height, y + 0.72),
        ),
      );
      fill(floor, tile, palette.floorAlt);
      floor.lineStyle(0.7, palette.backdrop, 0.21).strokePoints(tile, true);
    }
  const door = room.props.find(({ id }) => id === "store-door")?.footprint;
  if (!door) throw new Error("Store missing fitted entrance");
  const mat = r(door.left - 0.08, 0.42, door.right + 0.08, 1.58);
  fill(floor, floorPolygon(mat), pane.frame, 0.34);
  floor.lineStyle(1.3, pane.frame, 0.53).strokePoints(floorPolygon(mat), true);
  // Thin floor tape marks the end of the cashier queue without blocking it.
  for (let x = 5.27; x < 7.44; x += 0.38)
    fill(floor, floorPolygon(r(x, 4.33, x + 0.24, 4.41)), pane.stripe, 0.72);

  for (const [left, right] of [
    [0, door.left],
    [door.right, room.width],
  ]) {
    wall(walls, left, right, 0, 0, height, pane.soft);
    wall(walls, left, right, 0.014, 0, 5, pane.frame);
    wall(walls, left, right, 0.016, 73, 82, pane.stripe);
  }
  wall(walls, door.left, door.right, 0, 86, height, pane.soft);
  sides(walls, 0, 4.56, 0, 0, height, palette.wall);
  sides(walls, 0, 4.56, 0.018, 0, 5, pane.frame);
  sides(walls, 0, 4.56, 0.02, 73, 82, pane.stripe);
  // A pale glazed wall panel sits on the side-wall plane.
  sides(walls, 1.3, 3.6, 0.034, 42, 93, pane.frame);
  sides(walls, 1.39, 3.51, 0.048, 46, 89, 0xabc8c6);
  sides(walls, 2.42, 2.48, 0.065, 46, 89, pane.frame);
}

export function drawStoreProp(g: Graphic, prop: Prop, style: StyleId) {
  if (!prop.silhouette?.startsWith("store-")) return false;
  const pack = retail[style],
    { left, top, right, bottom } = prop.footprint,
    h = prop.height;
  if (prop.silhouette === "store-glass-door") {
    wall(g, left - 0.03, right + 0.03, 0.07, 0, h, pack.frame);
    wall(g, left + 0.1, right - 0.1, 0.085, 4, h - 5, 0x71969d);
    wall(g, left + 0.13, right - 0.13, 0.095, 31, h - 7, 0xb0cbca);
    wall(g, left + 0.12, right - 0.12, 0.103, 30, 34, pack.soft);
    wall(g, right - 0.32, right - 0.24, 0.116, 23, 48, pack.frame);
  } else if (prop.silhouette === "store-cashier") {
    box(g, prop.footprint, 0, h - 4, pack.cartons[1], pack.frame);
    box(
      g,
      r(left - 0.05, top - 0.06, right + 0.05, bottom + 0.04),
      h - 4,
      h,
      pack.soft,
      pack.stripe,
    );
    const screen = r(left + 0.91, top + 0.2, left + 1.58, top + 0.63);
    box(g, screen, h, h + 2, pack.frame, pack.frame);
    wall(
      g,
      screen.left,
      screen.right,
      screen.top + 0.12,
      h + 2,
      h + 17,
      0x324853,
    );
  } else {
    box(g, r(left, top, right, top + 0.11), 0, h, pack.frame, pack.frame);
    for (const x of [left, right - 0.085])
      box(g, r(x, top, x + 0.085, bottom), 0, h, pack.stripe, pack.frame);
    for (const z of [9, h * 0.49, h]) {
      box(g, prop.footprint, z - 3, z, pack.soft, pack.frame);
      if (z === h) continue;
      for (
        let x = left + 0.19, index = 0;
        x + 0.2 < right - 0.08;
        x += 0.29, index++
      ) {
        const y = top + 0.16 + (index % 2) * 0.07;
        const carton = r(x, y, x + 0.22, y + 0.29);
        box(
          g,
          carton,
          z,
          z + 9 + (index % 3) * 3,
          pack.cartons[index % 4],
          pack.cartons[(index + 1) % 4],
        );
        wall(
          g,
          x + 0.025,
          x + 0.18,
          carton.bottom + 0.015,
          z + 2,
          z + 5,
          pack.soft,
        );
      }
    }
  }
  return true;
}
