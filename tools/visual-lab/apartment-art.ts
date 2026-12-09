import type Phaser from "phaser";
import {
  project,
  type Point,
  type NavigationRect,
} from "../../packages/core/world.ts";
import { palettes, type Prop, type Room, type StyleId } from "./rooms.ts";

type Palette = (typeof palettes)[StyleId];

function p(x: number, y: number, height = 0) {
  const at = project({ x, y });
  return { x: at.x, y: at.y - height };
}
function polygon(
  g: Phaser.GameObjects.Graphics,
  points: Point[],
  color: number,
  alpha = 1,
) {
  g.fillStyle(color, alpha).fillPoints(points, true);
}

export function floorPolygon(rect: NavigationRect, z = 0) {
  return [
    p(rect.left, rect.top, z),
    p(rect.right, rect.top, z),
    p(rect.right, rect.bottom, z),
    p(rect.left, rect.bottom, z),
  ];
}

function yFace(left: number, right: number, y: number, z0: number, z1: number) {
  return [p(left, y, z0), p(right, y, z0), p(right, y, z1), p(left, y, z1)];
}
function xFace(top: number, bottom: number, x: number, z0: number, z1: number) {
  return [p(x, top, z0), p(x, bottom, z0), p(x, bottom, z1), p(x, top, z1)];
}

function plane(
  g: Phaser.GameObjects.Graphics,
  left: number,
  right: number,
  y: number,
  low: number,
  high: number,
  color: number,
) {
  polygon(g, yFace(left, right, y, low, high), color);
}

export function drawApartmentFloor(
  g: Phaser.GameObjects.Graphics,
  room: Room,
  palette: Palette,
) {
  // Floor planks replace the calibration tiles here, not the walkable geometry.
  for (let x = 0; x < room.width; x += 0.5) {
    for (let y = 0; y < room.height; y += 1) {
      const strip = floorPolygon({
        left: x,
        top: y,
        right: x + 0.5,
        bottom: y + 1,
      });
      polygon(
        g,
        strip,
        (x * 6 + y * 5) % 7 < 2 ? palette.floorAlt : palette.floor,
      );
      g.lineStyle(0.65, palette.backdrop, 0.15).strokePoints(strip, true);
    }
  }
  const rug = { left: 0.92, top: 1.22, right: 4.55, bottom: 3.96 };
  polygon(g, floorPolygon(rug), palette.backdrop, 0.23);
  polygon(
    g,
    floorPolygon({ left: 0.99, top: 1.29, right: 4.48, bottom: 3.89 }),
    palette.wall,
    0.42,
  );
}

export function drawApartmentShell(
  g: Phaser.GameObjects.Graphics,
  room: Room,
  palette: Palette,
) {
  const z = room.wallHeight ?? 108;
  const entry = room.props.find(
    (prop) => prop.silhouette === "door",
  )?.footprint;
  if (!entry) throw new Error("Apartment shell is missing a door");
  // The y=0 plane runs behind the sofa's back; the door uses a physically
  // corresponding opening in this same plane, not an opaque block.
  for (const [start, end] of [
    [0, entry.left],
    [entry.right, room.width],
  ]) {
    plane(g, start, end, 0, 0, z, palette.wall);
    plane(g, start, end, 0, 0, 5, palette.backdrop);
    plane(g, start, end, 0, z - 3, z, palette.floorAlt);
  }
  plane(g, entry.left, entry.right, 0, 88, z, palette.wall);
  // The trim belongs to the wall opening, not to the door raster. It hides
  // the shadowed jamb and keeps the aperture legible at tablet/phone scale.
  plane(
    g,
    entry.left - 0.055,
    entry.left + 0.1,
    0.035,
    0,
    90,
    palette.floorAlt,
  );
  plane(
    g,
    entry.right - 0.1,
    entry.right + 0.055,
    0.035,
    0,
    90,
    palette.floorAlt,
  );
  plane(
    g,
    entry.left - 0.055,
    entry.right + 0.055,
    0.035,
    85,
    90,
    palette.floorAlt,
  );
  plane(g, entry.left, entry.right, 0, z - 3, z, palette.floorAlt);
  polygon(g, xFace(0, 5, 0, 0, z), palette.floorAlt);
  polygon(g, xFace(0, 5, 0, 0, 5), palette.backdrop);
  polygon(g, xFace(0, 5, 0, z - 3, z), palette.wall);
  polygon(g, xFace(4.95, 5.06, 0, 0, z), palette.wall);
  // Window is drawn onto the side wall, not over the playable floor.
  const sillColor = palette.backdrop;
  polygon(g, xFace(1.15, 3.85, 0.01, 41, 93), sillColor);
  polygon(g, xFace(1.29, 3.71, 0.026, 45, 89), 0xc5dddc);
  polygon(g, xFace(1.29, 3.71, 0.028, 45, 67), 0x92b8bf);
  polygon(g, xFace(2.47, 2.54, 0.04, 45, 89), sillColor);
  polygon(g, xFace(1.15, 3.85, 0.055, 39, 43), palette.side);
  // Decorative wall panels are lightweight cutaway geometry.
  for (const [start, end] of [
    [1.7, 2.45],
    [2.67, 3.42],
  ]) {
    plane(g, start, end, 0.026, 67, 94, palette.backdrop);
    plane(g, start + 0.05, end - 0.05, 0.041, 70, 91, palette.floorAlt);
    plane(g, start + 0.11, end - 0.12, 0.047, 73, 83, palette.side);
  }
}

