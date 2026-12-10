/** Stable IDs for the bounded F02 static wardrobe. No sprite/gameplay semantics. */
export const lifeHairChoices = {
  "traveler-female": [
    { id: "tied", label: "Tóc buộc cao" },
    { id: "loose", label: "Tóc bob thả" },
  ],
  "traveler-male": [
    { id: "swept", label: "Tóc vuốt lệch" },
    { id: "cropped", label: "Tóc cắt gọn" },
  ],
} as const;

export const lifeOutfits = {
  casual: "Trang phục thường ngày",
  office: "Trang phục công sở",
} as const;

export type LifeWardrobeLook = keyof typeof lifeHairChoices;
export type LifeHair = (typeof lifeHairChoices)[LifeWardrobeLook][number]["id"];
export type LifeOutfit = keyof typeof lifeOutfits;

export function defaultLifeHair(look: LifeWardrobeLook): LifeHair {
  return lifeHairChoices[look][0].id;
}

export function isLifeHairForLook(
  look: LifeWardrobeLook,
  value: unknown,
): value is LifeHair {
  return lifeHairChoices[look].some(({ id }) => id === value);
}

export function isLifeOutfit(value: unknown): value is LifeOutfit {
  return typeof value === "string" && Object.hasOwn(lifeOutfits, value);
}

/** Resolve old/missing settings to a compatible portrait without writing a save. */
export function lifeWardrobeChoices(
  look: LifeWardrobeLook,
  hair?: LifeHair,
  outfit?: LifeOutfit,
) {
  return {
    hair: isLifeHairForLook(look, hair) ? hair : defaultLifeHair(look),
    outfit: isLifeOutfit(outfit) ? outfit : "casual",
  } as const;
}
