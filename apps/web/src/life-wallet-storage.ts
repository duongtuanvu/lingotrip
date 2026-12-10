import {
  confirmApartmentLease,
  type ApartmentLeaseQuote,
} from "../../../packages/core/life-apartment-lease.ts";
import { lifeWorldById } from "../../../packages/core/life-worlds.ts";
import {
  readInventory,
  type InventoryResult,
  type InventoryState,
} from "../../../packages/core/inventory.ts";
import type { LifeDestination } from "../../../packages/core/life-character.ts";
import {
  postLifeWalletEntry,
  type LifeWalletEntry,
} from "../../../packages/core/life-wallet.ts";

import {
  confirmLifeWaterPurchase,
  readLifeWaterReceipt,
  type LifeWaterQuote,
} from "../../../packages/core/life-water-purchase.ts";

import {
  lifeFoodCatalog,
  parseLifeFoodBasketQuote,
  type LifeFoodBasketQuote,
} from "../../../packages/core/life-food-basket.ts";
import {
  confirmLifeFoodPurchase,
  readLifeFoodReceipt,
} from "../../../packages/core/life-food-purchase.ts";
import {
  parseLifeFoodBasketV2Quote,
  type LifeFoodBasketV2Quote,
} from "../../../packages/core/life-food-basket-v2.ts";
import {
  confirmLifeFoodPurchaseV2,
  readLifeFoodReceiptV2,
} from "../../../packages/core/life-food-purchase-v2.ts";
import {
  parseLifeFoodBasketV3Quote,
  type LifeFoodBasketV3Quote,
} from "../../../packages/core/life-food-basket-v3.ts";
import {
  confirmLifeFoodPurchaseV3,
  readLifeFoodReceiptV3,
} from "../../../packages/core/life-food-purchase-v3.ts";
import { distance, type Point } from "../../../packages/core/world.ts";

import type { LifeClock } from "../../../packages/core/life-clock.ts";
import {
  confirmLifeLodging,
  type LifeLodgingOffer,
} from "../../../packages/core/life-lodging.ts";

type StorageIO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
type Scope = Readonly<{ destination: LifeDestination; world: string }>;
type Problem = "invalid" | "unavailable" | "unsupported";
type Rejection =
  | Extract<InventoryResult, { ok: false }>["reason"]
  | "out-of-stock"
  | "active-stay";

export type LifeWalletRead =
  | { state: "saved"; inventory: InventoryState; revision: number }
  | { state: "empty" | Problem };

export type LifeWalletWrite =
  | LifeWalletRead
  | { state: "changed" }
  | { state: "rejected"; reason: Rejection };

/** Read from the current layered scene; saved positions or an interaction ID are not presence. */
export type LifeFoodPaymentPresence = Readonly<{
  mode: "life";
  destination: "china";
  world: "market";
  active: boolean;
  layered: boolean;
  navigating: boolean;
  sceneEpoch: number;
  player: Point;
  actors: readonly (Point & {
    id: string;
    kind: string;
    visible: boolean;
  })[];
}>;

type FoodPayment = Readonly<{
  kind: "purchase-food";
  quote: LifeFoodBasketQuote | LifeFoodBasketV2Quote | LifeFoodBasketV3Quote;
  sceneEpoch: number;
  getPresence: () => LifeFoodPaymentPresence | undefined;
}>;

const lifeFoodContext = {
  mode: "life",
  destination: "china",
  world: "market",
} as const;
const checkoutApproach = { x: 8.3, y: 8.1 } as const;
const checkoutMerchant = { x: 8.3, y: 7.15 } as const;
const finite = (point: Point | undefined): point is Point =>
  !!point && Number.isFinite(point.x) && Number.isFinite(point.y);