function prism(
  g: Phaser.GameObjects.Graphics,
  r: NavigationRect,
  low: number,
  top: number,
  palette: Palette,
) {
  const a = floorPolygon(r, low),
    b = floorPolygon(r, top);
  polygon(g, [a[1], a[2], b[2], b[1]], palette.front);
  polygon(g, [a[2], a[3], b[3], b[2]], palette.side);
  polygon(g, b, palette.top);
}

export function drawApartmentProp(
  g: Phaser.GameObjects.Graphics,
  prop: Prop,
  palette: Palette,
) {
  const box = prop.footprint,
    { left, right, top, bottom } = box;
  if (prop.silhouette === "door") {
    const y = 0.07;
    plane(g, left, right, y, 0, prop.height, palette.backdrop);
    plane(
      g,
      left + 0.09,
      right - 0.09,
      y + 0.02,
      0,
      prop.height - 4,
      palette.front,
    );
    plane(
      g,
      left + 0.16,
      right - 0.16,
      y + 0.04,
      6,
      prop.height - 10,
      palette.side,
    );
    plane(
      g,
      left + 0.21,
      right - 0.21,
      y + 0.05,
      56,
      prop.height - 15,
      palette.wall,
    );
    const knob = p(right - 0.3, y + 0.06, 42);
    g.fillStyle(0xe7d8b0).fillEllipse(knob.x, knob.y, 5, 4);
    polygon(
      g,
      floorPolygon({ left, right, top: 0, bottom: 0.15 }),
      palette.floorAlt,
    );
    return true;
  }
  if (prop.silhouette === "table") {
    for (const x of [left + 0.25, right - 0.25])
      for (const y of [top + 0.25, bottom - 0.25]) {
        const leg = {
          left: x - 0.045,
          top: y - 0.045,
          right: x + 0.045,
          bottom: y + 0.045,
        };
        prism(g, leg, 0, prop.height - 3, palette);
      }
    const center = { x: (left + right) / 2, y: (top + bottom) / 2 };
    const ring = (z: number) =>
      Array.from({ length: 32 }, (_, index) => {
        const angle = (index * Math.PI) / 16;
        return p(
          center.x + (right - left) * 0.5 * Math.cos(angle),
          center.y + (bottom - top) * 0.5 * Math.sin(angle),
          z,
        );
      });
    const lower = ring(prop.height - 4),
      upper = ring(prop.height);
    polygon(g, lower, palette.front);
    for (let i = 0; i < 32; i++)
      polygon(
        g,
        [lower[i], lower[(i + 1) % 32], upper[(i + 1) % 32], upper[i]],
        palette.front,
      );
    polygon(g, upper, palette.top);
    return true;
  }
  if (prop.silhouette === "lamp") {
    const center = { x: (left + right) / 2, y: (top + bottom) / 2 };
    const ground = p(center.x, center.y);
    const lampTop = p(center.x, center.y, prop.height - 9);
    g.fillStyle(palette.front).fillEllipse(ground.x, ground.y, 19, 8);
    g.lineStyle(3, palette.backdrop).lineBetween(
      ground.x,
      ground.y,
      lampTop.x,
      lampTop.y,
    );
    polygon(
      g,
      [
        { x: lampTop.x - 12, y: lampTop.y + 5 },
        { x: lampTop.x + 12, y: lampTop.y + 5 },
        { x: lampTop.x + 6, y: lampTop.y - 9 },
        { x: lampTop.x - 6, y: lampTop.y - 9 },
      ],
      palette.floorAlt,
    );
    return true;
  }
  if (prop.silhouette === "sofa") {
    prism(g, box, 4, 16, palette);
    prism(
      g,
      { left, top, right, bottom: top + 0.21 },
      14,
      prop.height - 4,
      palette,
    );
    for (const side of [left, right - 0.23])
      prism(
        g,
        { left: side, top, right: side + 0.23, bottom },
        12,
        29,
        palette,
      );
    const middle = (left + right) / 2;
    for (const [start, end] of [
      [left + 0.24, middle - 0.03],
      [middle + 0.03, right - 0.24],
    ])
      prism(
        g,
        { left: start, top: top + 0.23, right: end, bottom: bottom - 0.12 },
        16,
        21,
        palette,
      );
    return true;
  }
  return false;
}
