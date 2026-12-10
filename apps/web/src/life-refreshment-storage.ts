import { lifeClockStorageKey, loadLifeClock } from "./life-clock-storage.ts";
import {
  distance,
  type Point,
  type World,
} from "../../../packages/core/world.ts";
import type {
  LifeRefreshmentBill,
  LifeRefreshmentSettlement,
  LifeRefreshmentVisit,
  LifeRefreshmentVisitAction,
} from "./life-refreshment-rules.ts";
import { loadLifeWallet, type LifeWalletWrite } from "./life-wallet-storage.ts";

type Scope = Readonly<{ mode: unknown; destination: unknown; world: unknown }>;
type IO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
export type LifeRefreshmentPresence<Target extends string> = Scope &
  Readonly<{
    active: boolean;
    layered: boolean;
    navigating: boolean;
    sceneEpoch: number;
    target: Target;
    player: Point;
    object: Point & { id: string; visible: boolean };
  }>;
export type LifeRefreshmentIntent<DrinkId extends string> = Readonly<{
  sceneEpoch: number;
}> &
  (
    | { kind: "open"; newId?: string }
    | {
        kind: "act";
        expectedId: string;
        expectedPhase: LifeRefreshmentVisit<DrinkId>["phase"];
        action: LifeRefreshmentVisitAction<DrinkId>;
      }
    | { kind: "pay"; expectedId: string; billId: string; amountFen: number }
    | { kind: "restart"; expectedId: string; newId?: string }
  );
type Result<DrinkId extends string> =
  | { state: "saved"; visit: LifeRefreshmentVisit<DrinkId> }
  | {
      state:
        | "empty"
        | "changed"
        | "invalid"
        | "unavailable"
        | "insufficient"
        | "closed";
    };

type VenueScope = Readonly<{
  mode: "life";
  destination: "china";
  world: string;
}>;

export function createLifeRefreshmentStorage<
  DrinkId extends string,
  Target extends string,
  Flags extends object,
