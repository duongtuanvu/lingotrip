import type Phaser from "phaser";
import type { Point } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";

export type Slab = {
  x: number;
  y: number;
  w: number;
  d: number;
  z: number;
  h: number;
  paint: readonly [string, string, string];
};
export type FurnitureAsset = { w: number; d: number; parts: Slab[] };
export const slab = (
  x: number,
  y: number,
  w: number,
  d: number,
  z: number,
  h: number,
  paint: Slab["paint"],
): Slab => ({ x, y, w, d, z, h, paint });

function slabPoints(s: Slab, center: Point, lift: number) {
  const { x, y, w, d } = s;
  return [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + d },
    { x, y: y + d },
  ].map((p) => {
    const ground = layerProject({ x: p.x - center.x, y: p.y - center.y });
    return { x: ground.x, y: ground.y - lift };
  });
}
export function createFurnitureRenderer(
  keyPrefix: string,
  assets: Readonly<Record<string, FurnitureAsset>>,
  shadowColor: number,
) {
  const size = (id: string) => {
    const asset = assets[id];
    return asset ? { halfX: asset.w / 2, halfY: asset.d / 2 } : undefined;
  };
  function image(scene: Phaser.Scene, id: string, at: Point, lift: number) {
    const a = assets[id];
    if (!a) return;
    const key = keyPrefix + id;
    const origin = { x: 128, y: 116 };
    if (!scene.textures.exists(key)) {
      const texture = scene.textures.createCanvas(key, 256, 192);
      if (!texture) return;
      const ctx = texture.getContext();
      const center = { x: a.w / 2, y: a.d / 2 };
      const poly = (points: Point[], color: string) => {
        ctx.beginPath();
        points.forEach((p, i) =>
          i
            ? ctx.lineTo(p.x + origin.x, p.y + origin.y)
            : ctx.moveTo(p.x + origin.x, p.y + origin.y),
        );
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      };
      for (const s of a.parts) {
        const low = slabPoints(s, center, s.z);
        const high = slabPoints(s, center, s.z + s.h);
        poly([high[1], high[2], low[2], low[1]], s.paint[2]);
        poly([high[2], high[3], low[3], low[2]], s.paint[1]);
        poly(high, s.paint[0]);
      }
      texture.refresh();
    }
    return scene.add
      .image(at.x, at.y - lift, key)
      .setOrigin(origin.x / 256, origin.y / 192)
      .setDepth(at.y);
  }
  function contact(scene: Phaser.Scene, id: string, p: Point) {
    const a = assets[id];
    if (!a) return;
    const x = a.w / 2;
    const y = a.d / 2;
    scene.add
      .graphics()
      .setDepth(-10)
      .fillStyle(shadowColor, 0.21)
      .fillPoints(
        [
          { x: -x - 0.03, y: -y },
          { x: x + 0.07, y: -y },
          { x: x + 0.07, y: y + 0.07 },
          { x: -x - 0.03, y: y + 0.07 },
        ].map((q) => {
          const c = layerProject(q);
          return { x: p.x + c.x, y: p.y + c.y };
        }),
        true,
      );
  }
  return { size, image, contact };
}
