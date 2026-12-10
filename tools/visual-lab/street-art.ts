import type Phaser from "phaser";
import {
  project,
  type NavigationRect,
  type Point,
} from "../../packages/core/world.ts";
import { floorPolygon } from "./apartment-art.ts";
import { palettes, type Prop, type Room, type StyleId } from "./rooms.ts";

type Palette = (typeof palettes)[StyleId];
interface StreetSurface {
  asphalt: number;
  sidewalk: number;
  alternatePaving: number;
  curb: number;
  marking: number;
  buildingApron: number;
}
const surface: Record<StyleId, StreetSurface> = {
  cozy: {
    asphalt: 0x545760,
    sidewalk: 0xd9c6a9,
    alternatePaving: 0xe6d5b6,
    curb: 0xa89c8b,
    marking: 0xf2ead2,
    buildingApron: 0xa28d7c,
  },
  premium: {
    asphalt: 0x4d5867,
    sidewalk: 0xbac5cb,
    alternatePaving: 0xc6cfd2,
    curb: 0x919ca7,
    marking: 0xe6ebea,
    buildingApron: 0x8895a4,
  },
  urban: {
    asphalt: 0x43565e,
    sidewalk: 0xa4bab4,
    alternatePaving: 0xb7cbc1,
    curb: 0x78918c,
    marking: 0xdce9de,
    buildingApron: 0x6e8f8e,
  },
};

function tile(
  g: Phaser.GameObjects.Graphics,
  rect: NavigationRect,
  color: number,
  alpha = 1,
) {
  g.fillStyle(color, alpha).fillPoints(floorPolygon(rect), true);
}
function outline(
  g: Phaser.GameObjects.Graphics,
  rect: NavigationRect,
  color: number,
  alpha = 1,
) {
  g.lineStyle(0.75, color, alpha).strokePoints(floorPolygon(rect), true);
}

function rectangle(
  left: number,
  top: number,
  right: number,
  bottom: number,
): NavigationRect {
  return { left, top, right, bottom };
}

export function drawStreet(
  g: Phaser.GameObjects.Graphics,
  room: Room,
  style: StyleId,
  palette: Palette,
) {
  const place = surface[style];
  // Planar layers match the movement model: the pavement and the strip
  // between crosswalk markings are walkable, not the side lanes.
  const [sidewalk, crossing] = room.walkable ?? [];
  if (!sidewalk || !crossing)
    throw new Error("Street requires marked navigation");
  tile(g, rectangle(0, 0, room.width, room.height), place.asphalt);
  tile(g, rectangle(0, 0, room.width, sidewalk.top), place.buildingApron);
  const curbStart = sidewalk.bottom - 0.08;

  for (let y = sidewalk.top; y < curbStart; y += 0.7) {
    const lane = Math.round((y - sidewalk.top) / 0.7);
    for (let x = lane % 2 ? -0.44 : 0; x < room.width; x += 0.88) {
      const paving = rectangle(
        Math.max(0, x),
        y,
        Math.min(room.width, x + 0.88),
        Math.min(curbStart, y + 0.7),
      );
      tile(
        g,
        paving,
        (Math.round(x / 0.88) + lane * 3) % 8 === 2
          ? place.alternatePaving
          : place.sidewalk,
      );
      outline(g, paving, palette.backdrop, 0.15);
    }
  }

  for (const [start, stop] of [
    [0, crossing.left],
    [crossing.right, room.width],
  ]) {
    tile(
      g,
      rectangle(start, curbStart, stop, sidewalk.bottom + 0.12),
      place.curb,
    );
    tile(
      g,
      rectangle(start, curbStart, stop, curbStart + 0.04),
      place.marking,
      0.64,
    );
  }
  tile(
    g,
    rectangle(crossing.left, curbStart, crossing.right, sidewalk.bottom + 0.12),
    place.sidewalk,
  );
  for (let x = crossing.left + 0.04; x + 0.14 < crossing.right; x += 0.28) {
    tile(
      g,
      rectangle(x, sidewalk.bottom + 0.14, x + 0.145, room.height - 0.22),
      place.marking,
      0.94,
    );
  }
  // Centerline breaks at the marked crossing.
  for (const [start, stop] of [
    [0, crossing.left],
    [crossing.right, room.width],
  ]) {
    for (let x = start + 0.29; x + 0.34 < stop; x += 0.9)
      tile(g, rectangle(x, 6.86, x + 0.34, 6.932), place.marking, 0.58);
  }
  // Door step/plinths tie the façades to the same sidewalk plane.
  for (const prop of room.props) {
    if (prop.id === "street-planter" || prop.id === "street-bike-rack")
      continue;
    const { left, right, top, bottom } = prop.footprint;
    tile(
      g,
      rectangle(
        Math.max(0, left - 0.08),
        top,
        Math.min(room.width, right + 0.08),
        bottom + 0.2,
      ),
      place.curb,
    );
  }
}

