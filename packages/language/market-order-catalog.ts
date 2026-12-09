import dining from "../../content/learning/dining-phrases.json" with { type: "json" };
import daily from "../../content/learning/daily-phrases.json" with { type: "json" };
import travel from "../../content/learning/final-travel-phrases.json" with { type: "json" };
import type { QuestCandidate } from "../core/procedural-quests.ts";

export const marketOrder = {
  world: "market",
  npc: "sun",
  finish: "packing-station",
  skill: "read-market-labels",
  achievement: "quest-market-order-first-v1",
} as const;

const shelves = [
  ["fruit-crate", ["dining-banana", "dining-grape", "dining-orange"]],
  ["vegetable-crate", ["dining-tomato", "dining-potato", "dining-carrot"]],
  [
    "greens-shelf",
    ["final-travel-eggplant", "final-travel-spinach", "final-travel-napa"],
  ],
  ["dry-goods", ["daily-uncooked-rice", "daily-salt", "daily-sugar"]],
  ["aromatics", ["daily-garlic", "daily-ginger", "daily-scallion"]],
  ["seasonal-fruit", ["daily-pear", "daily-mango", "daily-strawberry"]],
] as const;

const vocabulary = new Map(
  [...dining, ...daily, ...travel].map((row) => [row.id, row]),
);
const groups = shelves.map(([point, ids]) => {
  const labels = ids.map((id) => {
    const row = vocabulary.get(id);
    if (!row || row.point !== marketOrder.world + "/" + point)
      throw new Error("Market order vocabulary does not match shelf: " + id);
    return { id, vi: row.vi, zh: row.zh };
  });
  if (new Set(labels.map((row) => row.zh)).size !== labels.length)
    throw new Error("Market shelf contains ambiguous Chinese labels: " + point);
  return { point, labels };
});

type ProductLabel = Readonly<{ id: string; vi: string; zh: string }>;
export const marketOrderLabels: ReadonlyMap<
  string,
  ProductLabel & {
    point: string;
    choices: readonly ProductLabel[];
  }
> = new Map(
  groups.flatMap(({ point, labels }) =>
    labels.map((row) => [row.id, { ...row, point, choices: labels }] as const),
  ),
);

export const marketOrderPuzzles = Object.fromEntries(
  groups.map(({ point, labels }) => [
    marketOrder.world + "/" + point,
    labels.map(({ id }) => id),
  ]),
);

/** A pair is counted once; swapping shelf order or changing a seed does not add a variant. */
export const marketOrderCandidates = groups.flatMap((left, leftIndex) =>
  groups.slice(leftIndex + 1).flatMap((right, rightOffset) =>
    left.labels.flatMap((first, firstIndex) =>
      right.labels.map(
        (second, secondIndex) =>
          ({
            id: `market-order-${leftIndex + 1}${leftIndex + rightOffset + 2}-${firstIndex + 1}${secondIndex + 1}`,
            version: 1,
            world: marketOrder.world,
            npc: marketOrder.npc,
            skill: marketOrder.skill,
            kind: "pack-order",
            stops: [
              { point: left.point, puzzle: first.id },
              { point: right.point, puzzle: second.id },
            ],
            finish: marketOrder.finish,
          }) as const satisfies QuestCandidate,
      ),
    ),
  ),
);

export function checkMarketOrderLabel(expectedId: string, chosenId: string) {
  const expected = marketOrderLabels.get(expectedId);
  if (!expected || !expected.choices.some((row) => row.id === chosenId)) return;
  return expectedId === chosenId;
}
