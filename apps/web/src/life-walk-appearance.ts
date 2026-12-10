import {
  isLifeHairForLook,
  isLifeOutfit,
  lifeWardrobeChoices,
} from "../../../packages/core/life-wardrobe.ts";
import type { Point } from "../../../packages/core/world.ts";
import { lifeWardrobeArt } from "./life-wardrobe-art.ts";

export type LifeWalkArt = ReturnType<typeof lifeWardrobeArt> & { id: string };
export type LifeWalkFacing =
  | "front"
  | "front-diagonal-left"
  | "front-diagonal-right"
  | "side-left"
  | "side-right"
  | "rear-diagonal-left"
  | "rear-diagonal-right"
  | "back";
export type LifeWalkPose = {
  row: number;
  flip: boolean;
  facing: LifeWalkFacing;
  travel: number;
};

export function resolveLifeWalkArt(
  look: string,
  hair: unknown,
  outfit: unknown,
): LifeWalkArt | undefined {
  if (look !== "traveler-female" && look !== "traveler-male") return;
  if (hair === undefined && outfit === undefined) return;
  if (hair !== undefined && !isLifeHairForLook(look, hair)) return;
  if (outfit !== undefined && !isLifeOutfit(outfit)) return;
  const choice = lifeWardrobeChoices(
    look,
    isLifeHairForLook(look, hair) ? hair : undefined,
    isLifeOutfit(outfit) ? outfit : undefined,
  );
  return {
    ...lifeWardrobeArt(look, choice.hair, choice.outfit),
    id: `${look === "traveler-female" ? "female" : "male"}-${choice.hair}-${choice.outfit}`,
  };
}

export function lifeWalkRest(back: boolean): LifeWalkPose {
  return {
    row: back ? 4 : 0,
    flip: false,
    facing: back ? "back" : "front",
    travel: 0,
  };
}

export function lifeWalkFrame(
  art: { framesPerRow: number; strideMetres: number },
  last: LifeWalkPose,
  screenDelta: Point,
  displacement: number,
  reducedMotion: boolean,
) {
  const moving = displacement > 0.0001;
  let { row, flip, facing } = last;
  if (moving && Math.hypot(screenDelta.x, screenDelta.y) > 0.001) {
    const angle = Math.atan2(Math.abs(screenDelta.y), Math.abs(screenDelta.x));
    const sector = angle / (Math.PI / 8);
    const back = screenDelta.y < 0;
    flip = sector < 3 && screenDelta.x < 0;
    const horizontal = flip ? "left" : "right";
    if (sector < 1) {
      row = 2;
      facing = `side-${horizontal}`;
    } else if (sector < 3) {
      row = back ? 3 : 1;
      facing = `${back ? "rear" : "front"}-diagonal-${horizontal}`;
    } else {
      row = back ? 4 : 0;
      facing = back ? "back" : "front";
    }
  }
  const animate = moving && !reducedMotion;
  const travel = animate ? (last.travel + displacement) % art.strideMetres : 0;
  const step = Math.min(
    art.framesPerRow - 2,
    Math.floor((travel / art.strideMetres) * (art.framesPerRow - 1)),
  );
  return {
    state: { row, flip, facing, travel },
    frame: row * art.framesPerRow + (animate ? step + 1 : 0),
    pose: animate ? `walk:${step}` : "idle",
  };
}
