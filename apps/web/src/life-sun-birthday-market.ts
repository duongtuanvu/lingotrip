import type Phaser from "phaser";
import type { Entity, Point, World } from "../../../packages/core/world.ts";
import { createFurnitureRenderer, slab } from "./projected-furniture.ts";

export const lifeSunBirthdayMarket = {
  world: "market",
  npc: "sun",
  card: "life-sun-birthday-card",
  cardAt: { x: 7.15, y: 5.5 },
  cardApproach: { x: 7.15, y: 6.32 },
  cardHeight: 30,
} as const;

const { card, cardAt, cardApproach } = lifeSunBirthdayMarket;
const dimensions = { w: 0.7, d: 0.48 };
const rendered = new WeakMap<World, World>();
const wood = ["#bf9c79", "#956b56", "#755247"] as const;
const blue = ["#82b6ad", "#5f8d87", "#496f70"] as const;
const paper = ["#fff4de", "#e9c9a4", "#bd9673"] as const;
const ribbon = ["#ce706a", "#b55753", "#8d464a"] as const;
const gold = ["#e9c88b", "#c69e64", "#987444"] as const;

const stand = createFurnitureRenderer(
  "life-sun-birthday-market-",
  {
    [card]: {
      ...dimensions,
      parts: [
        ...[0.06, 0.59].flatMap((x) =>
          [0.05, 0.37].map((y) => slab(x, y, 0.055, 0.065, 0, 23, wood)),
        ),
        slab(0.025, 0.04, 0.65, 0.39, 21, 2, wood),
        slab(0, 0, 0.7, 0.48, 23, 3, wood),
        slab(0.075, 0.07, 0.55, 0.33, 26, 1, blue),
        slab(0.13, 0.17, 0.29, 0.185, 27, 1.5, paper),
        slab(0.26, 0.17, 0.027, 0.185, 28.5, 0.5, ribbon),
        slab(0.13, 0.242, 0.29, 0.027, 28.5, 0.5, ribbon),
        slab(0.238, 0.22, 0.068, 0.067, 29, 1, gold),
        slab(0.48, 0.1, 0.062, 0.227, 27, 1.7, ribbon),
        slab(0.48, 0.31, 0.062, 0.017, 27, 1.7, gold),
      ],
    },
  },
  0x4c4133,
);

/** Apply after selecting the active layered market layout. No base map mutation. */
export function withLifeSunBirthdayMarket(world: World): World {
  if (
    world.id !== lifeSunBirthdayMarket.world ||
    !world.navigation ||
    world.entities.some(({ id }) => id === card)
  )
    return world;
  const previous = rendered.get(world);
  if (previous) return previous;
  const entity: Entity = {
    id: card,
    kind: "object",
    ...cardAt,
    label: "Bàn làm thiệp sinh nhật",
  };
  const result: World = {
    ...world,
    entities: [...world.entities, entity],
    navigation: {
      ...world.navigation,
      footprints: {
        ...world.navigation.footprints,
        [card]: {
          left: cardAt.x - dimensions.w / 2,
          right: cardAt.x + dimensions.w / 2,
          top: cardAt.y - dimensions.d / 2,
          bottom: cardAt.y + dimensions.d / 2,
        },
      },
      approaches: { ...world.navigation.approaches, [card]: cardApproach },
    },
  };
  rendered.set(world, result);
  return result;
}

/** The caller supplies the map's projected foot point, not a screen position. */
export function paintLifeSunBirthdayCard(
  scene: Phaser.Scene,
  projected: Point,
) {
  const image = stand.image(scene, card, projected, 0);
  if (image) stand.contact(scene, card, projected);
  return image;
}
