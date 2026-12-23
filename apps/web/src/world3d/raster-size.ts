// Logical viewport and hit-test coordinates never change with sample density.
const rasterBudget = 2_100_000;
function bounded(width: number, height: number, density: number) {
  const scale = Math.min(density, Math.sqrt(rasterBudget / width / height));
  return [
    Math.max(1, Math.floor(width * scale)),
    Math.max(1, Math.floor(height * scale)),
  ] as const;
}
export function worldRasterSize(
  width: number,
  height: number,
  backingWidth: number,
  backingHeight: number,
  resting: boolean,
) {
  // Match the final visible canvas, rather than sampling at DPR, then upscaling
  // the intermediate snapshot again to Phaser's independently capped canvas.
  const density = Math.min(2, backingWidth / width, backingHeight / height);
  const frame = bounded(width, height, density);
  // At rest resolve a single supersampled frame to soften thin diagonal
  // geometry on 1x screens. Motion keeps the previous 1.8x / 2.1MP ceiling.
  const scene = bounded(
    width,
    height,
    resting ? Math.max(density, 1.5) : Math.min(density, 1.8),
  );
  return { frame, scene };
}
