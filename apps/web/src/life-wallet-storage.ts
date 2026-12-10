import {
  inspectLifeBistroSettlement,
  lifeBistroScope,
  type LifeBistroVisit,
} from "./life-bistro-visit.ts";
import {
  inspectLifeCafeSettlement,
  lifeCafeScope,
  type LifeCafeVisit,
} from "./life-cafe-visit.ts";
import {
  inspectLifeRestaurantSettlement,
  lifeRestaurantDiningScope,
  type LifeRestaurantVisit,
} from "./life-restaurant-dining.ts";
import {
  confirmLifeHomeCleaning,
  type HomeCleaningTerms,
} from "../../../packages/core/life-home-cleaning.ts";
import {
  confirmHomeSofaRepair,
  homeSofaRepair,
  type HomeSofaRepairQuote,
} from "../../../packages/core/life-home-sofa-repair.ts";
import { transactHomePlant } from "../../../packages/core/life-home-plant-ownership.ts";
import {
  confirmHomeLaundry,
  type HomeLaundryQuote,
} from "../../../packages/core/life-apartment-laundry.ts";
import {
  confirmHomeCare,
  type HomeCareQuote,
} from "../../../packages/core/life-apartment-care.ts";
import type { LifeClockWrite } from "./life-clock-storage.ts";
import { saveLifeOutfitAcrossTabs } from "./life-character-save.ts";
import {
  advanceLifeHomeMeal,
  lifeHomeMealReservedEntries,
} from "../../../packages/core/life-home-meal.ts";
import { lifeApartmentLayout } from "./life-apartment.ts";
import { lifeClockStorageKey, loadLifeClock } from "./life-clock-storage.ts";
import {
  confirmApartmentLease,
  readApartmentLease,
  type ApartmentLeaseQuote,
} from "../../../packages/core/life-apartment-lease.ts";
import {
  confirmApartmentRenewal,
  type ApartmentRenewalQuote,
} from "../../../packages/core/life-apartment-renewal.ts";
import { lifeHome, lifeWorldById } from "../../../packages/core/life-worlds.ts";
import {
  readInventory,
  type InventoryResult,
  type InventoryState,
} from "../../../packages/core/inventory.ts";
import type { LifeDestination } from "../../../packages/core/life-character.ts";
import type { LogisticsContext } from "../../../packages/core/life-logistics-shift.ts";
import {
  applyLogisticsWeeklyPay,
  type LogisticsWeeklyPayQuote,
} from "../../../packages/core/life-logistics-weekly-pay.ts";
import {
  postLifeWalletEntry,
  type LifeWalletEntry,
} from "../../../packages/core/life-wallet.ts";
import {
  applyLifeSavings,
  checkLifeSavingsReserve,
  isReservedLifeSavingsId,
  type LifeSavingsQuote,
} from "../../../packages/core/life-savings.ts";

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
import {
  parseLifeFoodBasketV4Quote,
  type LifeFoodBasketV4Quote,
} from "../../../packages/core/life-food-basket-v4.ts";
import {
  confirmLifeFoodPurchaseV4,
  readLifeFoodReceiptV4,
} from "../../../packages/core/life-food-purchase-v4.ts";
import {
  canStand,
  distance,
  type Point,
} from "../../../packages/core/world.ts";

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
  | "ingredients"
  | "out-of-reach"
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
  quote:
    | LifeFoodBasketQuote
    | LifeFoodBasketV2Quote
    | LifeFoodBasketV3Quote
    | LifeFoodBasketV4Quote;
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