function canPayForFood(
  sceneEpoch: number,
  live: LifeFoodPaymentPresence | undefined,
) {
  if (
    !Number.isSafeInteger(sceneEpoch) ||
    sceneEpoch < 0 ||
    !live ||
    live.sceneEpoch !== sceneEpoch ||
    live.mode !== lifeFoodContext.mode ||
    live.destination !== lifeFoodContext.destination ||
    live.world !== lifeFoodContext.world ||
    live.active !== true ||
    live.layered !== true ||
    live.navigating !== false ||
    !finite(live.player) ||
    distance(live.player, checkoutApproach) > 0.42 ||
    !Array.isArray(live.actors)
  )
    return false;
  const [sun, ...duplicates] = live.actors.filter(
    (actor) => actor?.id === lifeFoodCatalog.banana.seller,
  );
  return (
    !!sun &&
    !duplicates.length &&
    sun.kind === "npc" &&
    sun.visible === true &&
    finite(sun) &&
    distance(sun, checkoutMerchant) <= 0.16 &&
    distance(sun, live.player) <= 1.35
  );
}

type Command =
  | { kind: "initialize" }
  | { kind: "transact"; expectedRevision: number; entry: LifeWalletEntry }
  | { kind: "purchase-water"; quote: LifeWaterQuote }
  | FoodPayment
  | { kind: "rent-apartment"; quote: ApartmentLeaseQuote; clock: LifeClock }
  | { kind: "book-lodging"; offer: LifeLodgingOffer; clock: LifeClock };

function route(scope: Scope) {
  if (scope.destination !== "china")
    return scope.destination === "uk" ? "unsupported" : "invalid";
  if (!lifeWorldById("china", scope.world)) return "invalid";
  // One independent Life wallet per destination, shared by its valid maps.
  return "lingotrip:life:wallet:v1:china";
}

function saved(inventory: InventoryState): LifeWalletRead {
  return { state: "saved", inventory, revision: inventory.applied.length };
}

function read(key: string, storage: StorageIO): LifeWalletRead {
  let raw: string | null;
  try {
    raw = storage.getItem(key);
  } catch {
    return { state: "unavailable" };
  }
  if (raw === null) return { state: "empty" };
  try {
    const envelope = JSON.parse(raw);
    if (envelope?.version !== 1 || envelope.destination !== "china")
      return { state: "invalid" };
    const inventory = readInventory(envelope.inventory, "beijing");
    // Opening funds are always zero: future funds must be an explicit,
    // idempotent wallet entry, not a hidden grant in initialization or migration.
    return inventory && inventory.openingFen === 0
      ? saved(inventory)
      : { state: "invalid" };
  } catch {
    return { state: "invalid" };
  }
}

/** Inspect without creating a slot or ever consulting a Travel save. */
export function loadLifeWallet(
  scope: Scope,
  storage: StorageIO,
): LifeWalletRead {
  const key = route(scope);
  if (key === "invalid" || key === "unsupported") return { state: key };
  return read(key, storage);
}

/**
 * An explicit initialize creates an empty inventory with zero simulated fen.
 * Apply one future gameplay command at a time to the exact loaded revision.
 * The inventory journal defines the revision and the engine owns all
 * arithmetic, validation and exactly-once transaction IDs.
 */
