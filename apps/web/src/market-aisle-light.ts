import type Phaser from "phaser";
import type { Point } from "../../../packages/core/world.ts";

export const marketAisleLightKey = "market-aisle-canvas-light-v1";

/** Preview only. The renderer does not use WebGL shaders. */
export function usesMarketAisleLight(polish: boolean, search: string) {
  return polish && new URLSearchParams(search).get("marketLight") === "aisle";
}

/** Low, soft contact and warm reflected light around the front fruit stands.
 * Anchors are map coordinates; this layer owns no interaction or collision. */
export function paintMarketAisleLight(
  scene: Phaser.Scene,
  project: (point: Point) => Point,
) {
  const center = project({ x: 8.2, y: 9.25 });
  const left = Math.floor(center.x - 226);
  const top = Math.floor(center.y - 144);
  const width = 452;
  const height = 288;
  const texture = scene.textures.exists(marketAisleLightKey)
    ? undefined
    : scene.textures.createCanvas(marketAisleLightKey, width, height);
  if (texture) {
    const context = texture.getContext();
    const glow = (
      target: Point,
      rx: number,
      ry: number,
      angle: number,
      inner: string,
      middle: string,
      edge: string,
    ) => {
      const point = project(target);
      context.save();
      context.translate(point.x - left, point.y - top);
      context.rotate(angle);
      context.scale(rx, ry);
      const paint = context.createRadialGradient(0, 0, 0, 0, 0, 1);
      paint.addColorStop(0, inner);
      paint.addColorStop(0.5, middle);
      paint.addColorStop(1, edge);
      context.fillStyle = paint;
      context.fillRect(-1, -1, 2, 2);
      context.restore();
    };
    glow(
      { x: 7.35, y: 8.0 },
      104,
      37,
      0.45,
      "#705b654d",
      "#705b652d",
      "#705b6500",
    );
    glow(
      { x: 8.1, y: 9.7 },
      164,
      46,
      0.53,
      "#ffe7a077",
      "#ffdf9254",
      "#ffdf9200",
    );
    glow(
      { x: 7.3, y: 8.5 },
      45,
      16,
      0.54,
      "#62463859",
      "#62463836",
      "#62463800",
    );
    glow(
      { x: 5.2, y: 8.8 },
      29,
      11,
      0.52,
      "#5a453442",
      "#5a453424",
      "#5a453400",
    );
    texture.refresh();
  }
  if (!scene.textures.exists(marketAisleLightKey)) return false;
  scene.add.image(left, top, marketAisleLightKey).setOrigin(0).setDepth(-18);
  scene.events.once("shutdown", () =>
    scene.textures.remove(marketAisleLightKey),
  );
  return true;
}