export function emptyLifeWallet(): InventoryState {
  return {
    version: 1,
    journey: "beijing",
    fen: 0,
    openingFen: 0,
    wallet: [],
    lines: [],
    applied: [],
  };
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
              parseLifeFoodBasketV3Quote(lifeFoodContext, command.quote) ??
              parseLifeFoodBasketV4Quote(lifeFoodContext, command.quote),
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
        inventory = emptyLifeWallet();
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
        const purchase = {
          1: confirmLifeFoodPurchase,
          2: confirmLifeFoodPurchaseV2,
          3: confirmLifeFoodPurchaseV3,
          4: confirmLifeFoodPurchaseV4,
        }[approved.version];
        const readReceipt = {
          1: readLifeFoodReceipt,
          2: readLifeFoodReceiptV2,
          3: readLifeFoodReceiptV3,
          4: readLifeFoodReceiptV4,
        }[approved.version];
        const result = purchase(lifeFoodContext, current.inventory, approved);
        if (!result.ok) {
          if (result.reason === "changed") return { state: "changed" };
          if (
            result.reason === "duplicate" &&
            readReceipt(lifeFoodContext, current.inventory, approved.orderId)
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
        const entryId =
          command.entry?.kind === "wage"
            ? command.entry.shiftId
            : command.entry?.expenseId;
        // Reserved savings movements belong exclusively to the preview writer.
        if (
          typeof entryId === "string" &&
          (isReservedLifeSavingsId(entryId) ||
            isReservedLifeSavingsId(`life-${entryId}`))
        )
          return { state: "invalid" };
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
      return persistLifeWallet(key, storage, inventory);
    });
  } catch {
    return { state: "unavailable" };
  }
}

/** The logistics caller owns clock and H04 locks before entering this wallet lock. */
export async function writeLifeLogisticsWeeklyPay(
  scope: LogisticsContext,
  quote: LogisticsWeeklyPayQuote,
  readLive: () =>
    | Readonly<{ clock: LifeClock; earnedDays: readonly number[] }>
    | undefined,
  storage: StorageIO,
  locks: Locks,
): Promise<LifeWalletWrite> {
  if (
    scope.destination !== "china" ||
    scope.world !== "market" ||
    scope.role !== "logistics"
  )
    return { state: "invalid" };
  const key = route({ destination: "china", world: "market" });
  try {
    return await locks.request(key, (): LifeWalletWrite => {
      const live = readLive();
      if (!live) return { state: "changed" };
      const current = read(key, storage);
      if (current.state !== "saved" && current.state !== "empty")
        return current;
      const next = applyLogisticsWeeklyPay(
        scope,
        current.state === "saved" ? current.inventory : emptyLifeWallet(),
        live.clock,
        live.earnedDays,
        quote,
      );
      if (!next.ok)
        return next.reason === "capacity"
          ? { state: "rejected", reason: "capacity" }
          : { state: next.reason };
      return persistLifeWallet(key, storage, next.state);
    });
  } catch {
    return { state: "unavailable" };
  }
}

type SavingsScope = Readonly<{
  mode: "life";
  destination: "china";
  world: string;
  preview: true;
}>;

/** A snapshot of the actual current Life screen, not restored profile state. */
export type LifeSavingsPresence = SavingsScope &
  Readonly<{
    active: boolean;
    visible: boolean;
    walletOpen: boolean;
    navigating: boolean;
    sceneEpoch: number;
  }>;

/** One mutation of the existing wallet envelope; savings has no storage key. */
export async function writeLifeSavings(
  scope: SavingsScope,
  input: Readonly<{
    quote: LifeSavingsQuote;
    sceneEpoch: number;
    getPresence: () => LifeSavingsPresence | undefined;
  }>,
  storage: StorageIO,
  locks: Locks | undefined,
): Promise<LifeWalletWrite> {
  if (
    scope?.mode !== "life" ||
    scope.destination !== "china" ||
    scope.preview !== true ||
    !input?.quote ||
    !Number.isSafeInteger(input.sceneEpoch) ||
    input.sceneEpoch < 0 ||
    typeof input.getPresence !== "function"
  )
    return { state: "invalid" };
  const scoped = { ...scope };
  const key = route(scoped);
  const clockKey = lifeClockStorageKey(scoped);
  if (key === "invalid" || key === "unsupported" || !clockKey)
    return { state: "invalid" };
  if (!locks) return { state: "unavailable" };
  const quote = { ...input.quote };
  const { sceneEpoch, getPresence } = input;
  const authorized = () => {
    const live = getPresence();
    return (
      live?.mode === "life" &&
      live.destination === "china" &&
      live.world === scoped.world &&
      live.preview === true &&
      live.active === true &&
      live.visible === true &&
      live.walletOpen === true &&
      live.navigating === false &&
      live.sceneEpoch === sceneEpoch
    );
  };
  try {
    if (!authorized()) return { state: "changed" };
    return await locks.request(clockKey, () =>
      locks.request(key, (): LifeWalletWrite => {
        // The confirmation is tied to an exact ledger and week. No clock
        // change or visibility lost while waiting may silently reuse it.
        if (!authorized()) return { state: "changed" };
        const clock = loadLifeClock(scoped, storage);
        if (clock.state !== "saved") return { state: clock.state };
        const current = read(key, storage);
        if (current.state !== "saved") return current;
        const next = applyLifeSavings(current.inventory, clock.clock, quote);
        if (!next.ok)
          return next.reason === "capacity"
            ? { state: "rejected", reason: "capacity" }
            : next.reason === "invalid"
              ? { state: "invalid" }
              : { state: "changed" };
        return persistLifeWallet(key, storage, next.state);
      }),
    );
  } catch {
    return { state: "unavailable" };
  }
}

