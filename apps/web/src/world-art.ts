import type Phaser from "phaser";
import type { World } from "../../../packages/core/world.ts";
import { palaceArt } from "./chibi-art.ts";

/** Maps scene IDs to art without touching Tiled data or learning identifiers. */
export const worldLooks = {
  courtyard: { base: "#f2dbc6", green: "#a5c5a3", edge: "#7ca297" },
  station: { base: "#f0dbc2", green: "#b6cbd1", edge: "#82a2ad" },
  "pek-arrivals": { base: "#e8eff2", green: "#bed9e3", edge: "#87aebb" },
  dongzhimen: { base: "#e3eeeb", green: "#b0d5cf", edge: "#71a8a4" },
  dongcheng: { base: "#e9e2d7", green: "#b8d6bb", edge: "#86aca2" },
  hutong: { base: "#f1d7b7", green: "#b0cc9f", edge: "#83a68b" },
  hotel: { base: "#f4e0c6", green: "#c5d4d5", edge: "#91a9b3" },
  restaurant: { base: "#ecd3bc", green: "#c6c9a1", edge: "#9d9a78" },
  market: { base: "#eed7b9", green: "#bbd1a5", edge: "#87a684" },
  convenience: { base: "#e1edee", green: "#afd5cd", edge: "#78a8ab" },
  beihai: { base: "#eedcc4", green: "#b1d4ae", edge: "#7bac97" },
  palace: { base: "#f5d8b9", green: "#b8d6a2", edge: "#8cb38b" },
} as const;
type Look = (typeof worldLooks)[keyof typeof worldLooks];

export function worldLook(id: string): Look | undefined {
  return Object.hasOwn(worldLooks, id)
    ? worldLooks[id as keyof typeof worldLooks]
    : undefined;
}
export function worldArtUrl(id: string) {
  return worldLook(id)
    ? id === "palace"
      ? palaceArt
      : "/art/chibi/world/" + id + ".webp"
    : undefined;
}
function artKey(id: string) {
  return "story-vista:" + id;
}

export function loadWorldArt(scene: Phaser.Scene, id: string) {
  const url = worldArtUrl(id);
  if (!url) return;
  const key = artKey(id);
  // Do not hold decoded images for the full trip. Offline assets stay cached
  // by the service worker and are re-decoded when the player revisits a scene.
  for (const existing of scene.textures.getTextureKeys()) {
    if (existing !== key && existing.startsWith("story-vista:"))
      scene.textures.remove(existing);
  }
  if (!scene.textures.exists(key)) scene.load.image(key, url);
}

export function paintStoryVista(scene: Phaser.Scene, world: World): boolean {
  const art = worldLook(world.id);
  const key = artKey(world.id);
  if (!art || !scene.textures.exists(key)) return false;
  const source = scene.textures.get(key).getSourceImage();
  if (!(source instanceof HTMLImageElement) || !source.naturalWidth)
    return false;
  const canvasKey = "story-vista-composited";
  if (scene.textures.exists(canvasKey)) scene.textures.remove(canvasKey);
  const tex = scene.textures.createCanvas(canvasKey, 1, 1);
  if (!tex) return false;
  const target = scene.add
    .image(0, 0, tex)
    .setOrigin(0)
    .setDepth(-120)
    .setScrollFactor(0);
  let prevWidth = 0;
  let prevHeight = 0;
  const fit = () => {
    const width = scene.scale.width;
    const height = scene.scale.height;
    if (!width || !height) return;
    if (width !== prevWidth || height !== prevHeight) {
      prevWidth = width;
      prevHeight = height;
      const quality = Math.min(1, 1000 / width, 700 / height);
      const w = Math.max(1, Math.round(width * quality));
      const h = Math.max(1, Math.round(height * quality));
      tex.setSize(w, h);
      const c = tex.getContext();
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = "high";
      c.fillStyle = art.base;
      c.fillRect(0, 0, w, h);
      const artHeight = h * (width < 600 ? 0.76 : 0.72);
      const scale = Math.max(
        w / source.naturalWidth,
        artHeight / source.naturalHeight,
      );
      const imageWidth = source.naturalWidth * scale;
      const imageHeight = source.naturalHeight * scale;
      c.drawImage(
        source,
        (w - imageWidth) / 2,
        Math.min(0, (artHeight - imageHeight) * 0.28),
        imageWidth,
        imageHeight,
      );
      const haze = c.createLinearGradient(0, h * 0.47, 0, h * 0.72);
      haze.addColorStop(0, art.base + "00");
      haze.addColorStop(1, art.base);
      c.fillStyle = haze;
      c.fillRect(0, h * 0.47, w, h * 0.53);
      tex.refresh();
    }
    const zoom = scene.cameras.main.zoom;
    const w = width / zoom,
      h = height / zoom;
    target.setDisplaySize(w, h).setPosition((width - w) / 2, (height - h) / 2);
  };
  scene.events.on("postupdate", fit);
  scene.events.once("shutdown", () => scene.events.off("postupdate", fit));
  fit();
  return true;
}
