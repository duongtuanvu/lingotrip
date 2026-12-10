import type Phaser from "phaser";

type LoadDescriptor = {
  id: string;
  type: "image" | "spritesheet";
  key: string;
  path: string;
  origin: { x: number; y: number };
  frameConfig?: { frameWidth: number; frameHeight: number };
  animations: (Phaser.Types.Animations.Animation & { key: string })[];
};

type ValidatedPack = {
  schemaVersion: 1;
  packId: string;
  assets: LoadDescriptor[];
};
export const packs = import.meta.glob<ValidatedPack>(
  "./packs/*/validated.json",
  {
    eager: true,
    import: "default",
  },
);
const urls = import.meta.glob<string>("./packs/*/textures/**/*.{png,webp}", {
  query: "?url&no-inline",
  eager: true,
  import: "default",
});

// Only authored, validated build inputs enter this table. No dynamic URL or
// path from a location parameter, user input, or generation service is loaded.
function localTexturePath(path: string) {
  return /^textures\/(?:[a-z0-9][a-z0-9_-]*\/)*[a-z0-9][a-z0-9_.-]*\.(?:png|webp)$/u.test(
    path,
  );
}

export function queuePreviewPack(
  scene: Phaser.Scene,
  style: string,
  required?: ReadonlySet<string>,
) {
  const directory = `./packs/${style}/`;
  const pack = packs[`${directory}validated.json`];
  const queued = new Map<string, LoadDescriptor>();
  if (pack?.schemaVersion !== 1) return queued;

  for (const asset of pack.assets) {
    if (required && !required.has(asset.id)) continue;
    if (!localTexturePath(asset.path)) continue;
    const url = urls[`${directory}${asset.path}`];
    if (!url || queued.has(asset.id)) continue;
    // Namespaced keys are stable; Phaser shares caches with scene restarts.
    if (!scene.textures.exists(asset.key)) {
      if (asset.type === "spritesheet" && asset.frameConfig) {
        scene.load.spritesheet(asset.key, url, asset.frameConfig);
      } else if (asset.type === "image") {
        scene.load.image(asset.key, url);
      } else continue;
    }
    queued.set(asset.id, asset);
  }
  return queued;
}

export function createPreviewSprite(
  scene: Phaser.Scene,
  assets: Map<string, LoadDescriptor>,
  id: string,
  x: number,
  y: number,
  height?: number,
) {
  const asset = assets.get(id);
  if (!asset || !scene.textures.exists(asset.key)) return;
  const sprite = scene.add
    .sprite(x, y, asset.key)
    .setOrigin(asset.origin.x, asset.origin.y);
  if (height && sprite.height > 0) sprite.setScale(height / sprite.height);
  for (const animation of asset.animations) {
    if (!scene.anims.exists(animation.key)) scene.anims.create(animation);
  }
  return { sprite, asset };
}
