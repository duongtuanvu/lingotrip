import type { LifeCharacter } from "../../../../packages/core/life-character.ts";
export type ActorStyle = Pick<LifeCharacter, "role" | "hair" | "outfit">;
export type DrawActor = (
  ctx: CanvasRenderingContext2D,
  look: LifeCharacter["look"],
  role: LifeCharacter["role"],
  hair: LifeCharacter["hair"],
  outfit: LifeCharacter["outfit"],
  angle: number,
  step?: number,
  action?: "idle" | "sit" | "eat" | "jump" | "studio" | "hello" | "portrait",
) => void;
export function loadActor(): Promise<DrawActor>;
