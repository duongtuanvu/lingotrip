const root = "/art/chibi/";
export const chibiArt = {
  "traveler-male": {
    label: "Nam",
    front: root + "male-front.webp",
    back: root + "male-back.webp",
  },
  "traveler-female": {
    label: "Nữ",
    front: root + "female-front.webp",
    back: root + "female-back.webp",
  },
} as const;
export function getChibi(look: string) {
  return Object.hasOwn(chibiArt, look)
    ? chibiArt[look as keyof typeof chibiArt]
    : undefined;
}
export const palaceArt = root + "palace.webp";