export function streetShadow(footprint: NavigationRect): Point[] {
  const { left, right, top, bottom } = footprint;
  return floorPolygon({
    left: left + 0.02,
    top: top + 0.02,
    right: right + 0.07,
    bottom: bottom + 0.05,
  });
}

function yFace(rect: NavigationRect, height: number, lower = 0) {
  const { left, right, bottom } = rect;
  const a = project({ x: left, y: bottom }),
    b = project({ x: right, y: bottom });
  return [
    { x: a.x, y: a.y - lower },
    { x: b.x, y: b.y - lower },
    { x: b.x, y: b.y - height },
    { x: a.x, y: a.y - height },
  ];
}
function greenGlass(
  g: Phaser.GameObjects.Graphics,
  rect: NavigationRect,
  lower: number,
  top: number,
  palette: Palette,
) {
  g.fillStyle(palette.backdrop).fillPoints(yFace(rect, top, lower), true);
  const glass = {
    ...rect,
    left: rect.left + 0.05,
    right: rect.right - 0.05,
    bottom: rect.bottom + 0.008,
  };
  g.fillStyle(0x7d9da5).fillPoints(yFace(glass, top - 1.5, lower + 1.5), true);
}

// The Blender street kit has independent facade planes rather than
// full building shells. Build the envelopes from the same fixed footprints
// and draw them behind the corresponding prop plane.
export function drawStreetShell(
  g: Phaser.GameObjects.Graphics,
  room: Room,
  palette: Palette,
) {
  for (const id of ["street-store", "street-cafe", "street-door"]) {
    const prop = room.props.find((entry) => entry.id === id);
    if (!prop || !prop.visualAnchor) continue;
    const r = { ...prop.footprint, bottom: prop.visualAnchor.y - 0.12 };
    const height = id === "street-door" ? 110 : id === "street-store" ? 77 : 82;
    const base = floorPolygon(r),
      trim = floorPolygon(r, height - 5),
      roof = floorPolygon(r, height);
    g.fillStyle(palette.wall).fillPoints(
      [base[2], base[3], trim[3], trim[2]],
      true,
    );
    g.fillStyle(palette.side).fillPoints(
      [base[1], base[2], trim[2], trim[1]],
      true,
    );
    g.fillStyle(palette.front).fillPoints(
      [trim[2], trim[3], roof[3], roof[2]],
      true,
    );
    g.fillStyle(palette.backdrop, 0.88).fillPoints(
      [trim[1], trim[2], roof[2], roof[1]],
      true,
    );
    g.fillStyle(palette.floorAlt).fillPoints(roof, true);
    if (id === "street-door") {
      for (const x of [r.left + 0.22, r.left + 0.8, r.left + 1.38])
        greenGlass(
          g,
          rectangle(x, r.top, x + 0.44, r.bottom + 0.01),
          77,
          100,
          palette,
        );
    }
  }
}

export function drawStreetProp(
  g: Phaser.GameObjects.Graphics,
  prop: Prop,
  palette: Palette,
) {
  if (!["street-cafe", "street-door", "street-store"].includes(prop.id))
    return false;
  const { left, top, right, bottom } = prop.footprint;
  const y = prop.visualAnchor?.y ?? bottom;
  const panel = rectangle(left, top, right, y);
  g.fillStyle(palette.front).fillPoints(yFace(panel, prop.height), true);
  g.fillStyle(palette.floorAlt).fillPoints(
    yFace({ ...panel, bottom: y + 0.018 }, prop.height, prop.height - 7),
    true,
  );
  if (prop.id === "street-store") {
    const fascia = { ...panel, bottom: y + 0.022 };
    g.fillStyle(0x487e73).fillPoints(yFace(fascia, 66, 53), true);
    g.fillStyle(0xd8dec8).fillPoints(
      yFace({ ...fascia, bottom: y + 0.026 }, 55, 53),
      true,
    );
    greenGlass(
      g,
      rectangle(left + 0.14, top, right - 0.14, y + 0.036),
      3,
      51,
      palette,
    );
    const a = project({ x: right - 0.3, y: y + 0.048 });
    g.fillStyle(0xe2e9d0).fillRect(a.x - 1.3, a.y - 29, 2.6, 9);
  } else if (prop.exit) {
    const midpoint = (left + right) / 2;
    greenGlass(
      g,
      rectangle(left + 0.18, top, midpoint - 0.03, y + 0.036),
      5,
      prop.height - 10,
      palette,
    );
    greenGlass(
      g,
      rectangle(midpoint + 0.03, top, right - 0.18, y + 0.036),
      5,
      prop.height - 10,
      palette,
    );
  } else {
    greenGlass(
      g,
      rectangle(left + 0.16, top, right - 0.78, y + 0.036),
      22,
      prop.height - 10,
      palette,
    );
    greenGlass(
      g,
      rectangle(right - 0.67, top, right - 0.16, y + 0.036),
      5,
      prop.height - 10,
      palette,
    );
  }
  return true;
}
