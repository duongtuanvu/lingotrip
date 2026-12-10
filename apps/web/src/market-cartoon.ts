import {
  marketCartoonNorthEdge,
  usesMarketFloor,
} from "./market-floor-plan.ts";

/** Opt-in for this map only. Legacy geometry and the standard look remain available. */
export function usesMarketCartoon(world: string, search: string): boolean {
  return (
    usesMarketFloor(world, search) &&
    new URLSearchParams(search).get("visual-style") === "cartoon"
  );
}

function prop(id: string, height: number, origin: readonly [number, number]) {
  return {
    texture: `market-cartoon:${id}`,
    url: `/art/market-cartoon/${id}.webp`,
    height,
    origin,
    contact: "footprint",
    interaction: "body-and-badge",
  } as const;
}

// Packed from models in tools/visual-lab/authoring/market-cartoon; the
// foot-point is projected from z=0 in the same 31×22 world coordinate basis.
const decoration = (
  id: string,
  height: number,
  origin: readonly [number, number],
) =>
  ({
    ...prop(id, height, origin),
    interaction: "none",
  }) as const;
const northWall = decoration("north-brick-wall", 111, [0.5, 68 / 111]);
const northFront = decoration("north-service-front", 150, [0.5, 107 / 150]);

type MarketCartoonAsset =
  | ReturnType<typeof prop>
  | ReturnType<typeof decoration>;
export const marketCartoonProps: Readonly<Record<string, MarketCartoonAsset>> =
  {
    ...Object.fromEntries(
      marketCartoonNorthEdge.map(
        ({ id, kind }) =>
          [id, kind === "building" ? northFront : northWall] as const,
      ),
    ),
    "market-scale": prop("market-scale", 40.662, [0.5, 0.71502]),
    "packing-station": prop("packing-station", 47.903, [0.5, 0.70137]),
    "fruit-sample": prop("fruit-sample", 37.816, [0.5, 0.70684]),
  } as const;

export function marketCartoonProp(id: string) {
  return Object.hasOwn(marketCartoonProps, id)
    ? marketCartoonProps[id as keyof typeof marketCartoonProps]
    : undefined;
}

/** A light limestone wash; leave all tile classes, seams and boundaries intact. */
export function marketCartoonStone(rgb: number) {
  const mix = (value: number, light: number) =>
    Math.round((3 * value + light) / 4);
  return (
    (mix((rgb >> 16) & 255, 252) << 16) |
    (mix((rgb >> 8) & 255, 240) << 8) |
    mix(rgb & 255, 220)
  );
}
