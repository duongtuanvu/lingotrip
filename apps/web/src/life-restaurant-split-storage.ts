import type { RestaurantInvitationScope } from "../../../packages/core/life-restaurant-invitation.ts";
import type { LifeRestaurantCompanionPresence } from "./life-restaurant-companion-memory.ts";
import {
  lifeRestaurantDiningScope,
  lifeRestaurantDiningStorageKey,
} from "./life-restaurant-dining.ts";
import { loadLifeRestaurantDining } from "./life-restaurant-dining-storage.ts";
import { restaurantInvitationKey } from "./life-restaurant-invitation-storage.ts";
import {
  loadMarketAppointment,
  marketAppointmentKey,
} from "./life-market-appointment-storage.ts";
import { lifeClockStorageKey } from "./life-clock-storage.ts";
import { loadLifeWallet } from "./life-wallet-storage.ts";
import {
  decodeLifeRestaurantSplit,
  decideLifeRestaurantSplit,
  lifeRestaurantSplitKey,
  offerLifeRestaurantSplit,
  readPaidLifeRestaurantSplit,
  readPendingLifeRestaurantSplit,
  type LifeRestaurantSplitContext,
  type LifeRestaurantSplitDecision,
  type LifeRestaurantSplitOffer,
} from "./life-restaurant-split.ts";

type Scope = RestaurantInvitationScope;
type IO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
type Presence = () => LifeRestaurantCompanionPresence | undefined;
type Result =
  | { state: "saved"; record: LifeRestaurantSplitDecision }
  | { state: "changed" | "invalid" | "unavailable" };

const market = {
  destination: "china",
  world: "market",
  role: "logistics",
} as const;
function valid(scope: Scope | undefined) {
  return (
    scope?.mode === "life" &&
    scope.destination === "china" &&
    scope.world === "restaurant" &&
    scope.role === "logistics" &&
    scope.preview === true
  );
}
function raw(io: IO, key: string): unknown {
  const value = io.getItem(key);
  return value === null ? null : JSON.parse(value);
}
function context(
  scope: Scope,
  io: IO,
  presence?: Presence,
): LifeRestaurantSplitContext | undefined {
  if (!valid(scope)) return;
  const visit = loadLifeRestaurantDining(lifeRestaurantDiningScope, io);
  const wallet = loadLifeWallet(lifeRestaurantDiningScope, io);
  const appointment = loadMarketAppointment(market, io);
  if (visit.state !== "saved" || wallet.state !== "saved" || !appointment)
    return;
  return {
    scope,
    appointment,
    invitation: raw(io, restaurantInvitationKey),
    visit: visit.visit,
    wallet: wallet.inventory,
    presence: presence?.(),
  };
}

/** Viewing a proposal is read-only. An earlier decision for this source remains final. */
export function readRestaurantSplitOffer(
  scope: Scope,
  io: IO,
  getPresence: Presence,
) {
  try {
    const live = context(scope, io, getPresence);
    if (!live) return;
    const prior = raw(io, lifeRestaurantSplitKey);
    if (prior !== null) return;
    return offerLifeRestaurantSplit(live);
  } catch {
    return;
  }
}
export function readRestaurantSplitDecision(
  scope: Scope,
  io: IO,
  getPresence?: Presence,
) {
  try {
    const live = context(scope, io, getPresence);
    if (!live) return;
    const decision = readPendingLifeRestaurantSplit(
      live,
      raw(io, lifeRestaurantSplitKey),
    );
    return decision?.stage === "agreed" || decision?.stage === "declined"
      ? decision
      : undefined;
  } catch {
    return;
  }
}
export function readRestaurantSplitReceipt(scope: Scope, io: IO) {
  try {
    const live = context(scope, io);
    return live
      ? readPaidLifeRestaurantSplit(live, raw(io, lifeRestaurantSplitKey))
      : undefined;
  } catch {
    return;
  }
}

export async function writeRestaurantSplitDecision(
  scope: Scope,
  input: Readonly<{
    offer: LifeRestaurantSplitOffer;
    decision: "accept" | "decline";
  }>,
  io: IO,
  locks: Locks | undefined,
  getPresence: Presence,
): Promise<Result> {
  if (!valid(scope)) return { state: "invalid" };
  const approved = decodeLifeRestaurantSplit(input?.offer);
  if (
    approved?.stage !== "offered" ||
    (input?.decision !== "accept" && input?.decision !== "decline")
  )
    return { state: "changed" };
  if (!locks) return { state: "unavailable" };
  const key = lifeClockStorageKey(market);
  if (!key) return { state: "unavailable" };
  const decision = input.decision;
  try {
    return await locks.request(key, () =>
      locks.request(marketAppointmentKey, () =>
        locks.request(restaurantInvitationKey, () =>
          locks.request(lifeRestaurantDiningStorageKey, () =>
            locks.request(lifeRestaurantSplitKey, (): Result => {
              const live = context(scope, io, getPresence);
              if (!live || raw(io, lifeRestaurantSplitKey) !== null)
                return { state: "changed" };
              const fresh = offerLifeRestaurantSplit(live);
              const record = decideLifeRestaurantSplit(
                live,
                fresh,
                approved,
                decision,
              );
              if (!record) return { state: "changed" };
              io.setItem(lifeRestaurantSplitKey, JSON.stringify(record));
              return { state: "saved", record };
            }),
          ),
        ),
      ),
    );
  } catch {
    return { state: "unavailable" };
  }
}