>(venue: {
  scope: VenueScope;
  storageKey: string;
  room: World;
  staff: Target;
  pickup: Target;
  table: Target;
  readVisit: (
    scope: Scope,
    raw: unknown,
  ) => LifeRefreshmentVisit<DrinkId> | undefined;
  createVisit: (
    scope: Scope,
    id: unknown,
  ) => LifeRefreshmentVisit<DrinkId> | undefined;
  advanceVisit: (
    scope: Scope,
    visit: unknown,
    action: LifeRefreshmentVisitAction<DrinkId>,
  ) => LifeRefreshmentVisit<DrinkId> | undefined;
  readBill: (scope: Scope, visit: unknown) => LifeRefreshmentBill | undefined;
  inspectSettlement: (
    scope: Scope,
    visit: unknown,
    inventory: unknown,
  ) => LifeRefreshmentSettlement<DrinkId>;
  isTimedOrder: (id: DrinkId) => boolean;
  canOrder: (id: DrinkId, flags: Flags, clock: unknown) => boolean;
  writeDebit: (
    scope: VenueScope,
    visit: LifeRefreshmentVisit<DrinkId>,
    authorized: () => boolean,
    storage: IO,
    locks?: Locks,
  ) => Promise<LifeWalletWrite>;
}) {
  type Intent = LifeRefreshmentIntent<DrinkId> & Flags;
  type Presence = LifeRefreshmentPresence<Target>;
  type Visit = LifeRefreshmentVisit<DrinkId>;
  type WriteResult = Result<DrinkId>;
  function rightScope(scope: Scope | undefined) {
    return (
      scope?.mode === "life" &&
      scope.destination === "china" &&
      scope.world === venue.scope.world
    );
  }
  function finite(p?: Point) {
    return !!p && Number.isFinite(p.x) && Number.isFinite(p.y);
  }
  const room = venue.room;
  function station(intent: Intent): Target {
    if (intent.kind === "act") {
      if (intent.action?.type === "pickup") return venue.pickup;
      if (intent.action?.type === "drink") return venue.table;
    }
    return venue.staff;
  }
  function atStation(ticket: Intent, live?: Presence) {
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

  function load(scope: Scope, storage: IO): WriteResult {
    if (!rightScope(scope)) return { state: "invalid" };
    try {
      const raw = storage.getItem(venue.storageKey);
      if (raw === null) return { state: "empty" };
      const visit = venue.readVisit(scope, JSON.parse(raw));
      return visit ? { state: "saved", visit } : { state: "invalid" };
    } catch {
      return { state: "unavailable" };
    }
  }

  async function write(
    scope: Scope,
    intent: Intent,
    storage: IO,
    locks: Locks | undefined,
    getPresence: () => Presence | undefined,
  ): Promise<WriteResult> {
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
    const save = (visit: Visit): WriteResult => {
      storage.setItem(venue.storageKey, JSON.stringify(visit));
      return { state: "saved", visit };
    };
    const timedOrder =
      ticket.kind === "act" &&
      ticket.action.type === "order" &&
      venue.isTimedOrder(ticket.action.drinkId);
    const run = () =>
      locks.request(venue.storageKey, async (): Promise<WriteResult> => {
        if (!authorize()) return { state: "changed" };
        const loaded = load(venue.scope, storage);
        const wallet = loadLifeWallet(venue.scope, storage);
        if (wallet.state === "invalid" || wallet.state === "unavailable")
          return { state: wallet.state };
        if (loaded.state === "empty" && ticket.kind === "open") {
          const next = venue.createVisit(
            venue.scope,
            ticket.newId ?? crypto.randomUUID(),
          );
          if (
            !next ||
            (wallet.state === "saved" &&
              venue.inspectSettlement(venue.scope, next, wallet.inventory)
                .state !== "not-billed")
          )
            return { state: "invalid" };
          return save(next);
        }
        if (loaded.state !== "saved") return loaded;
        const visit = loaded.visit;
        if (ticket.kind !== "open" && ticket.expectedId !== visit.id)
          return { state: "changed" };
        const bill = venue.readBill(venue.scope, visit);
        if (
          ticket.kind === "pay" &&
          (!bill ||
            bill.billId !== ticket.billId ||
            bill.amountFen !== ticket.amountFen)
        )
          return { state: "changed" };
        const settled =
          wallet.state === "saved"
            ? venue.inspectSettlement(venue.scope, visit, wallet.inventory)
            : undefined;
        if (
          settled?.state === "inconsistent" ||
          (visit.phase === "paid" && !settled)
        )
          return { state: "invalid" };
        if (ticket.kind === "act") {
          if (visit.phase !== ticket.expectedPhase) return { state: "changed" };
          if (timedOrder && ticket.action.type === "order") {
            const clock = loadLifeClock(venue.scope, storage);
            if (
              !venue.canOrder(
                ticket.action.drinkId,
                ticket,
                clock.state === "saved" ? clock.clock : undefined,
              )
            )
              return { state: "closed" };
          }
          const next = venue.advanceVisit(venue.scope, visit, ticket.action);
          return next ? save(next) : { state: "changed" };
        }
        if (settled?.state === "recoverable") return save(settled.visit);
        if (ticket.kind === "open") return loaded;
        if (ticket.kind === "restart") {
          if (settled?.state !== "paid" || wallet.state !== "saved")
            return { state: "changed" };
          const next = venue.createVisit(
            venue.scope,
            ticket.newId ?? crypto.randomUUID(),
          );
          if (
            !next ||
            next.id === visit.id ||
            venue.inspectSettlement(venue.scope, next, wallet.inventory)
              .state !== "not-billed"
          )
            return { state: "invalid" };
          return save(next);
        }
        if (ticket.kind !== "pay") return { state: "invalid" };
        if (settled?.state === "paid") return loaded;
        if (wallet.state !== "saved") return { state: "insufficient" };
        if (settled?.state !== "due") return { state: "changed" };
        const paid = await venue.writeDebit(
          venue.scope,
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
        const next = venue.inspectSettlement(
          venue.scope,
          visit,
          paid.inventory,
        );
        return next.state === "recoverable"
          ? save(next.visit)
          : { state: "invalid" };
      });
    try {
      if (!timedOrder) return await run();
      const key = lifeClockStorageKey(venue.scope);
      if (!key) return { state: "closed" };
      return await locks.request(key, run);
    } catch {
      return { state: "unavailable" };
    }
  }

  return { load, write };
}
