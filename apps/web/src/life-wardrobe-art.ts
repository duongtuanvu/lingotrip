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
  // Only these two outfits have approved HD atlases. Keep the others and
  // all saved selections on their existing assets.
  const hd = name === "female-tied-office" || name === "male-swept-casual";
  return {
    key: `life-wardrobe-walk-v${hd ? 2 : 1}-${name}`,
    url: `/art/life-wardrobe-walk${hd ? "-hd" : ""}/${name}.webp`,
    frameWidth: hd ? 192 : 96,
    frameHeight: hd ? 256 : 128,
    originX: 0.5,
    originY: 0.90625,
    framesPerRow: 7,
    rows: 5,
    // HD frames have less transparent padding. Keep the standard atlas
    // unchanged and align the HD visible silhouette with nearby NPCs.
    displayHeight: hd ? 97 : 119,
    strideMetres: 0.8,
  } as const;
}