const homeMealScope = {
  mode: "life",
  destination: "china",
  world: lifeHome.world,
} as const;

type HomeMealStep = Parameters<typeof advanceLifeHomeMeal>[2];
export type LifeHomeMealPresence = Readonly<{
  mode: "life";
  destination: "china";
  world: typeof lifeHome.world;
  active: boolean;
  layered: boolean;
  navigating: boolean;
  sceneEpoch: number;
  target:
    | HomeMealStep["target"]
    | typeof lifeHome.wardrobe
    | typeof lifeHome.careDoor
    | typeof lifeHome.laundry
    | typeof lifeHome.leaseDesk
    | typeof homeSofaRepair.target;
  player: Point;
  objects: readonly (Point & { id: string; kind: string; visible: boolean })[];
}>;
type HomeMealPayment = HomeMealStep &
  Readonly<{
    expectedLeaseId: string;
    sceneEpoch: number;
    getPresence: () => LifeHomeMealPresence | undefined;
  }>;

function canReachHomeMeal(
  step: { target: LifeHomeMealPresence["target"] },
  epoch: number,
  view: LifeHomeMealPresence | undefined,
) {
  if (
    !view ||
    view.active !== true ||
    view.layered !== true ||
    view.navigating !== false ||
    view.sceneEpoch !== epoch ||
    view.mode !== homeMealScope.mode ||
    view.world !== homeMealScope.world ||
    view.destination !== homeMealScope.destination ||
    step.target !== view.target ||
    !finite(view.player) ||
    !Array.isArray(view.objects)
  )
    return false;
  const world = lifeApartmentLayout(
    lifeWorldById("china", lifeHome.world)!,
    step.target === lifeHome.careDoor || step.target === lifeHome.laundry,
    step.target === lifeHome.laundry,
  );
  const at = world.navigation?.approaches[step.target];
  const expected = world.entities.find(
    (e) => e.kind === "object" && e.id === step.target,
  );
  const [object, ...duplicates] = view.objects.filter(
    (e) => e.id === step.target,
  );
  return (
    !!at &&
    !!expected &&
    !!object &&
    !duplicates.length &&
    object.kind === "object" &&
    object.visible === true &&
    finite(object) &&
    distance(object, expected) <= 0.16 &&
    distance(view.player, at) <= 0.42 &&
    distance(view.player, object) <=
      (step.target === lifeHome.wardrobe ? 2.08 : 1.35) &&
    canStand(world, view.player)
  );
}

type RenewalScope = Readonly<{
  mode: "life";
  destination: "china";
  world: typeof lifeHome.world;
  preview: true;
}>;

export type LifeApartmentRenewalPresence = LifeHomeMealPresence &
  Readonly<{ visible: boolean }>;

