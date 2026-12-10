import type { marketFloorSurface } from "./market-floor-plan.ts";

type Surface = ReturnType<typeof marketFloorSurface>;
const stone = {
  aisle: [0xd6ceba, 0xd9d2be, 0xdcd5c1, 0xd8d0bd],
  stall: [0xd5c4a7, 0xd8c7ab, 0xd3c1a5, 0xd6c6aa],
  service: [0xcdbca3, 0xd1bea5, 0xcbbba4, 0xcebfa8],
  neighborhood: [0xc6bba6, 0xc9bfae, 0xc2b59f, 0xcabda5],
} as const satisfies Record<Surface, readonly number[]>;

export function marketStone(x: number, y: number, surface: Surface) {
  // Hash the two grid axes separately so tones do not form repeated diagonal stripes.
  let hash = Math.imul(x + 103, 0x9e3779b1) ^ Math.imul(y + 177, 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return stone[surface][(hash >>> 20) & 3];
}

export function marketPavingSeam(surface: Surface, detailed = false) {
  const opacity =
    surface === "aisle" ? 0.25 : surface === "service" ? 0.22 : 0.19;
  // Avoid adding a texture or more draw calls. Paint the same projected grout
  // with a wider stroke so it holds up at the market's minimum camera zoom.
  return detailed
    ? { width: 0.92, color: 0x66584b, opacity: opacity + 0.07 }
    : { width: 0.55, color: 0x66584b, opacity };
}

/** Vertex indices in the projected NW, NE, SE, SW tile quad. Draw each seam once. */
export function marketSeamRuns(
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const runs = [[3, 0, 1]];
  if (x === width - 1) runs.push([1, 2]);
  if (y === height - 1) runs.push([2, 3]);
  return runs;
}
