import type Phaser from "phaser";

export const marketNpcWalkAtlas = {
  key: "market-attendant-walk-v1",
  url: "/art/chibi/market-attendant-walk-v1.webp",
  width: 768,
  height: 512,
} as const;

const centers = [
  [120, 298, 475, 651],
  [125, 298, 474, 650],
] as const;

export function ensureMarketNpcWalkFrames(scene: Phaser.Scene) {
  const { key, width, height } = marketNpcWalkAtlas;
  if (!scene.textures.exists(key)) return;
  const texture = scene.textures.get(key);
  if (texture.has("0:0")) return;
  const image = texture.getSourceImage();
  if (image.width !== width || image.height !== height) return;
  for (const [row, xs] of centers.entries())
    for (const [step, x] of xs.entries())
      texture.add(`${row}:${step}`, 0, x - 56, row * 256, 112, 256);
}

export const marketGreetingAtlas = {
  key: "market-attendant-greeting-v1",
  url: "/art/chibi/market-attendant-greeting-v1.webp",
  width: 600,
  height: 300,
} as const;

export function ensureMarketGreetingFrames(scene: Phaser.Scene) {
  const { key, width, height } = marketGreetingAtlas;
  if (!scene.textures.exists(key)) return;
  const texture = scene.textures.get(key);
  if (texture.has("0")) return;
  const image = texture.getSourceImage();
  if (image.width !== width || image.height !== height) return;
  for (const [index, center] of [108, 297, 488].entries())
    texture.add(String(index), 0, center - 68, 0, 136, height);
}

export function marketGreetingFrame(elapsedMs: number) {
  if (elapsedMs < 180) return 0;
  if (elapsedMs < 520) return 1;
  if (elapsedMs < 700) return 2;
  return undefined;
}

export const marketPackingAtlas = {
  key: "market-attendant-packing-v1",
  url: "/art/chibi/market-attendant-packing-v1.webp",
  width: 448,
  height: 240,
} as const;

export function ensureMarketPackingFrames(scene: Phaser.Scene) {
  const { key, width, height } = marketPackingAtlas;
  if (!scene.textures.exists(key)) return false;
  const texture = scene.textures.get(key);
  if (texture.has("0")) return true;
  const image = texture.getSourceImage();
  if (image.width !== width || image.height !== height) return false;
  for (let frame = 0; frame < 4; frame++)
    texture.add(String(frame), 0, frame * 112, 0, 112, height);
  return true;
}

export function marketPackingFrame(elapsedMs?: number) {
  if (elapsedMs === undefined || !Number.isFinite(elapsedMs) || elapsedMs < 0)
    return;
  if (elapsedMs < 450) return 0;
  if (elapsedMs < 1050) return 1;
  if (elapsedMs < 1650) return 2;
  return 3;
}