/** Confirm one quoted in-game rent debit at the actual lease desk. */
export async function writeLifeApartmentRenewal(
  scope: RenewalScope,
  input: Readonly<{
    quote: ApartmentRenewalQuote;
    sceneEpoch: number;
    getPresence: () => LifeApartmentRenewalPresence | undefined;
  }>,
  storage: StorageIO,
  locks: Locks | undefined,
): Promise<LifeWalletWrite> {
  if (
    scope?.mode !== "life" ||
    scope.destination !== "china" ||
    scope.world !== lifeHome.world ||
    scope.preview !== true ||
    !input?.quote ||
    !Number.isSafeInteger(input.sceneEpoch) ||
    input.sceneEpoch < 0 ||
    typeof input.getPresence !== "function"
  )
    return { state: "invalid" };
  const clockKey = lifeClockStorageKey(homeMealScope);
  if (!clockKey || !locks) return { state: "unavailable" };
  const key = route(homeMealScope);
  const quote = { ...input.quote };
  const { sceneEpoch, getPresence } = input;
  const authorized = () => {
    const live = getPresence();
    return (
      live?.visible === true &&
      canReachHomeMeal({ target: lifeHome.leaseDesk }, sceneEpoch, live)
    );
  };
  try {
    if (!authorized()) return { state: "changed" };
    return await locks.request(clockKey, () =>
      locks.request(key, (): LifeWalletWrite => {
        if (!authorized()) return { state: "changed" };
        const clock = loadLifeClock(homeMealScope, storage);
        if (clock.state !== "saved") return { state: clock.state };
        const current = read(key, storage);
        if (current.state !== "saved") return current;
        const renewal = confirmApartmentRenewal(
          homeMealScope,
          current.inventory,
          clock.clock,
          quote,
        );
        if (!renewal.ok) {
          if (renewal.reason === "changed" || renewal.reason === "invalid")
            return { state: renewal.reason };
          return { state: "rejected", reason: renewal.reason };
        }
        return persistLifeWallet(key, storage, renewal.state);
      }),
    );
  } catch {
    return { state: "unavailable" };
  }
}

/** Persist a kitchen step after the existing clock -> Life wallet lock order. */
export async function writeLifeHomeMeal(
  scope: Scope,
  input: HomeMealPayment,
  storage: StorageIO,
  locks: Locks | undefined,
): Promise<LifeWalletWrite> {
  if (scope.destination !== "china" || scope.world !== lifeHome.world)
    return { state: "invalid" };
  const clockKey = lifeClockStorageKey(scope);
  const key = route(scope);
  if (!locks || !clockKey) return { state: "unavailable" };
  if (
    key === "invalid" ||
    key === "unsupported" ||
    !input ||
    !Number.isSafeInteger(input.sceneEpoch) ||
    input.sceneEpoch < 0 ||
    !/^life-expense-apartment-lease-d[1-9][0-9]{0,12}$/u.test(
      input.expectedLeaseId,
    )
  )
    return { state: "invalid" };
  const {
    expectedLeaseId,
    sceneEpoch,
    getPresence,
    base,
    expectedRevision,
    action,
    target,
  } = input;
  const step = { base, expectedRevision, action, target };
  try {
    return await locks.request(clockKey, () =>
      locks.request(key, (): LifeWalletWrite => {
        const clock = loadLifeClock(homeMealScope, storage);
        const current = read(key, storage);
        if (current.state !== "saved") return current;
        if (clock.state === "unavailable") return { state: "unavailable" };
        if (clock.state === "invalid") return { state: "invalid" };
        if (
          clock.state !== "saved" ||
          readApartmentLease(homeMealScope, current.inventory, clock.clock)
            ?.id !== expectedLeaseId ||
          !canReachHomeMeal(step, sceneEpoch, getPresence())
        )
          return { state: "changed" };
        const result = advanceLifeHomeMeal(
          homeMealScope,
          current.inventory,
          step,
        );
        if (!result.ok) {
          if (result.reason === "changed") return { state: "changed" };
          if (result.reason === "invalid") return { state: "invalid" };
          return { state: "rejected", reason: result.reason };
        }
        if (result.replay) return current;
        return persistLifeWallet(key, storage, result.state);
      }),
    );
  } catch {
    return { state: "unavailable" };
  }
}

