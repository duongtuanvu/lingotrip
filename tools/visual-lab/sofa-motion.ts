import dockArt from "./authoring/sofa/sofa-dock-metadata.json";
const frameHeight = 2.71 * 32 * Math.SQRT2;
export const sofaFrameHeight = frameHeight;
export const sofaDock = { x: 2.725, y: 1.3 } as const;
export const sofaPosePivot = { x: 2.725, y: 0.96 } as const;
export const sofaFootprint = {
  left: 1.7545,
  top: 0.244,
  right: 3.6955,
  bottom: 0.996,
};
const dockDurations = [
  100, 105, 100, 105, 100, 95, 90, 90, 90, 105, 85, 85, 95,
] as const;
const sitDurations = [110, 135, 140, 115, 100] as const;
type Frame = { asset: "dock" | "sit"; frame: number; duration: number };
const docking: Frame[] = dockDurations.map((duration, frame) => ({
  asset: "dock",
  frame,
  duration,
}));
const settling: Frame[] = sitDurations.map((duration, frame) => ({
  asset: "sit",
  frame,
  duration,
}));
export const sitMotion = [...docking, ...settling];
export const standMotion = [...settling]
  .reverse()
  .concat([...docking].reverse());
export function sofaPose(sequence: readonly Frame[], elapsed: number) {
  let t = Math.max(0, elapsed);
  for (const p of sequence) {
    if (t < p.duration) return p;
    t -= p.duration;
  }
}
export const seatedPose = settling[4];

/** Sampled shoe coordinates in the independent original actor raster. */
export function sofaShadow(pose: Frame) {
  if (pose.asset === "sit") return { x: sofaPosePivot.x, y: 1.114 };
  const { soleR, soleL } = dockArt.frames[pose.frame];
  const support = [soleR, soleL].filter((sole) => sole[2] === 0);
  return {
    x:
      sofaPosePivot.x +
      support.reduce((sum, sole) => sum + sole[0], 0) / support.length,
    y:
      sofaPosePivot.y -
      support.reduce((sum, sole) => sum + sole[1], 0) / support.length,
  };
}
export const dockFacingSofa = docking[0];
