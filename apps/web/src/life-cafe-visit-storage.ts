import {
  lifeCafe,
  lifeCafeWorld,
} from "../../../packages/core/life-cafe-world.ts";
import { lifeClockStorageKey, loadLifeClock } from "./life-clock-storage.ts";
import { distance, type Point } from "../../../packages/core/world.ts";
import { lifeCafeInterior } from "./life-cafe-interior.ts";
import {
  advanceLifeCafeVisit,
  canOrderLifeCafeDrink,
  isLifeCafeEveningDrink,
  createLifeCafeVisit,
  inspectLifeCafeSettlement,
  lifeCafeBill,
  lifeCafeScope,
  lifeCafeVisitStorageKey,
  readLifeCafeVisit,
  type LifeCafeVisit,
  type LifeCafeVisitAction,
} from "./life-cafe-visit.ts";
import { loadLifeWallet, writeLifeCafeDebit } from "./life-wallet-storage.ts";

type Scope = Readonly<{ mode: unknown; destination: unknown; world: unknown }>;
type IO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
export type LifeCafeTarget =
  | typeof lifeCafe.barista
  | typeof lifeCafe.pickup
  | typeof lifeCafe.table;
export type LifeCafePresence = Scope &
  Readonly<{
    active: boolean;
    layered: boolean;
    navigating: boolean;
    sceneEpoch: number;
    target: LifeCafeTarget;
    player: Point;
    object: Point & { id: string; visible: boolean };
  }>;
export type LifeCafeIntent = Readonly<{ sceneEpoch: number }> &
  (
    | { kind: "open"; newId?: string }
    | {
        kind: "act";
        expectedId: string;
        expectedPhase: LifeCafeVisit["phase"];
        action: LifeCafeVisitAction;
        eveningPreview?: boolean;
      }
    | { kind: "pay"; expectedId: string; billId: string; amountFen: number }
    | { kind: "restart"; expectedId: string; newId?: string }
  );
type Result =
  | { state: "saved"; visit: LifeCafeVisit }
  | {
      state:
        | "empty"
        | "changed"
        | "invalid"
        | "unavailable"
        | "insufficient"
        | "closed";
    };

function rightScope(scope: Scope | undefined) {
  return (
    scope?.mode === "life" &&
    scope.destination === "china" &&
    scope.world === lifeCafe.world
  );
}
function finite(p?: Point) {
  return !!p && Number.isFinite(p.x) && Number.isFinite(p.y);
}
const room = lifeCafeInterior(lifeCafeWorld);
function station(intent: LifeCafeIntent): LifeCafeTarget {
  if (intent.kind === "act") {
    if (intent.action?.type === "pickup") return lifeCafe.pickup;
    if (intent.action?.type === "drink") return lifeCafe.table;
  }
  return lifeCafe.barista;
}
function atStation(ticket: LifeCafeIntent, live?: LifeCafePresence) {
  if (
    !live ||
    !rightScope(live) ||
    live.active !== true ||
    live.layered !== true ||
    live.navigating !== false ||
    live.sceneEpoch !== ticket.sceneEpoch ||
    !finite(live.player) ||
    !finite(live.object) ||
    live.object.visible !== true
  )
    return false;
  const id = station(ticket);
  const approach = room.navigation?.approaches[id];
  const intended = room.entities.find((e) => e.id === id);
  return (
    !!approach &&
    !!intended &&
    live.target === id &&
    live.object.id === id &&
    distance(live.player, approach) <= 0.42 &&
    distance(live.object, intended) <= 0.12
  );
}

export function loadLifeCafeVisit(scope: Scope, storage: IO): Result {
  if (!rightScope(scope)) return { state: "invalid" };
  try {
    const raw = storage.getItem(lifeCafeVisitStorageKey);
    if (raw === null) return { state: "empty" };
    const visit = readLifeCafeVisit(scope, JSON.parse(raw));
    return visit ? { state: "saved", visit } : { state: "invalid" };
  } catch {
    return { state: "unavailable" };
  }
}

