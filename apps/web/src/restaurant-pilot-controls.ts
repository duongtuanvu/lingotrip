/** Local controls for the restaurant review; never part of a saved profile. */
export const restaurantZoomSteps = [0.82, 1, 1.22, 1.46] as const;
export const defaultRestaurantZoom = 1;
export const restaurantTapWindow = 260;

export function stepRestaurantZoom(index: number, direction: number) {
  return Math.max(
    0,
    Math.min(restaurantZoomSteps.length - 1, index + Math.sign(direction)),
  );
}

export function isRestaurantDoubleTap(
  first: { x: number; y: number; time: number },
  second: { x: number; y: number; time: number },
) {
  return (
    second.time >= first.time &&
    second.time - first.time <= restaurantTapWindow &&
    Math.hypot(second.x - first.x, second.y - first.y) <= 27
  );
}

export const restaurantJumpDuration = 520;

export function restaurantJumpHeight(elapsed: number, reduced: boolean) {
  const t = Math.max(0, Math.min(1, elapsed / restaurantJumpDuration));
  return reduced ? 0 : 68 * t * (1 - t);
}