export async function writeLifeWallet(
  scope: Scope,
  command: Command,
  storage: StorageIO,
  locks: Locks | undefined,
): Promise<LifeWalletWrite> {
  const key = route(scope);
  if (key === "invalid" || key === "unsupported") return { state: key };
  if (!locks) return { state: "unavailable" };
  try {
    // Capture approved terms and the caller's scene identity before waiting
    // for the same lock as G09, rent, and every other Life wallet command.
    const checkout =
      command.kind === "purchase-food"
        ? {
            ...command,
            quote:
              parseLifeFoodBasketQuote(lifeFoodContext, command.quote) ??
              parseLifeFoodBasketV2Quote(lifeFoodContext, command.quote) ??
              parseLifeFoodBasketV3Quote(lifeFoodContext, command.quote),
          }
        : undefined;
    if (checkout && (scope.world !== lifeFoodContext.world || !checkout.quote))
      return { state: "invalid" };
    return await locks.request(key, () => {
      const current = read(key, storage);
      if (current.state !== "saved" && current.state !== "empty")
        return current;
      let inventory: InventoryState;
      if (command.kind === "initialize") {
        if (current.state !== "empty") return { state: "changed" };
        inventory = {
          version: 1,
          journey: "beijing",
          fen: 0,
          openingFen: 0,
          wallet: [],
          lines: [],
          applied: [],
        };
      } else if (command.kind === "rent-apartment") {
        if (current.state !== "saved") return { state: "changed" };
        const result = confirmApartmentLease(
          scope,
          current.inventory,
          command.clock,
          command.quote,
        );
        if (!result.ok) {
          if (result.reason === "changed") return { state: "changed" };
          return { state: "rejected", reason: result.reason };
        }
        inventory = result.state;
      } else if (command.kind === "book-lodging") {
        if (current.state !== "saved") return { state: "changed" };
        const result = confirmLifeLodging(
          { mode: "life", ...scope, entity: "front-desk" },
          current.inventory,
          command.clock,
          command.offer,
        );
        if (!result.ok) {
          if (result.reason === "changed") return { state: "changed" };
          return { state: "rejected", reason: result.reason };
        }
        inventory = result.state;
      } else if (checkout) {
        if (
          current.state !== "saved" ||
          !canPayForFood(checkout.sceneEpoch, checkout.getPresence())
        )
          return { state: "changed" };
        const approved = checkout.quote;
        if (!approved) return { state: "invalid" };
        const result =
          approved.version === 3
            ? confirmLifeFoodPurchaseV3(
                lifeFoodContext,
                current.inventory,
                approved,
              )
            : approved.version === 2
              ? confirmLifeFoodPurchaseV2(
                  lifeFoodContext,
                  current.inventory,
                  approved,
                )
              : confirmLifeFoodPurchase(
                  lifeFoodContext,
                  current.inventory,
                  approved,
                );
        if (!result.ok) {
          if (result.reason === "changed") return { state: "changed" };
          if (
            result.reason === "duplicate" &&
            (approved.version === 3
              ? readLifeFoodReceiptV3(
                  lifeFoodContext,
                  current.inventory,
                  approved.orderId,
                )
              : approved.version === 2
                ? readLifeFoodReceiptV2(
                    lifeFoodContext,
                    current.inventory,
                    approved.orderId,
                  )
                : readLifeFoodReceipt(
                    lifeFoodContext,
                    current.inventory,
                    approved.orderId,
                  ))
          )
            return current;
          return { state: "rejected", reason: result.reason };
        }
        inventory = result.state;
      } else if (command.kind === "purchase-water") {
        if (current.state !== "saved") return { state: "changed" };
        const context = { mode: "life", ...scope };
        const result = confirmLifeWaterPurchase(
          context,
          current.inventory,
          command.quote,
        );
        if (!result.ok) {
          if (result.reason === "changed") return { state: "changed" };
          if (
            result.reason === "duplicate" &&
            readLifeWaterReceipt(
              context,
              current.inventory,
              command.quote.orderId,
            )
          )
            return current;
          return { state: "rejected", reason: result.reason };
        }
        inventory = result.state;
      } else if (command.kind === "transact") {
        if (
          current.state !== "saved" ||
          current.revision !== command.expectedRevision
        )
          return { state: "changed" };
        const next = postLifeWalletEntry(
          scope.destination,
          current.inventory,
          command.entry,
        );
        if (!next.ok) return { state: "rejected", reason: next.reason };
        inventory = next.state;
      } else return { state: "invalid" };
      storage.setItem(
        key,
        JSON.stringify({ version: 1, destination: "china", inventory }),
      );
      return saved(inventory);
    });
  } catch {
    return { state: "unavailable" };
  }
}