export async function writeLifeCafeVisit(
  scope: Scope,
  intent: LifeCafeIntent,
  storage: IO,
  locks: Locks | undefined,
  getPresence: () => LifeCafePresence | undefined,
): Promise<Result> {
  if (
    !rightScope(scope) ||
    !intent ||
    !Number.isSafeInteger(intent.sceneEpoch) ||
    intent.sceneEpoch < 0
  )
    return { state: "invalid" };
  if (!locks) return { state: "unavailable" };
  const ticket =
    intent.kind === "act"
      ? { ...intent, action: { ...intent.action } }
      : { ...intent };
  const authorize = () => atStation(ticket, getPresence());
  const save = (visit: LifeCafeVisit): Result => {
    storage.setItem(lifeCafeVisitStorageKey, JSON.stringify(visit));
    return { state: "saved", visit };
  };
  const eveningOrder =
    ticket.kind === "act" &&
    ticket.action.type === "order" &&
    isLifeCafeEveningDrink(ticket.action.drinkId);
  const run = () =>
    locks.request(lifeCafeVisitStorageKey, async (): Promise<Result> => {
      if (!authorize()) return { state: "changed" };
      const loaded = loadLifeCafeVisit(lifeCafeScope, storage);
      const wallet = loadLifeWallet(lifeCafeScope, storage);
      if (wallet.state === "invalid" || wallet.state === "unavailable")
        return { state: wallet.state };
      if (loaded.state === "empty" && ticket.kind === "open") {
        const next = createLifeCafeVisit(
          lifeCafeScope,
          ticket.newId ?? crypto.randomUUID(),
        );
        if (
          !next ||
          (wallet.state === "saved" &&
            inspectLifeCafeSettlement(lifeCafeScope, next, wallet.inventory)
              .state !== "not-billed")
        )
          return { state: "invalid" };
        return save(next);
      }
      if (loaded.state !== "saved") return loaded;
      const visit = loaded.visit;
      if (ticket.kind !== "open" && ticket.expectedId !== visit.id)
        return { state: "changed" };
      const bill = lifeCafeBill(lifeCafeScope, visit);
      if (
        ticket.kind === "pay" &&
        (!bill ||
          bill.billId !== ticket.billId ||
          bill.amountFen !== ticket.amountFen)
      )
        return { state: "changed" };
      const settled =
        wallet.state === "saved"
          ? inspectLifeCafeSettlement(lifeCafeScope, visit, wallet.inventory)
          : undefined;
      if (
        settled?.state === "inconsistent" ||
        (visit.phase === "paid" && !settled)
      )
        return { state: "invalid" };
      if (ticket.kind === "act") {
        if (visit.phase !== ticket.expectedPhase) return { state: "changed" };
        if (eveningOrder && ticket.action.type === "order") {
          const clock = loadLifeClock(lifeCafeScope, storage);
          if (
            !canOrderLifeCafeDrink(
              ticket.action.drinkId,
              ticket.eveningPreview,
              clock.state === "saved" ? clock.clock : undefined,
            )
          )
            return { state: "closed" };
        }
        const next = advanceLifeCafeVisit(lifeCafeScope, visit, ticket.action);
        return next ? save(next) : { state: "changed" };
      }
      if (settled?.state === "recoverable") return save(settled.visit);
      if (ticket.kind === "open") return loaded;
      if (ticket.kind === "restart") {
        if (settled?.state !== "paid" || wallet.state !== "saved")
          return { state: "changed" };
        const next = createLifeCafeVisit(
          lifeCafeScope,
          ticket.newId ?? crypto.randomUUID(),
        );
        if (
          !next ||
          next.id === visit.id ||
          inspectLifeCafeSettlement(lifeCafeScope, next, wallet.inventory)
            .state !== "not-billed"
        )
          return { state: "invalid" };
        return save(next);
      }
      if (ticket.kind !== "pay") return { state: "invalid" };
      if (settled?.state === "paid") return loaded;
      if (wallet.state !== "saved") return { state: "insufficient" };
      if (settled?.state !== "due") return { state: "changed" };
      const paid = await writeLifeCafeDebit(
        lifeCafeScope,
        visit,
        authorize,
        storage,
        locks,
      );
      if (paid.state === "rejected")
        return {
          state: paid.reason === "balance" ? "insufficient" : "invalid",
        };
      if (paid.state !== "saved")
        return {
          state:
            paid.state === "empty"
              ? "insufficient"
              : paid.state === "unsupported"
                ? "invalid"
                : paid.state,
        };
      const next = inspectLifeCafeSettlement(
        lifeCafeScope,
        visit,
        paid.inventory,
      );
      return next.state === "recoverable"
        ? save(next.visit)
        : { state: "invalid" };
    });
  try {
    if (!eveningOrder) return await run();
    const key = lifeClockStorageKey(lifeCafeScope);
    if (!key) return { state: "closed" };
    return await locks.request(key, run);
  } catch {
    return { state: "unavailable" };
  }
}
