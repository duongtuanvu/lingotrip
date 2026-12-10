/** Position the meal card inside the game stage, away from the chair and HUD. */
export function restaurantMealOverlay(
  width: number,
  height: number,
  actorX: number,
  actorY: number,
  zoom: number,
) {
  const inset = 10;
  const top = 64;
  const bottom = height - 64;
  const cardWidth = Math.min(272, width - inset * 2);
  const clamp = (n: number, min: number, max: number) =>
    Math.max(min, Math.min(max, n));
  const sideGap = Math.max(34, zoom * 34);
  const right = width - actorX >= cardWidth + sideGap + inset;
  const left = actorX >= cardWidth + sideGap + inset;
  if (right || left) {
    const y = clamp(actorY - 86 * zoom, top, Math.max(top, bottom - 220));
    return {
      x: clamp(
        right ? actorX + sideGap : actorX - sideGap - cardWidth,
        inset,
        width - cardWidth - inset,
      ),
      y,
      width: cardWidth,
      height: bottom - y,
      above: false,
    };
  }
  const aboveY = clamp(actorY - 90 * zoom, top, bottom);
  const belowY = clamp(actorY + 20 * zoom, top, bottom);
  const above = aboveY - top >= bottom - belowY;
  // Keep two menu choices visible on portrait phones. Prefer clearing the
  // actor, but nudge inward on tight frames rather than clipping an action.
  const menuRoom = Math.min(bottom - top, 173);
  const y = above
    ? Math.max(aboveY, top + menuRoom)
    : Math.min(belowY, bottom - menuRoom);
  return {
    x: clamp(actorX - cardWidth / 2, inset, width - cardWidth - inset),
    y,
    width: cardWidth,
    height: above ? y - top : bottom - y,
    above,
  };
}
