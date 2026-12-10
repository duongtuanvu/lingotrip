import {
  lifeWardrobeChoices,
  type LifeHair,
  type LifeOutfit,
  type LifeWardrobeLook,
} from "../../../packages/core/life-wardrobe.ts";

export const lifeWardrobeDirections = [
  "front",
  "front-diagonal",
  "side",
  "rear-diagonal",
  "rear",
] as const;

export function lifeWardrobeArt(
  look: LifeWardrobeLook,
  hair?: LifeHair,
  outfit?: LifeOutfit,
) {
  const { hair: selectedHair, outfit: selectedOutfit } = lifeWardrobeChoices(
    look,
    hair,
    outfit,
  );
  const name = `${look.replace("traveler-", "")}-${selectedHair}-${selectedOutfit}`;
  return {
    key: `life-wardrobe-walk-v1-${name}`,
    url: `/art/life-wardrobe-walk/${name}.webp`,
    frameWidth: 96,
    frameHeight: 128,
    originX: 0.5,
    originY: 0.90625,
    framesPerRow: 7,
    rows: 5,
    displayHeight: 119,
    strideMetres: 0.8,
  } as const;
}
