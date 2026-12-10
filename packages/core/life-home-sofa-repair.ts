import { readInventory, type InventoryState } from "./inventory.ts";
import { readApartmentLease } from "./life-apartment-lease.ts";
import { lifeHomeMealReservedEntries } from "./life-home-meal.ts";
import type { HomeRoutineScope } from "./life-home-routine-clock.ts";
import { lifeHome } from "./life-worlds.ts";

export const homeSofaRepair = Object.freeze({
  target: "life-home-sofa",
  id: "j04-repair-v1-sofa",
});

const home = {
  mode: "life",
  destination: "china",
  world: lifeHome.world,
} as const;
const prefix = "j04-repair-";
const maxRevision = 4096;
export type HomeSofaRepairQuote = Readonly<{
  expectedLeaseId: string;
  expectedRevision: number;
}>;
type Inspection = Readonly<{
  repaired: boolean;
  quote?: HomeSofaRepairQuote;
}>;
type Result =
  | { ok: true; state: InventoryState; applied: boolean }
  | { ok: false; reason: "invalid" | "changed" | "capacity" };

function inspect(scope: HomeRoutineScope, saved: unknown, clock: unknown) {
  if (
    scope.mode !== home.mode ||
    scope.destination !== home.destination ||
    scope.world !== home.world
  )
    return;
  const state = readInventory(saved, "beijing");
  if (
    !state ||
    state.openingFen !== 0 ||
    state.wallet.some(({ id }) => id.startsWith(prefix)) ||
    state.applied.some(
      (id) => id.startsWith(prefix) && id !== homeSofaRepair.id,
    )
  )
    return;
  const reserve = lifeHomeMealReservedEntries(home, state);
  if (reserve === undefined) return;
  return {
    state,
    reserve,
    repaired: state.applied.includes(homeSofaRepair.id),
    lease: readApartmentLease(home, state, clock),
  };
}

/** Repair is persistent even across stays, but a quote is issued only during an active lease. */
export function inspectHomeSofaRepair(
  scope: HomeRoutineScope,
  saved: unknown,
  clock: unknown,
): Inspection | undefined {
  const view = inspect(scope, saved, clock);
  if (!view) return;
  if (
    view.repaired ||
    !view.lease ||
    view.state.applied.length + view.reserve >= maxRevision
  )
    return { repaired: view.repaired };
  return {
    repaired: false,
    quote: {
      expectedLeaseId: view.lease.id,
      expectedRevision: view.state.applied.length,
    },
  };
}

export function planHomeSofaRepair(
  scope: HomeRoutineScope,
  saved: unknown,
  clock: unknown,
) {
  return inspectHomeSofaRepair(scope, saved, clock)?.quote;
}

/** Append the no-cost repair marker. Caller must hold clock → Life wallet locks and verify live reachability. */
export function confirmHomeSofaRepair(
  scope: HomeRoutineScope,
  saved: unknown,
  clock: unknown,
  approved: HomeSofaRepairQuote,
): Result {
  const view = inspect(scope, saved, clock);
  if (
    !view ||
    !approved ||
    !Number.isSafeInteger(approved.expectedRevision) ||
    approved.expectedRevision < 0
  )
    return { ok: false, reason: "invalid" };
  const { state, reserve, repaired, lease } = view;
  if (!lease || lease.id !== approved.expectedLeaseId)
    return { ok: false, reason: "changed" };
  if (repaired && approved.expectedRevision <= state.applied.length)
    return { ok: true, state, applied: false };
  if (approved.expectedRevision !== state.applied.length)
    return { ok: false, reason: "changed" };
  if (state.applied.length + reserve >= maxRevision)
    return { ok: false, reason: "capacity" };
  const next = readInventory(
    { ...state, applied: [...state.applied, homeSofaRepair.id] },
    "beijing",
  );
  return next
    ? { ok: true, state: next, applied: true }
    : { ok: false, reason: "invalid" };
}