/** Clock, wallet, then character; the latter does the last revision and presence check. */
export async function writeLifeHomeOutfit(
  scope: Scope,
  input: Readonly<{
    outfit: unknown;
    expectedRevision: number;
    expectedLeaseId: string;
    sceneEpoch: number;
    getPresence: () => LifeHomeMealPresence | undefined;
  }>,
  storage: StorageIO,
  locks: Locks | undefined,
): Promise<Awaited<ReturnType<typeof saveLifeOutfitAcrossTabs>>> {
  if (
    scope.destination !== "china" ||
    scope.world !== lifeHome.world ||
    !input ||
    !Number.isSafeInteger(input.sceneEpoch) ||
    input.sceneEpoch < 0
  )
    return { state: "invalid" };
  const clockKey = lifeClockStorageKey(scope);
  if (!clockKey || !locks) return { state: "unavailable" };
  const lockKey = route(scope);
  const { outfit, expectedRevision, expectedLeaseId, sceneEpoch, getPresence } =
    input;
  if (
    !/^life-expense-apartment-lease-d[1-9][0-9]{0,12}$/u.test(expectedLeaseId)
  )
    return { state: "invalid" };
  try {
    return await locks.request(clockKey, () =>
      locks.request(lockKey, () =>
        saveLifeOutfitAcrossTabs(
          "china",
          outfit,
          expectedRevision,
          storage,
          locks,
          () => {
            const clock = loadLifeClock(homeMealScope, storage);
            const current = read(lockKey, storage);
            return (
              clock.state === "saved" &&
              current.state === "saved" &&
              readApartmentLease(homeMealScope, current.inventory, clock.clock)
                ?.id === expectedLeaseId &&
              canReachHomeMeal(
                { target: lifeHome.wardrobe },
                sceneEpoch,
                getPresence(),
              )
            );
          },
        ),
      ),
    );
  } catch {
    return { state: "unavailable" };
  }
}

/** Apply one optional hygiene step to the shared clock, never the wallet. */
type TimedInput<Quote> = Readonly<{
  quote: Quote;
  sceneEpoch: number;
  getPresence: () => LifeHomeMealPresence | undefined;
}>;
export function writeLifeHomeCare(
  scope: Scope,
  input: TimedInput<HomeCareQuote>,
  storage: StorageIO,
  locks: Locks | undefined,
) {
  return applyHomeRoutine(
    scope,
    input,
    storage,
    locks,
    lifeHome.careDoor,
    confirmHomeCare,
  );
}
export function writeLifeHomeLaundry(
  scope: Scope,
  input: TimedInput<HomeLaundryQuote>,
  storage: StorageIO,
  locks: Locks | undefined,
) {
  return applyHomeRoutine(
    scope,
    input,
    storage,
    locks,
    lifeHome.laundry,
    confirmHomeLaundry,
  );
}
export function writeLifeHomeCleaning(
  scope: Scope,
  input: TimedInput<HomeCleaningTerms>,
  storage: StorageIO,
  locks: Locks | undefined,
) {
  return applyHomeRoutine(
    scope,
    input,
    storage,
    locks,
    lifeHome.table,
    confirmLifeHomeCleaning,
  );
}
async function applyHomeRoutine<
  Quote extends HomeCareQuote | HomeLaundryQuote | HomeCleaningTerms,
>(
  scope: Scope,
  input: TimedInput<Quote>,
  storage: StorageIO,
  locks: Locks | undefined,
  target:
    | typeof lifeHome.careDoor
    | typeof lifeHome.laundry
    | typeof lifeHome.table,
  confirm: (
    scope: typeof homeMealScope,
    inventory: unknown,
    clock: unknown,
    approved: Quote,
  ) =>
    | ReturnType<typeof confirmHomeCare>
    | ReturnType<typeof confirmLifeHomeCleaning>,
): Promise<LifeClockWrite> {
  if (
    scope.destination !== "china" ||
    scope.world !== lifeHome.world ||
    !input?.quote ||
    !Number.isSafeInteger(input.sceneEpoch) ||
    input.sceneEpoch < 0
  )
    return { state: "invalid" };
  const clockKey = lifeClockStorageKey(scope);
  if (!locks || !clockKey) return { state: "unavailable" };
  const walletKey = route(scope);
  const approved = { ...input.quote };
  const { sceneEpoch, getPresence } = input;
  try {
    return await locks.request(clockKey, () =>
      locks.request(walletKey, (): LifeClockWrite => {
        const clock = loadLifeClock(homeMealScope, storage);
        const wallet = read(walletKey, storage);
        if (clock.state === "unavailable" || wallet.state === "unavailable")
          return { state: "unavailable" };
        if (clock.state === "invalid" || wallet.state === "invalid")
          return { state: "invalid" };
        if (
          clock.state !== "saved" ||
          wallet.state !== "saved" ||
          !canReachHomeMeal({ target }, sceneEpoch, getPresence())
        )
          return { state: "changed" };
        const result = confirm(
          homeMealScope,
          wallet.inventory,
          clock.clock,
          approved,
        );
        if (!result.ok) return { state: "changed" };
        storage.setItem(
          clockKey,
          JSON.stringify({
            version: 1,
            destination: "china",
            clock: result.clock,
          }),
        );
        return { state: "saved", clock: result.clock };
      }),
    );
  } catch {
    return { state: "unavailable" };
  }
}

