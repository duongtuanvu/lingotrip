import {
  getLifeLodgingOffer,
  getLifeLodgingRest,
  lifeLodgingPlans,
  readLifeLodging,
  type LifeLodgingOffer,
  type LifeLodgingPlan,
} from "../../../packages/core/life-lodging.ts";
import {
  createLifeClock,
  readLifeCalendar,
} from "../../../packages/core/life-clock.ts";
import {
  lifeClockStorageKey,
  loadLifeClock,
  saveLifeClock,
  type LifeClockScope,
} from "./life-clock-storage.ts";
import { loadLifeWallet, writeLifeWallet } from "./life-wallet-storage.ts";
import type { LifeLodgingPanelStatus } from "./LifeLodgingPanel.tsx";

export type LifeStayMode = "booking" | "rest";
type StorageIO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;

function clockAt(scope: LifeClockScope, storage: StorageIO) {
  const record = loadLifeClock(scope, storage);
  if (record.state === "saved")
    return { clock: record.clock, previous: record.clock.elapsedMinutes };
  if (record.state === "empty")
    return { clock: createLifeClock(8 * 60), previous: null };
}

function stayContext(scope: LifeClockScope, mode: LifeStayMode) {
  return {
    mode: "life",
    ...scope,
    entity: mode === "booking" ? "front-desk" : "guest-room-bed",
  };
}

export function inspectLifeStay(
  scope: LifeClockScope,
  mode: LifeStayMode,
  storage: StorageIO,
  plan: LifeLodgingPlan = "night",
): { status: LifeLodgingPanelStatus; offer?: LifeLodgingOffer } {
  const wallet = loadLifeWallet(scope, storage);
  if (wallet.state === "empty") return { status: { state: "missing-wallet" } };
  if (wallet.state === "unavailable")
    return { status: { state: "unavailable" } };
  const time = clockAt(scope, storage);
  if (wallet.state !== "saved" || !time)
    return { status: { state: "invalid" } };

  const context = stayContext(scope, mode);
  const stay = readLifeLodging(context, wallet.inventory, time.clock);
  if (mode === "rest") {
    if (getLifeLodgingRest(context, wallet.inventory, time.clock))
      return { status: { state: "ready" } };
    return {
      status: stay
        ? { state: "active", checkoutDay: stay.checkoutDay }
        : { state: "not-eligible" },
    };
  }
  if (stay)
    return { status: { state: "active", checkoutDay: stay.checkoutDay } };
  const offer = getLifeLodgingOffer(
    context,
    wallet.inventory,
    time.clock,
    plan,
  );
  if (!offer) return { status: { state: "not-eligible" } };
  if (wallet.inventory.fen < offer.priceFen)
    return { status: { state: "insufficient" } };
  return {
    status: {
      state: "ready",
      checkoutDay: offer.day + lifeLodgingPlans[plan].nights,
    },
    offer,
  };
}

export async function submitLifeStay(
  scope: LifeClockScope,
  mode: LifeStayMode,
  offer: LifeLodgingOffer | undefined,
  storage: StorageIO,
  locks: Locks | undefined,
): Promise<LifeLodgingPanelStatus> {
  if (!locks) return { state: "unavailable" };
  const context = stayContext(scope, mode);
  if (mode === "booking") {
    const key = lifeClockStorageKey(scope);
    if (!key || !offer) return { state: "invalid" };
    // Only booking acquires two locks, always clock then wallet. The date
    // cannot change in another Life tab between assessment and the debit.
    try {
      return await locks.request(key, async () => {
        const time = clockAt(scope, storage);
        if (!time) return { state: "invalid" };
        const result = await writeLifeWallet(
          scope,
          { kind: "book-lodging", offer, clock: time.clock },
          storage,
          locks,
        );
        if (result.state === "saved") {
          const stay = readLifeLodging(context, result.inventory, time.clock);
          return stay
            ? { state: "active", checkoutDay: stay.checkoutDay }
            : { state: "invalid" };
        }
        if (result.state === "changed") return { state: "stale" };
        if (result.state === "unavailable") return { state: "unavailable" };
        if (result.state === "rejected" && result.reason === "balance")
          return { state: "insufficient" };
        if (
          result.state === "rejected" &&
          ["active-stay", "duplicate"].includes(result.reason)
        )
          return inspectLifeStay(scope, mode, storage).status;
        return { state: "invalid" };
      });
    } catch {
      return { state: "unavailable" };
    }
  }

  const wallet = loadLifeWallet(scope, storage);
  const time = clockAt(scope, storage);
  if (wallet.state !== "saved" || !time) return { state: "invalid" };
  const target = getLifeLodgingRest(context, wallet.inventory, time.clock);
  if (!target) return inspectLifeStay(scope, mode, storage).status;
  const changed = await saveLifeClock(
    scope,
    target,
    time.previous,
    storage,
    locks,
  );
  if (changed.state === "saved")
    return { state: "completed", day: readLifeCalendar(changed.clock).day };
  if (changed.state === "changed") return { state: "stale" };
  if (changed.state === "unavailable") return { state: "unavailable" };
  return { state: "invalid" };
}
