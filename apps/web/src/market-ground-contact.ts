import type Phaser from "phaser";
import type { Point } from "../../../packages/core/world.ts";

type XY = readonly [number, number];
type GroundProfile = {
  readonly texture: string;
  readonly pivot: XY;
  readonly feet: readonly XY[];
  readonly broad?: boolean;
};

/** Normalized image coordinates measured against the feet in the original cutouts. */
const profile = (
  texture: string,
  pivot: XY,
  feet: readonly XY[],
  broad = false,
): GroundProfile => ({ texture, pivot, feet, broad });
const shelf = (id: string) => `market-${id}-raster-v1`;

export const marketGroundProfiles: Readonly<Record<string, GroundProfile>> = {
  produce1: profile(
    "market-produce-display-v1",
    [0.52, 0.8],
    [
      [0.09, 0.76],
      [0.61, 0.975],
      [0.9, 0.768],
    ],
  ),
  produce2: profile(
    shelf("produce-canopy"),
    [0.49, 0.815],
    [
      [0.12, 0.82],
      [0.3, 0.95],
      [0.71, 0.65],
      [0.89, 0.78],
    ],
  ),
  "fruit-crate": profile(
    shelf("fruit-crate"),
    [0.52, 0.875],
    [
      [0.09, 0.7],
      [0.52, 0.966],
      [0.911, 0.747],
    ],
    true,
  ),
  "vegetable-crate": profile(
    shelf("vegetable-crate"),
    [0.51, 0.875],
    [
      [0.076, 0.695],
      [0.53, 0.966],
      [0.918, 0.737],
    ],
    true,
  ),
  "fruit-sample": profile(
    shelf("fruit-sample"),
    [0.51, 0.82],
    [
      [0.07, 0.713],
      [0.3, 0.962],
      [0.9, 0.67],
    ],
  ),
  "seasonal-fruit": profile(
    shelf("seasonal-fruit"),
    [0.5, 0.9],
    [
      [0.25, 0.85],
      [0.482, 0.938],
      [0.742, 0.795],
    ],
    true,
  ),
  "market-scale": profile(
    shelf("market-scale"),
    [0.52, 0.855],
    [
      [0.13, 0.78],
      [0.44, 0.965],
      [0.86, 0.77],
    ],
  ),
  "packing-station": profile(
    shelf("packing-station"),
    [0.51, 0.845],
    [
      [0.1, 0.74],
      [0.46, 0.96],
      [0.9, 0.75],
    ],
  ),
  "greens-shelf": profile(
    shelf("greens-shelf"),
    [0.51, 0.86],
    [
      [0.06, 0.656],
      [0.61, 0.967],
      [0.945, 0.668],
    ],
    true,
  ),
  "dry-goods": profile(
    shelf("dry-goods"),
    [0.52, 0.84],
    [
      [0.07, 0.73],
      [0.52, 0.967],
      [0.9, 0.79],
    ],
  ),
  aromatics: profile(
    shelf("aromatics"),
    [0.51, 0.86],
    [
      [0.08, 0.73],
      [0.48, 0.964],
      [0.9, 0.74],
    ],
  ),
  "produce-sign": profile(
    "market-produce-wood-sign-v1",
    [0.54, 0.94],
    [[0.54, 0.936]],
  ),
};

export function marketGroundProfile(id: string, texture: string) {
  const entry = Object.hasOwn(marketGroundProfiles, id)
    ? marketGroundProfiles[id]
    : undefined;
  return entry?.texture === texture ? entry : undefined;
}

export type ContactPatch = { points: Point[]; radius: number; broad: boolean };

export function marketContactPatch(
  at: Point,
  width: number,
  height: number,
  art: GroundProfile,
): ContactPatch {
  return {
    points: art.feet.map(([u, v]) => ({
      x: at.x + (u - art.pivot[0]) * width,
      y: at.y + (v - art.pivot[1]) * height,
    })),
    radius: Math.min(6.5, Math.max(3, Math.min(width, height) * 0.078)),
    broad: art.broad ?? false,
  };
}

const key = "market-ground-contact-v2";

/** Bake all contacts once, keeping the original shadows for unsupported art and legacy maps. */
export function paintMarketGroundContacts(
  scene: Phaser.Scene,
  patches: readonly ContactPatch[],
) {
  const points = patches.flatMap((p) => p.points);
  if (!points.length) return false;
  const left = Math.floor(Math.min(...points.map((p) => p.x)) - 20);
  const top = Math.floor(Math.min(...points.map((p) => p.y)) - 20);
  const width = Math.ceil(Math.max(...points.map((p) => p.x)) + 20) - left;
  const height = Math.ceil(Math.max(...points.map((p) => p.y)) + 20) - top;
  if (width > 1600 || height > 900) return false;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return false;
  const c = texture.getContext();
  const shade = (
    x: number,
    y: number,
    rx: number,
    ry: number,
    a: number,
    angle = 0,
  ) => {
    c.save();
    c.translate(x - left, y - top);
    c.rotate(angle);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(52,40,31,${a})`);
    g.addColorStop(0.52, `rgba(52,40,31,${a * 0.55})`);
    g.addColorStop(1, "rgba(52,40,31,0)");
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  };
  for (const patch of patches) {
    const { points: supports, radius: r, broad } = patch;
    const minX = Math.min(...supports.map((p) => p.x)),
      maxX = Math.max(...supports.map((p) => p.x));
    const minY = Math.min(...supports.map((p) => p.y)),
      maxY = Math.max(...supports.map((p) => p.y));
    shade(
      (minX + maxX) / 2 + 4,
      (minY + maxY) / 2 + 3,
      (maxX - minX) / 2 + r * 1.8,
      (maxY - minY) / 2 + r * 1.0,
      broad ? 0.35 : 0.25,
    );
    for (const p of supports) {
      shade(
        p.x + 2.5,
        p.y + 1.6,
        r * (broad ? 2.0 : 1.65),
        r * 0.8,
        0.37,
        0.22,
      );
      shade(p.x, p.y - 0.15, r * (broad ? 1.3 : 1), r * 0.45, 0.78);
    }
  }
  texture.refresh();
  scene.add.image(left, top, key).setOrigin(0).setDepth(-13);
  scene.events.once("shutdown", () => scene.textures.remove(key));
  return true;
}
