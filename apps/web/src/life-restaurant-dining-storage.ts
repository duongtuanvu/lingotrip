import { lifeWorldById } from "../../../packages/core/life-worlds.ts";
import { distance, type Point } from "../../../packages/core/world.ts";
import { restaurantInterior } from "./restaurant-interior.ts";
import {
  isPilotSeat,
  pilotSeatApproach,
  type PilotSeatId,
} from "./restaurant-seat.ts";
import {
  advanceLifeRestaurantVisit,
  createLifeRestaurantVisit,
  inspectLifeRestaurantSettlement,
  lifeRestaurantDiningScope,
  lifeRestaurantDiningStorageKey,
  readLifeRestaurantVisit,
  type LifeRestaurantVisit,
} from "./life-restaurant-dining.ts";
import {
  restaurantMealBill,
  type RestaurantMealAction,
} from "./restaurant-meal.ts";
import { loadLifeWallet, writeLifeDiningDebit } from "./life-wallet-storage.ts";

type Scope = Readonly<{ mode: unknown; destination: unknown; world: unknown }>;
type IO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
type SceneTicket = Readonly<{ seatId: PilotSeatId; sceneEpoch: number }>;
export type LifeRestaurantSeatPresence = SceneTicket &
  Scope &
  Readonly<{
    active: boolean;
    layered: boolean;
    seated: boolean;
    navigating: boolean;
    player: Point;
    chair: Point & { readonly visible: boolean };
  }>;
export type LifeRestaurantDiningIntent = SceneTicket &
  (
    | { readonly kind: "open"; readonly newId?: string }
    | {
        readonly kind: "act";
        readonly expectedId: string;
        readonly expectedPhase: LifeRestaurantVisit["meal"]["phase"];
        readonly action: RestaurantMealAction;
      }
    | {
        readonly kind: "pay";
        readonly expectedId: string;
        readonly billId: string;
        readonly amountFen: number;
      }
    | {
        readonly kind: "restart";
        readonly expectedId: string;
        readonly newId?: string;
      }
  );
type DiningResult =
  | { state: "saved"; visit: LifeRestaurantVisit }
  | { state: "empty" | "changed" | "unavailable" | "invalid" | "insufficient" };

const restaurant = restaurantInterior(
  lifeWorldById("china", "restaurant")!,
  true,
);
function rightScope(scope: Scope | undefined) {
  return (
    scope?.mode === "life" &&
    scope.destination === "china" &&
    scope.world === "restaurant"
  );
}
function finite(point: Point | undefined): point is Point {
  return !!point && Number.isFinite(point.x) && Number.isFinite(point.y);
}
function atSeat(
  ticket: SceneTicket,
  live: LifeRestaurantSeatPresence | undefined,
) {
  if (
    !live ||
    !rightScope(live) ||
    live.active !== true ||
    live.layered !== true ||
    live.seated !== true ||
    live.navigating !== false ||
    ticket.sceneEpoch !== live.sceneEpoch ||
    ticket.seatId !== live.seatId ||
    !finite(live.player) ||
    !finite(live.chair) ||
    live.chair.visible !== true
  )
    return false;
  const approach = pilotSeatApproach(restaurant, ticket.seatId);
  const seat = restaurant.entities.find(
    (entity) => entity.id === ticket.seatId,
  );
  return (
    !!approach &&
    !!seat &&
    distance(approach, live.player) <= 0.18 &&
    distance(seat, live.chair) <= 0.12
  );
}

export function loadLifeRestaurantDining(
  scope: Scope,
  storage: IO,
): DiningResult {
  if (!rightScope(scope)) return { state: "invalid" };
  try {
    const raw = storage.getItem(lifeRestaurantDiningStorageKey);
    if (raw === null) return { state: "empty" };
    const visit = readLifeRestaurantVisit(
      lifeRestaurantDiningScope,
      JSON.parse(raw),
    );
    return visit ? { state: "saved", visit } : { state: "invalid" };
  } catch {
    return { state: "unavailable" };
  }
}

