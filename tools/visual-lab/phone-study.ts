import source from "./authoring/phone/phone-action-metadata.json" with { type: "json" };

export const phoneArtHeight = 2.71 * 32 * Math.SQRT2;
export const phoneLayers = [
  "study-phone-actor",
  "study-phone-prop",
  "study-phone-grip",
] as const;
export const phoneReadFrame = 2;
export const phoneTuckFrame = 5;
const opening = [0, 1, 2, 3, 2] as const;
const closing = [4, 5] as const;

export function phonePose(phase: "opening" | "closing", elapsed: number) {
  let remaining = Math.max(0, elapsed);
  for (const frame of phase === "opening" ? opening : closing) {
    const duration = source.frames[frame].durationMs;
    if (remaining < duration) return frame;
    remaining -= duration;
  }
}
