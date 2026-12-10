import {
  readLifeRestaurantCompanionMemory,
  restaurantCompanionMemoryKey,
} from "./life-restaurant-companion-memory.ts";
import { loadLifeWallet } from "./life-wallet-storage.ts";
import {
  advanceLifeRestaurantInvitation,
  readLifeRestaurantInvitation,
  restaurantInvitation,
  type RestaurantInvitationAction,
  type RestaurantInvitationRecord,
  type RestaurantInvitationScope,
  type RestaurantInvitationView,
} from "../../../packages/core/life-restaurant-invitation.ts";
import { distance, type Point } from "../../../packages/core/world.ts";
import { lifeClockStorageKey } from "./life-clock-storage.ts";
import {
  loadMarketAppointment,
  marketAppointmentKey,
  type MarketMeetingPresence,
} from "./life-market-appointment-storage.ts";

export const restaurantInvitationKey =
  "lingotrip:life:event:v1:china:sun-restaurant-invitation";
type IO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
type WriteResult =
  | { state: "saved"; record: RestaurantInvitationRecord }
  | { state: "invalid" | "unavailable" | "changed" };

const market = {
  destination: "china",
  world: restaurantInvitation.market,
  role: "logistics",
} as const;
function validScope(scope: RestaurantInvitationScope | undefined) {
  return (
    scope?.mode === "life" &&
    scope.destination === "china" &&
    scope.role === "logistics" &&
    scope.preview === true &&
    (scope.world === restaurantInvitation.market ||
      scope.world === restaurantInvitation.restaurant)
  );
}
const point = (p?: Point) =>
  !!p && Number.isFinite(p.x) && Number.isFinite(p.y);
function nearSun(presence?: MarketMeetingPresence) {
  return (
    !!presence &&
    presence.settled === true &&
    point(presence.actor) &&
    point(presence.player) &&
    distance(presence.actor, presence.player) <= 1.18
  );
}
function raw(storage: IO) {
  const saved = storage.getItem(restaurantInvitationKey);
  return saved === null ? null : JSON.parse(saved);
}

export function readRestaurantInvitation(
  scope: RestaurantInvitationScope,
  storage: IO,
): RestaurantInvitationView {
  if (!validScope(scope)) return { state: "unavailable" };
  try {
    return readLifeRestaurantInvitation(
      scope,
      loadMarketAppointment(market, storage),
      raw(storage),
    );
  } catch {
    return { state: "unavailable" };
  }
}

export async function writeRestaurantInvitation(
  scope: RestaurantInvitationScope,
  action: RestaurantInvitationAction,
  storage: IO,
  locks: Locks | undefined,
  getPresence: () => MarketMeetingPresence | undefined,
): Promise<WriteResult> {
  if (
    !validScope(scope) ||
    scope.world !== restaurantInvitation.market ||
    !action?.offer?.source
  )
    return { state: "invalid" };
  const clock = lifeClockStorageKey(market);
  if (!locks || !clock) return { state: "unavailable" };
  const approval = {
    ...action,
    offer: { ...action.offer, source: { ...action.offer.source } },
  };
  try {
    return await locks.request(clock, () =>
      locks.request(marketAppointmentKey, () =>
        locks.request(restaurantInvitationKey, (): WriteResult => {
          const evidence = loadMarketAppointment(market, storage);
          if (!evidence || !nearSun(getPresence())) return { state: "changed" };
          const current = raw(storage);
          if (approval.type === "cancel") {
            const prior = storage.getItem(restaurantCompanionMemoryKey);
            const wallet = loadLifeWallet(market, storage);
            if (
              prior &&
              wallet.state === "saved" &&
              readLifeRestaurantCompanionMemory(
                scope,
                evidence,
                current,
                wallet.inventory,
                JSON.parse(prior),
              )
            )
              return { state: "changed" };
          }
          const record = advanceLifeRestaurantInvitation(
            scope,
            evidence,
            current,
            approval,
            true,
          );
          if (!record) return { state: "changed" };
          storage.setItem(restaurantInvitationKey, JSON.stringify(record));
          return { state: "saved", record };
        }),
      ),
    );
  } catch {
    return { state: "unavailable" };
  }
}
