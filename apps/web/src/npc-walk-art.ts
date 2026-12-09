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
