import type Phaser from "phaser";

type Sole = { x: number; y: number };
type Supports = { floor: number; soles: Sole[] };

/** Recover the planted shoe silhouettes from the bottom of an untrimmed frame. */
export function findActorSupports(
  width: number,
  height: number,
  alpha: (x: number, y: number) => number,
): Supports | undefined {
  if (width < 8 || height < 16) return;
  const columns = Array.from({ length: width }, () => -1);
  let floor = -1;
  for (let x = 0; x < width; x++)
    for (let y = height - 1; y >= Math.floor(height * 0.82); y--) {
      if (alpha(x, y) < 200) continue;
      columns[x] = y;
      floor = Math.max(floor, y);
      break;
    }
  if (floor < Math.floor(height * 0.87)) return;
  const limit = floor - Math.max(2, Math.floor(height * 0.038));
  const bands: { from: number; to: number; y: number }[] = [];
  for (let x = 0; x < width; x++) {
    if (columns[x] < limit) continue;
    const from = x;
    let y = columns[x];
    while (columns[x + 1] >= limit) y = Math.max(y, columns[++x]);
    if (x - from + 1 >= Math.max(2, Math.round(width * 0.035)))
      bands.push({ from, to: x, y });
  }
  const soles = bands
    .sort((a, b) => b.y - a.y || b.to - b.from - (a.to - a.from))
    .slice(0, 2);
  if (!soles.length) return;
  return {
    floor: Math.min(0.998, (Math.max(...soles.map((p) => p.y)) + 1) / height),
    soles: soles.map((p) => ({
      x: (p.from + p.to + 1) / (2 * width),
      y: (p.y + 1) / height,
    })),
  };
}

const supports = new WeakMap<Phaser.Textures.Frame, Supports | undefined>();
let reader: CanvasRenderingContext2D | undefined;

function actorSupports(frame: Phaser.Textures.Frame) {
  if (supports.has(frame)) return supports.get(frame);
  let result: Supports | undefined;
  try {
    const source = frame.source.image;
    if (
      !frame.trimmed &&
      (source instanceof HTMLImageElement ||
        source instanceof HTMLCanvasElement)
    ) {
      reader ??=
        document
          .createElement("canvas")
          .getContext("2d", { willReadFrequently: true }) ?? undefined;
      if (reader) {
        const w = Math.min(100, frame.cutWidth),
          h = Math.min(150, frame.cutHeight);
        reader.canvas.width = w;
        reader.canvas.height = h;
        reader.drawImage(
          source,
          frame.cutX,
          frame.cutY,
          frame.cutWidth,
          frame.cutHeight,
          0,
          0,
          w,
          h,
        );
        const rgba = reader.getImageData(0, 0, w, h).data;
        result = findActorSupports(w, h, (x, y) => rgba[(y * w + x) * 4 + 3]);
      }
    }
  } catch {
    // Retain the original contact shadow for unreadable sprite sources.
  }
  supports.set(frame, result);
  return result;
}

/** Reuse the same two shadow sprites. Sample each atlas frame at most once. */
export function attachMarketActorContact(
  scene: Phaser.Scene,
  sprite: Phaser.GameObjects.Image,
) {
  const key = "market-sole-contact-v1";
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, 48, 24);
    if (texture) {
      const c = texture.getContext();
      const ink = c.createRadialGradient(24, 12, 2, 24, 12, 12);
      ink.addColorStop(0, "#3f2d22da");
      ink.addColorStop(0.5, "#483429a0");
      ink.addColorStop(1, "#48342900");
      c.save();
      c.translate(24, 0);
      c.scale(2, 1);
      c.translate(-24, 0);
      c.fillStyle = ink;
      c.fillRect(12, 0, 24, 24);
      c.restore();
      texture.refresh();
    }
  }
  const feet = scene.textures.exists(key)
    ? [0, 1].map(() =>
        scene.add
          .image(sprite.x, sprite.y, key)
          .setDisplaySize(15, 5)
          .setDepth(-8),
      )
    : [];
  return {
    update() {
      const contact = actorSupports(sprite.frame);
      if (contact && sprite.originY !== contact.floor)
        sprite.setOrigin(sprite.originX, contact.floor);
      feet.forEach((shadow, i) => {
        const shoe = contact?.soles[i];
        if (!sprite.visible || !shoe || !contact) {
          shadow?.setVisible(false);
          return;
        }
        const u = sprite.flipX ? 1 - shoe.x : shoe.x;
        shadow
          ?.setVisible(true)
          .setPosition(
            sprite.x + (u - sprite.originX) * sprite.displayWidth,
            sprite.y + (shoe.y - contact.floor) * sprite.displayHeight + 1.05,
          );
      });
      return contact?.soles.length ?? 0;
    },
    destroy() {
      for (const shadow of feet) shadow?.destroy();
    },
  };
}
