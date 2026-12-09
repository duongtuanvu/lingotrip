import type Phaser from "phaser";
export const atlasURL = "/art/diorama/";
export const castKeys = [
  "player",
  "player-moss",
  "player-dusk",
  "npc",
] as const;
export const atlasTextures = {
  cast: { key: "clay-cast", file: "city-cast.webp", frames: castKeys },
  city: {
    key: "clay-city",
    file: "beijing-today.webp",
    frames: ["streetfront", "train", "terminal", "shelf"],
  },
  landmarks: {
    key: "clay-landmarks",
    file: "landmarks.webp",
    frames: ["siheyuan", "tree", "lake", "redgate"],
  },
} as const;
type Frame = { texture: string; frame: string; height: number; origin: number };
const sizes: Record<string, number> = {
  player: 79,
  "player-moss": 79,
  "player-dusk": 79,
  npc: 78,
  streetfront: 210,
  train: 152,
  terminal: 196,
  shelf: 162,
  siheyuan: 154,
  tree: 112,
  lake: 83,
  redgate: 163,
};
export function loadDioramaSprites(
  scene: Phaser.Scene,
  names: readonly (keyof typeof atlasTextures)[] = [
    "cast",
    "city",
    "landmarks",
  ],
) {
  for (const name of names) {
    const atlas = atlasTextures[name];
    if (!scene.textures.exists(atlas.key))
      scene.load.image(atlas.key, atlasURL + atlas.file);
  }
}
export function sceneFrames(scene: Phaser.Scene) {
  const art = new Map<string, Frame>();
  for (const entry of Object.values(atlasTextures)) {
    if (!scene.textures.exists(entry.key)) continue;
    const texture = scene.textures.get(entry.key),
      source = texture.getSourceImage();
    if (!(source instanceof HTMLImageElement) || !source.naturalWidth) continue;
    const w = source.naturalWidth >> 1,
      h = source.naturalHeight >> 1;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) continue;
    for (const [index, key] of entry.frames.entries()) {
      if (!texture.has(key)) {
        const x = (index % 2) * w,
          y = Math.floor(index / 2) * h;
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(source, x, y, w, h, 0, 0, w, h);
        const alpha = ctx.getImageData(0, 0, w, h).data;
        let left = w,
          right = -1,
          top = h,
          bottom = -1,
          n = 0;
        for (let yy = 3; yy < h - 3; yy++)
          for (let xx = 3; xx < w - 3; xx++)
            if (alpha[(yy * w + xx) * 4 + 3] > 40) {
              left = Math.min(left, xx);
              right = Math.max(right, xx);
              top = Math.min(top, yy);
              bottom = Math.max(bottom, yy);
              n++;
            }
        if (n > w * h * 0.88 || right - left < 10 || bottom - top < 10)
          continue;
        const pl = Math.max(0, left - 3),
          pt = Math.max(0, top - 3);
        texture.add(
          key,
          0,
          x + pl,
          y + pt,
          Math.min(w - 1, right + 3) - pl + 1,
          Math.min(h - 1, bottom + 3) - pt + 1,
        );
      }
      art.set(key, {
        texture: entry.key,
        frame: key,
        height: sizes[key],
        origin: key === "lake" ? 0.67 : 0.93,
      });
    }
  }
  return art;
}
export function applyClay(
  sprite: Phaser.GameObjects.Image,
  key: string,
  frames: ReadonlyMap<string, Frame>,
  fallbackScale = 1,
) {
  const f = frames.get(key);
  if (!f) {
    sprite.setTexture(key).setOrigin(0.5, 0.91).setScale(fallbackScale);
    return;
  }
  sprite
    .setTexture(f.texture, f.frame)
    .setOrigin(0.5, f.origin)
    .setScale(f.height / sprite.frame.realHeight);
}
