export const marketContactLight = {
  texture: "market-warm-contact-shadow",
  player: { dx: 1, dy: 2, width: 39, height: 13 },
  npc: { dx: 1, dy: 2, width: 35, height: 12 },
} as const;

/** The prop's painted width is only a cap: its grounded footprint sets the spread. */
export function marketPropContact(
  displayWidth: number,
  footprintWidth?: number,
) {
  const width = Math.max(
    20,
    Math.min(displayWidth * 0.92, footprintWidth ?? displayWidth * 0.9),
  );
  return {
    dx: 4,
    dy: 3,
    width,
    height: Math.min(27, Math.max(10, width * 0.28)),
  };
}