export async function writeLifeRestaurantDining(
  scope: Scope,
  intent: LifeRestaurantDiningIntent,
  storage: IO,
  locks: Locks | undefined,
  getPresence: () => LifeRestaurantSeatPresence | undefined,
): Promise<DiningResult> {
  if (
    !rightScope(scope) ||
    !intent ||
    !isPilotSeat(intent.seatId) ||
    !Number.isSafeInteger(intent.sceneEpoch) ||
    intent.sceneEpoch < 0
  )
    return { state: "invalid" };
  if (!locks) return { state: "unavailable" };
  const ticket =
    intent.kind === "act"
      ? { ...intent, action: { ...intent.action } }
      : { ...intent };
  const authorize = () => atSeat(ticket, getPresence());
  const save = (visit: LifeRestaurantVisit): DiningResult => {
    storage.setItem(lifeRestaurantDiningStorageKey, JSON.stringify(visit));
    return { state: "saved", visit };
  };
  try {
    return await locks.request(
      lifeRestaurantDiningStorageKey,
      async (): Promise<DiningResult> => {
        if (!authorize()) return { state: "changed" };
        const loaded = loadLifeRestaurantDining(scope, storage);
        if (loaded.state === "empty" && ticket.kind === "open") {
          const visit = createLifeRestaurantVisit(
            lifeRestaurantDiningScope,
            ticket.seatId,
            ticket.newId ?? crypto.randomUUID(),
          );
          if (!visit) return { state: "invalid" };
          const wallet = loadLifeWallet(lifeRestaurantDiningScope, storage);
          if (wallet.state === "invalid" || wallet.state === "unavailable")
            return { state: wallet.state };
          if (
            wallet.state === "saved" &&
            inspectLifeRestaurantSettlement(
              lifeRestaurantDiningScope,
              visit,
              wallet.inventory,
            ).state !== "not-billed"
          )
            return { state: "invalid" };
          return save(visit);
        }
        if (loaded.state !== "saved") return loaded;
        const visit = loaded.visit;
        if (
          visit.seatId !== ticket.seatId ||
          (ticket.kind !== "open" && ticket.expectedId !== visit.meal.id)
        )
          return { state: "changed" };
        const beforeBill =
          visit.meal.phase !== "bill" && visit.meal.phase !== "paid";
        if (beforeBill) {
          const wallet = loadLifeWallet(lifeRestaurantDiningScope, storage);
          if (wallet.state === "invalid" || wallet.state === "unavailable")
            return { state: wallet.state };
          if (
            wallet.state === "saved" &&
            inspectLifeRestaurantSettlement(
              lifeRestaurantDiningScope,
              visit,
              wallet.inventory,
            ).state !== "not-billed"
          )
            return { state: "invalid" };
        }
        if (ticket.kind === "act") {
          if (ticket.expectedPhase !== visit.meal.phase)
            return { state: "changed" };
          const next = advanceLifeRestaurantVisit(
            lifeRestaurantDiningScope,
            visit,
            ticket.action,
          );
          return next ? save(next) : { state: "changed" };
        }
        if (
          ticket.kind === "open" &&
          visit.meal.phase !== "bill" &&
          visit.meal.phase !== "paid"
        )
          return loaded;
        if (ticket.kind === "restart" && visit.meal.phase !== "paid")
          return { state: "changed" };
        const bill = restaurantMealBill(visit.meal);
        if (
          !bill ||
          (ticket.kind === "pay" &&
            (ticket.billId !== bill.id || ticket.amountFen !== bill.amountFen))
        )
          return { state: "changed" };
        const wallet = loadLifeWallet(lifeRestaurantDiningScope, storage);
        if (wallet.state === "invalid" || wallet.state === "unavailable")
          return { state: wallet.state };
        if (wallet.state !== "saved")
          return visit.meal.phase === "paid"
            ? { state: "invalid" }
            : ticket.kind === "pay"
              ? { state: "insufficient" }
              : loaded;
        const status = inspectLifeRestaurantSettlement(
          lifeRestaurantDiningScope,
          visit,
          wallet.inventory,
        );
        if (status.state === "recoverable") return save(status.visit);
        if (status.state === "paid") {
          if (ticket.kind !== "restart") return loaded;
          const next = createLifeRestaurantVisit(
            lifeRestaurantDiningScope,
            ticket.seatId,
            ticket.newId ?? crypto.randomUUID(),
          );
          if (
            !next ||
            next.meal.id === visit.meal.id ||
            wallet.inventory.applied.includes(
              `life-expense-dining-${next.meal.id}`,
            )
          )
            return { state: "invalid" };
          return save(next);
        }
        if (status.state !== "due") return { state: "invalid" };
        if (ticket.kind !== "pay") return loaded;
        const paid = await writeLifeDiningDebit(
          lifeRestaurantDiningScope,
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
        const final = inspectLifeRestaurantSettlement(
          lifeRestaurantDiningScope,
          visit,
          paid.inventory,
        );
        return final.state === "recoverable"
          ? save(final.visit)
          : { state: "invalid" };
      },
    );
  } catch {
    // If the debit was persisted first, the unchanged bill is recoverable by "open".
    return { state: "unavailable" };
  }
}
