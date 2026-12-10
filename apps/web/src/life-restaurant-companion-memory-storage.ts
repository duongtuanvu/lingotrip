import type { RestaurantInvitationScope } from "../../../packages/core/life-restaurant-invitation.ts";
import {
  proposeLifeRestaurantCompanionMemory,
  readLifeRestaurantCompanionMemory,
  restaurantCompanionMemoryKey,
  type LifeRestaurantCompanionMemory,
  type LifeRestaurantCompanionDialogueProof,
  type LifeRestaurantCompanionPresence,
} from "./life-restaurant-companion-memory.ts";
import {
  lifeRestaurantDiningScope,
  lifeRestaurantDiningStorageKey,
} from "./life-restaurant-dining.ts";
import { loadLifeRestaurantDining } from "./life-restaurant-dining-storage.ts";
import { restaurantInvitationKey } from "./life-restaurant-invitation-storage.ts";
import { lifeClockStorageKey } from "./life-clock-storage.ts";
import {
  loadMarketAppointment,
  marketAppointmentKey,
} from "./life-market-appointment-storage.ts";
import { loadLifeWallet } from "./life-wallet-storage.ts";

type Scope = RestaurantInvitationScope;
type IO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
type Result =
  | { state: "saved" | "unchanged"; record: LifeRestaurantCompanionMemory }
  | { state: "invalid" | "unavailable" | "changed" };

export { restaurantCompanionMemoryKey };
const market = {
  destination: "china",
  world: "market",
  role: "logistics",
} as const;

function valid(scope: Scope | undefined) {
  return (
    scope?.mode === "life" &&
    scope.destination === "china" &&
    scope.role === "logistics" &&
    scope.preview === true &&
    (scope.world === market.world ||
      scope.world === lifeRestaurantDiningScope.world)
  );
}
function readJson(io: IO, key: string): unknown {
  const raw = io.getItem(key);
  return raw === null ? null : JSON.parse(raw);
}

/** Historical read: a new restaurant visit never overwrites the evidence for the prior one. */
export function readRestaurantCompanionMemory(scope: Scope, io: IO) {
  if (!valid(scope)) return;
  try {
    const memory = readJson(io, restaurantCompanionMemoryKey);
    if (memory === null) return;
    const wallet = loadLifeWallet(lifeRestaurantDiningScope, io);
    if (wallet.state !== "saved") return;
    return readLifeRestaurantCompanionMemory(
      scope,
      loadMarketAppointment(market, io),
      readJson(io, restaurantInvitationKey),
      wallet.inventory,
      memory,
    );
  } catch {
    return;
  }
}

/** An explicit completion can record a fact, never another debit or dialogue side effect. */
export async function writeRestaurantCompanionMemory(
  scope: Scope,
  answered: LifeRestaurantCompanionDialogueProof,
  io: IO,
  locks: Locks | undefined,
  getPresence: () => LifeRestaurantCompanionPresence | undefined,
): Promise<Result> {
  if (
    !valid(scope) ||
    scope.world !== lifeRestaurantDiningScope.world ||
    answered?.stage !== "answered" ||
    !answered.invitation?.source
  )
    return { state: "invalid" };
  const clock = lifeClockStorageKey(market);
  if (!locks || !clock) return { state: "unavailable" };
  const selected = {
    ...answered,
    invitation: {
      ...answered.invitation,
      source: { ...answered.invitation.source },
    },
  };
  try {
    // Invitation and visit are already guarded by these same canonical locks.
    // This read-only use of the Life wallet cannot charge again.
    return await locks.request(clock, () =>
      locks.request(marketAppointmentKey, () =>
        locks.request(restaurantInvitationKey, () =>
          locks.request(lifeRestaurantDiningStorageKey, () =>
            locks.request(restaurantCompanionMemoryKey, (): Result => {
              const visit = loadLifeRestaurantDining(
                lifeRestaurantDiningScope,
                io,
              );
              const wallet = loadLifeWallet(lifeRestaurantDiningScope, io);
              if (visit.state !== "saved" || wallet.state !== "saved")
                return { state: "changed" };
              const decision = proposeLifeRestaurantCompanionMemory(
                scope,
                loadMarketAppointment(market, io),
                readJson(io, restaurantInvitationKey),
                visit.visit,
                wallet.inventory,
                getPresence(),
                selected,
                readJson(io, restaurantCompanionMemoryKey),
              );
              if (!decision) return { state: "changed" };
              if (decision.state === "already-recorded")
                return { state: "unchanged", record: decision.record };
              io.setItem(
                restaurantCompanionMemoryKey,
                JSON.stringify(decision.record),
              );
              return { state: "saved", record: decision.record };
            }),
          ),
        ),
      ),
    );
  } catch {
    return { state: "unavailable" };
  }
}
