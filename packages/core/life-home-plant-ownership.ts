import { lifeHomeMealReservedEntries } from "./life-home-meal.ts";
import { readApartmentLease } from "./life-apartment-lease.ts";
import {
  readInventory,
  transactInventory,
  type InventoryState,
} from "./inventory.ts";
import { lifeHome } from "./life-worlds.ts";
import { previewHomePlant, type LifeHomeDecorSlot } from "./life-home-decor.ts";
import type { World } from "./world.ts";

export const homePlantPrice = Object.freeze({
  fen: 800,
  buyId: "j04-plant-v1-buy",
});
const prefix = "j04-plant-";
const movePattern =
  /^j04-plant-v1-r(0|[1-9][0-9]{0,3})-(kitchen-edge|kitchen-wall|remove)$/u;
const home = { destination: "china", world: lifeHome.world } as const;
type Scope = Readonly<{ mode: unknown; destination: unknown; world: unknown }>;
type PlantState = Readonly<{ owned: boolean; slot?: LifeHomeDecorSlot }>;
type Placement =
  | { action: "buy"; priceFen: 800 }
  | { action: "place"; slot: LifeHomeDecorSlot }
  | { action: "remove" };
type Command = Readonly<
  Placement & { expectedRevision: number; expectedLeaseId: string }
>;
type Result =
  | { ok: true; state: InventoryState; applied: boolean }
  | {
      ok: false;
      reason:
        | "invalid"
        | "changed"
        | "not-owned"
        | "out-of-reach"
        | "balance"
        | "capacity";
    };

function legal(scope: Scope) {
  return (
    scope.mode === "life" &&
    scope.destination === home.destination &&
    scope.world === home.world
  );
}
function wallet(value: unknown) {
  const state = readInventory(value, "beijing");
  return state?.openingFen === 0 ? state : undefined;
}

function scan(state: InventoryState): PlantState | undefined {
  const rows = state.wallet.filter((row) => row.id.startsWith(prefix));
  if (
    rows.length > 1 ||
    rows.some(
      (row) =>
        row.id !== homePlantPrice.buyId || row.deltaFen !== -homePlantPrice.fen,
    )
  )
    return;
  let owned = false;
  let slot: LifeHomeDecorSlot | undefined;
  for (const [index, id] of state.applied.entries()) {
    if (!id.startsWith(prefix)) continue;
    if (id === homePlantPrice.buyId) {
      if (owned || !rows.length) return;
      owned = true;
      continue;
    }
    const match = movePattern.exec(id);
    if (!owned || !match || match[0] !== id || Number(match[1]) !== index)
      return;
    const next =
      match[2] === "remove" ? undefined : (match[2] as LifeHomeDecorSlot);
    if (next === slot) return;
    slot = next;
  }
  if (owned !== (rows.length === 1)) return;
  return Object.freeze(slot ? { owned, slot } : { owned });
}

/** Owned furniture remains recorded after expiry; the scene separately gates rendering on active lease. */
export function readHomePlant(
  scope: Scope,
  inventory: unknown,
): PlantState | undefined {
  const state = legal(scope) ? wallet(inventory) : undefined;
  return state && scan(state);
}

/** Pure transaction; storage must verify active location and lock the same Life wallet. */
export function transactHomePlant(
  scope: Scope,
  inventory: unknown,
  clock: unknown,
  world: World,
  command: Command,
): Result {
  if (
    !legal(scope) ||
    world.id !== lifeHome.world ||
    !command ||
    !Number.isSafeInteger(command.expectedRevision) ||
    command.expectedRevision < 0
  )
    return { ok: false, reason: "invalid" };
  const state = wallet(inventory),
    current = state && scan(state);
  if (!state || !current) return { ok: false, reason: "invalid" };
  const lease = readApartmentLease(home, state, clock);
  if (!lease || command.expectedLeaseId !== lease.id)
    return { ok: false, reason: "changed" };
  const reserve = lifeHomeMealReservedEntries(scope, state);
  if (reserve === undefined) return { ok: false, reason: "invalid" };
  if (command.action === "buy") {
    if (command.priceFen !== homePlantPrice.fen)
      return { ok: false, reason: "invalid" };
    if (current.owned) return { ok: true, state, applied: false };
    if (command.expectedRevision !== state.applied.length)
      return { ok: false, reason: "changed" };
    if (state.applied.length + reserve >= 4096)
      return { ok: false, reason: "capacity" };
    const bought = transactInventory(state, {
      type: "debit",
      id: homePlantPrice.buyId,
      fen: homePlantPrice.fen,
    });
    if (!bought.ok) {
      return {
        ok: false,
        reason:
          bought.reason === "balance" || bought.reason === "capacity"
            ? bought.reason
            : "invalid",
      };
    }
    return scan(bought.state)
      ? { ok: true, state: bought.state, applied: true }
      : { ok: false, reason: "invalid" };
  }
  if (command.action !== "place" && command.action !== "remove")
    return { ok: false, reason: "invalid" };
  if (!current.owned) return { ok: false, reason: "not-owned" };
  if (command.expectedRevision !== state.applied.length)
    return { ok: false, reason: "changed" };
  const slot = command.action === "place" ? command.slot : undefined;
  if (command.action === "place" && !previewHomePlant(scope, world, slot))
    return { ok: false, reason: "out-of-reach" };
  if (slot === current.slot) return { ok: true, state, applied: false };
  if (state.applied.length + reserve >= 4096)
    return { ok: false, reason: "capacity" };
  const id = `j04-plant-v1-r${state.applied.length}-${slot ?? "remove"}`;
  const next = wallet({ ...state, applied: [...state.applied, id] });
  return next && scan(next)
    ? { ok: true, state: next, applied: true }
    : { ok: false, reason: "invalid" };
}
