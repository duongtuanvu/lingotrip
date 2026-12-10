import type Phaser from "phaser";

/** A small kraft parcel with a blue sealing band and the actual salt label. */
export function createLogisticsParcel(scene: Phaser.Scene) {
  const art = scene.add.graphics();
  art.fillStyle(0x243139, 0.21).fillEllipse(0, 4, 22, 10);
  art.fillStyle(0xc79762).fillPoints(
    [
      { x: -13, y: -11 },
      { x: 2, y: -6 },
      { x: 2, y: 3 },
      { x: -13, y: -2 },
    ],
    true,
  );
  art.fillStyle(0x986941).fillPoints(
    [
      { x: 2, y: -6 },
      { x: 14, y: -13 },
      { x: 14, y: -4 },
      { x: 2, y: 3 },
    ],
    true,
  );
  art.fillStyle(0xe9c697).fillPoints(
    [
      { x: -13, y: -11 },
      { x: -1, y: -18 },
      { x: 14, y: -13 },
      { x: 2, y: -6 },
    ],
    true,
  );
  art.fillStyle(0x507575).fillPoints(
    [
      { x: -8, y: -9.4 },
      { x: -3, y: -7.7 },
      { x: 9, y: -14.7 },
      { x: 4, y: -16.4 },
    ],
    true,
  );
  art.fillStyle(0x547071).fillPoints(
    [
      { x: -8, y: -9.4 },
      { x: -3, y: -7.7 },
      { x: -3, y: 0.6 },
      { x: -8, y: -1.1 },
    ],
    true,
  );
  art.lineStyle(0.7, 0x684a32, 0.85).strokePoints(
    [
      { x: -13, y: -11 },
      { x: -1, y: -18 },
      { x: 14, y: -13 },
      { x: 14, y: -4 },
      { x: 2, y: 3 },
      { x: -13, y: -2 },
      { x: -13, y: -11 },
      { x: 2, y: -6 },
      { x: 14, y: -13 },
    ],
    false,
  );
  const label = scene.add
    .text(7, -9, "盐", {
      fontFamily: "system-ui, sans-serif",
      fontSize: "8px",
      fontStyle: "bold",
      color: "#2b302b",
      backgroundColor: "#f8eccf",
      padding: { x: 1, y: 0 },
    })
    .setOrigin(0.5)
    .setRotation(-0.44);
  return {
    container: scene.add.container(0, 0, [art, label]).setVisible(false),
    label,
  };
}
