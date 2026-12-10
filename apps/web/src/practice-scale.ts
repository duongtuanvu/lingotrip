import type Phaser from "phaser";
import type { Point } from "../../../packages/core/world.ts";

/** Review-only tray art and a readable sample measurement above the actual scale. */
export function drawPracticeScale(
  scene: Phaser.Scene,
  at: Point,
  grams: number,
  quantity: number,
): Phaser.GameObjects.Container {
  const art = scene.add.graphics();
  if (grams > 0) {
    const tray = [
      [-4, -22],
      [3, -19],
      [3, -25],
      [-4, -16],
      [9, -22],
    ] as const;
    for (const [x, y] of tray.slice(0, quantity)) {
      art.fillStyle(0x502b28, 0.36).fillEllipse(x, y + 2, 7, 3);
      art.fillStyle(0xc54d30, 1).fillEllipse(x, y, 6, 7);
      art.fillStyle(0xe87850, 1).fillEllipse(x - 1, y - 1, 3, 3);
      art.fillStyle(0x56773d, 1).fillEllipse(x + 1, y - 3, 3, 2);
    }
  }
  const metric = scene.add
    .text(16, -26, `${grams} g`, {
      color: "#fff8db",
      backgroundColor: "#23483b",
      fontFamily: "system-ui, sans-serif",
      fontSize: "10px",
      padding: { x: 4, y: 2 },
    })
    .setOrigin(0.5, 1);
  return scene.add.container(at.x, at.y, [art, metric]).setDepth(at.y + 0.6);
}