/** Persist a no-cost repair only at the live apartment sofa. */
export async function writeLifeHomeSofaRepair(
  scope: Scope,
  input: TimedInput<HomeSofaRepairQuote>,
  storage: StorageIO,
  locks: Locks | undefined,
): Promise<LifeWalletWrite> {
  if (
    scope.destination !== "china" ||
    scope.world !== lifeHome.world ||
    !input?.quote ||
    !Number.isSafeInteger(input.sceneEpoch) ||
    input.sceneEpoch < 0
  )
    return { state: "invalid" };
  const clockKey = lifeClockStorageKey(scope);
  if (!clockKey || !locks) return { state: "unavailable" };
  const key = route(scope);
  const approval = { ...input.quote };
  const { sceneEpoch, getPresence } = input;
  try {
    return await locks.request(clockKey, () =>
      locks.request(key, (): LifeWalletWrite => {
        const time = loadLifeClock(homeMealScope, storage);
        const current = read(key, storage);
        if (current.state !== "saved") return current;
        if (time.state === "unavailable" || time.state === "invalid")
          return { state: time.state };
        if (
          time.state !== "saved" ||
          !canReachHomeMeal(
            { target: homeSofaRepair.target },
            sceneEpoch,
            getPresence(),
          )
        )
          return { state: "changed" };
        const result = confirmHomeSofaRepair(
          homeMealScope,
          current.inventory,
          time.clock,
          approval,
        );
        if (!result.ok)
          return { state: result.reason === "invalid" ? "invalid" : "changed" };
        if (!result.applied) return current;
        return persistLifeWallet(key, storage, result.state);
      }),
    );
  } catch {
    return { state: "unavailable" };
  }
}

type DecorInput = Readonly<{
  command: Parameters<typeof transactHomePlant>[4];
  sceneEpoch: number;
  getPresence: () => LifeHomeMealPresence | undefined;
}>;

/** Save a hosted apartment's decoration from a visibly reached rental desk. */
export async function writeLifeHomePlant(
  scope: Scope,
  input: DecorInput,
  storage: StorageIO,
  locks: Locks | undefined,
): Promise<LifeWalletWrite> {
  if (
    scope.destination !== "china" ||
    scope.world !== lifeHome.world ||
    !input?.command ||
    !Number.isSafeInteger(input.sceneEpoch) ||
    input.sceneEpoch < 0
  )
    return { state: "invalid" };
  const clockKey = lifeClockStorageKey(scope);
  if (!clockKey || !locks) return { state: "unavailable" };
  const key = route(scope);
  const command = { ...input.command };
  const { sceneEpoch, getPresence } = input;
  try {
    return await locks.request(clockKey, () =>
      locks.request(key, (): LifeWalletWrite => {
        const clock = loadLifeClock(homeMealScope, storage);
        const current = read(key, storage);
        if (current.state !== "saved") return current;
        if (clock.state === "unavailable" || clock.state === "invalid")
          return { state: clock.state };
        if (
          clock.state !== "saved" ||
          !canReachHomeMeal(
            { target: lifeHome.leaseDesk },
            sceneEpoch,
            getPresence(),
          )
        )
          return { state: "changed" };
        const base = lifeWorldById("china", lifeHome.world);
        if (!base) return { state: "invalid" };
        const result = transactHomePlant(
          homeMealScope,
          current.inventory,
          clock.clock,
          lifeApartmentLayout(base, true, true),
          command,
        );
        if (!result.ok) {
          if (result.reason === "changed" || result.reason === "invalid")
            return { state: result.reason };
          return { state: "rejected", reason: result.reason };
        }
        if (!result.applied) return current;
        return persistLifeWallet(key, storage, result.state);
      }),
    );
  } catch {
    return { state: "unavailable" };
  }
}

