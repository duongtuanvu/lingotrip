import { readInventory, type InventoryState } from "./inventory.ts";
import { lifeHomeRecipeStep, tomatoEggSupper } from "./life-home-recipe.ts";
import { lifeHome } from "./life-worlds.ts";

type MealContext = Parameters<typeof lifeHomeRecipeStep>[0];
type Step = (typeof tomatoEggSupper.steps)[number];
type Action = Step["action"];
type Stage = Step["to"];
type State = Readonly<{ base: number; stage: Stage }>;
type Journal = Readonly<{ current?: State; everServed: boolean }>;
const maxRevision = 4096;
const scope = {
  mode: "life",
  destination: "china",
  world: lifeHome.world,
} as const;
const prefix = "j02-meal-";
const idGrammar =
  /^j02-meal-v1-te-r(0|[1-9][0-9]{0,3})-(prep|cook|serve|eat|clean)$/u;
const actionId = (base: number, action: Action) =>
  `${prefix}v1-te-r${base}-${action}`;
const ownsScope = (context: MealContext) =>
  context.mode === scope.mode &&
  context.destination === scope.destination &&
  context.world === scope.world;
const apartmentWallet = (inventory: unknown) => {
  const saved = readInventory(inventory, "beijing");
  return saved?.openingFen === 0 ? saved : undefined;
};

function journal(state: InventoryState): Journal | undefined {
  if (state.wallet.some(({ id }) => id.startsWith(prefix))) return;
  let current: State | undefined;
  let everServed = false;
  for (const [index, id] of state.applied.entries()) {
    if (!id.startsWith(prefix)) continue;
    const match = idGrammar.exec(id);
    if (!match || match[0] !== id) return;
    const base = Number(match[1]);
    const action = match[2];
    if (action === "prep") {
      if (index !== base || (current && current.stage !== "cleaned")) return;
      current = Object.freeze({ base, stage: "prepped" });
    } else {
      if (!current || current.base !== base) return;
      const step = tomatoEggSupper.steps.find(
        (step) => step.action === action && step.from === current!.stage,
      );
      if (!step) return;
      current = Object.freeze({ base, stage: step.to });
      if (step.to === "served") everServed = true;
    }
  }
  return Object.freeze(current ? { current, everServed } : { everServed });
}

/** Returns undefined on an invalid journal, not an empty meal. */
export function readLifeHomeMeal(context: MealContext, inventory: unknown) {
  if (!ownsScope(context)) return;
  const state = apartmentWallet(inventory);
  const scanned = state && journal(state);
  if (!scanned) return;
  return Object.freeze(scanned.current ? { current: scanned.current } : {});
}

/** Historic story evidence; only a complete valid journal can prove a meal reached the table. */
export function hasLifeHomeMealBeenServed(
  context: MealContext,
  inventory: unknown,
) {
  if (!ownsScope(context)) return false;
  const state = apartmentWallet(inventory);
  return !!state && journal(state)?.everServed === true;
}

type Result =
  | { ok: true; state: InventoryState; replay: boolean }
  | { ok: false; reason: "invalid" | "changed" | "capacity" | "ingredients" };
type Request = Readonly<{
  base: number;
  expectedRevision: number;
  action: Action;
  target: Step["station"];
}>;

function boundedInt(value: unknown, max: number): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= max &&
    !Object.is(value, -0)
  );
}

/** The existing wallet writer must reserve these journal slots while a meal is active. */
export function lifeHomeMealReservedEntries(
  context: MealContext,
  inventory: unknown,
) {
  const meal = readLifeHomeMeal(context, inventory);
  if (!meal) return;
  const stage = meal.current?.stage;
  if (!stage) return 0;
  return (
    tomatoEggSupper.steps.length -
    tomatoEggSupper.steps.findIndex((step) => step.to === stage) -
    1
  );
}

/** Pure meal transaction; caller must hold the shared Life lock and verify active lease and live presence. */
export function advanceLifeHomeMeal(
  context: MealContext,
  inventory: unknown,
  request: Request,
): Result {
  const state = ownsScope(context) && apartmentWallet(inventory);
  const scanned = state && journal(state);
  const definition =
    request &&
    tomatoEggSupper.steps.find((step) => step.action === request.action);
  if (
    !state ||
    !scanned ||
    !definition ||
    request.target !== definition.station ||
    !boundedInt(request.base, maxRevision - 1) ||
    !boundedInt(request.expectedRevision, maxRevision) ||
    request.expectedRevision < request.base
  )
    return { ok: false, reason: "invalid" };

  const id = actionId(request.base, definition.action);
  if (state.applied.includes(id)) return { ok: true, state, replay: true };
  if (state.applied.length !== request.expectedRevision)
    return { ok: false, reason: "changed" };
  const current = scanned.current;
  const start = definition.action === "prep";
  const stage =
    start && (!current || current.stage === "cleaned")
      ? "ready"
      : current?.stage;
  if (
    (start
      ? request.base !== request.expectedRevision
      : current?.base !== request.base) ||
    !lifeHomeRecipeStep(context, stage, request.action, request.target)
  )
    return { ok: false, reason: "changed" };
  const stepIndex = tomatoEggSupper.steps.indexOf(definition);
  if (
    state.applied.length + tomatoEggSupper.steps.length - stepIndex >
    maxRevision
  )
    return { ok: false, reason: "capacity" };

  // No generic raw-item use: the cookbook is the only authority for quantities.
  const needsIngredients =
    definition.action === "prep" || definition.action === "cook";
  if (
    needsIngredients &&
    tomatoEggSupper.ingredients.some(
      ({ item, quantity }) =>
        !state.lines.some(
          (line) =>
            line.kind === "stack" &&
            line.owner === "player" &&
            line.item === item &&
            line.count >= quantity,
        ),
    )
  )
    return { ok: false, reason: "ingredients" };

  const lines =
    definition.action === "cook"
      ? state.lines.flatMap((line) => {
          if (line.kind !== "stack" || line.owner !== "player") return [line];
          const requirement = tomatoEggSupper.ingredients.find(
            ({ item }) => item === line.item,
          );
          if (!requirement) return [line];
          const count = line.count - requirement.quantity;
          return count > 0 ? [{ ...line, count }] : [];
        })
      : state.lines;
  const next = apartmentWallet({
    ...state,
    lines,
    applied: [...state.applied, id],
  });
  if (!next || !journal(next)) return { ok: false, reason: "invalid" };
  return { ok: true, state: next, replay: false };
}