// Call only while holding the canonical Life wallet lock. Reads and replays do not
// pass through here: an older over-cap save stays readable and is never trimmed.
function persistLifeWallet(
  key: string,
  storage: StorageIO,
  inventory: InventoryState,
): LifeWalletWrite {
  const mealReserveSlots = lifeHomeMealReservedEntries(
    homeMealScope,
    inventory,
  );
  if (mealReserveSlots === undefined) return { state: "invalid" };
  const reserve = checkLifeSavingsReserve(inventory, mealReserveSlots);
  if (!reserve.ok)
    return reserve.reason === "invalid"
      ? { state: "invalid" }
      : { state: "rejected", reason: "capacity" };
  storage.setItem(
    key,
    JSON.stringify({ version: 1, destination: "china", inventory }),
  );
  return saved(inventory);
}

/** The dining writer holds the visit lock before entering the canonical Life wallet lock. */
export async function writeLifeDiningDebit(
  scope: Scope,
  visit: LifeRestaurantVisit,
  authorized: () => boolean,
  storage: StorageIO,
  locks: Locks | undefined,
): Promise<LifeWalletWrite> {
  if (
    scope.destination !== "china" ||
    scope.world !== "restaurant" ||
    visit.meal.phase !== "bill"
  )
    return { state: "invalid" };
  return writeLifeVenueDebit(
    scope,
    (inventory) =>
      inspectLifeRestaurantSettlement(
        lifeRestaurantDiningScope,
        visit,
        inventory,
      ),
    authorized,
    storage,
    locks,
  );
}

export async function writeLifeCafeDebit(
  scope: Scope,
  visit: LifeCafeVisit,
  authorized: () => boolean,
  storage: StorageIO,
  locks: Locks | undefined,
): Promise<LifeWalletWrite> {
  if (
    scope.destination !== "china" ||
    scope.world !== lifeCafeScope.world ||
    visit.phase !== "bill"
  )
    return { state: "invalid" };
  return writeLifeVenueDebit(
    scope,
    (inventory) => inspectLifeCafeSettlement(lifeCafeScope, visit, inventory),
    authorized,
    storage,
    locks,
  );
}

export async function writeLifeBistroDebit(
  scope: Scope,
  visit: LifeBistroVisit,
  authorized: () => boolean,
  storage: StorageIO,
  locks: Locks | undefined,
): Promise<LifeWalletWrite> {
  if (
    scope.destination !== "china" ||
    scope.world !== lifeBistroScope.world ||
    visit.phase !== "bill"
  )
    return { state: "invalid" };
  return writeLifeVenueDebit(
    scope,
    (inventory) =>
      inspectLifeBistroSettlement(lifeBistroScope, visit, inventory),
    authorized,
    storage,
    locks,
  );
}

async function writeLifeVenueDebit(
  scope: Scope,
  inspect: (
    inventory: InventoryState,
  ) =>
    | ReturnType<typeof inspectLifeCafeSettlement>
    | ReturnType<typeof inspectLifeBistroSettlement>
    | ReturnType<typeof inspectLifeRestaurantSettlement>,
  authorized: () => boolean,
  storage: StorageIO,
  locks: Locks | undefined,
): Promise<LifeWalletWrite> {
  if (!locks) return { state: "unavailable" };
  const key = route(scope);
  try {
    return await locks.request(key, (): LifeWalletWrite => {
      if (!authorized()) return { state: "changed" };
      const current = read(key, storage);
      if (current.state !== "saved") return current;
      const settlement = inspect(current.inventory);
      if (settlement.state === "recoverable") return current;
      if (settlement.state !== "due") return { state: "invalid" };
      const next = postLifeWalletEntry("china", current.inventory, {
        kind: "expense",
        expenseId: settlement.terms.expenseId,
        amountFen: settlement.terms.amountFen,
      });
      if (!next.ok) return { state: "rejected", reason: next.reason };
      return persistLifeWallet(key, storage, next.state);
    });
  } catch {
    return { state: "unavailable" };
  }
}
