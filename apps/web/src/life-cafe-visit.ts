import { readInventory } from "../../../packages/core/inventory.ts";
import {
  decodeLifeClock,
  readLifeCalendar,
} from "../../../packages/core/life-clock.ts";

export const lifeCafeScope = {
  mode: "life",
  destination: "china",
  world: "beijing-life-cafe",
} as const;
export const lifeCafeVisitStorageKey = "lingotrip:life:cafe-visit:v1:china";

export const lifeCafeEveningWindow = { opensAt: 1080, closesAt: 1260 } as const;

export const lifeCafeMenu = {
  unsweetenedCoffee: {
    vi: "Một ly cà phê không đường",
    orderZh: "我想要一杯不加糖的咖啡。",
    orderPinyin: "Wǒ xiǎng yào yì bēi bù jiā táng de kāfēi.",
    orderVi: "Tôi muốn một ly cà phê không thêm đường.",
    amountFen: 1200,
  },
  fruitJuice: {
    vi: "Một ly nước ép trái cây",
    orderZh: "请给我一杯果汁。",
    orderPinyin: "Qǐng gěi wǒ yì bēi guǒzhī.",
    orderVi: "Vui lòng cho tôi một ly nước ép trái cây.",
    amountFen: 900,
  },
  hotTea: {
    vi: "Một ly trà nóng",
    orderZh: "请给我一杯热茶。",
    orderPinyin: "Qǐng gěi wǒ yì bēi rè chá.",
    orderVi: "Vui lòng cho tôi một ly trà nóng.",
    amountFen: 800,
  },
  lemonade: {
    vi: "Một ly nước chanh",
    orderZh: "请给我一杯柠檬水。",
    orderPinyin: "Qǐng gěi wǒ yì bēi níngméng shuǐ.",
    orderVi: "Vui lòng cho tôi một ly nước chanh.",
    amountFen: 1000,
  },
} as const;

type Scope = Readonly<{ mode: unknown; destination: unknown; world: unknown }>;
type DrinkPhase = "ordered" | "picked-up" | "drunk" | "bill" | "paid";
type Identity = { readonly version: 1; readonly id: string };
export type LifeCafeDrinkId = keyof typeof lifeCafeMenu;
export type LifeCafeVisit =
  | (Identity & { readonly phase: "menu" })
  | (Identity & {
      readonly phase: DrinkPhase;
      readonly drinkId: LifeCafeDrinkId;
    });
export type LifeCafeVisitAction =
  | { type: "order"; drinkId: LifeCafeDrinkId }
  | { type: "pickup" | "drink" | "request-bill" };
export type LifeCafeBill = Readonly<{ billId: string; amountFen: number }>;
export type LifeCafeTerms = LifeCafeBill &
  Readonly<{
    expenseId: string;
    receiptId: string;
  }>;
export type LifeCafeSettlement =
  | { state: "not-billed" | "inconsistent" }
  | { state: "due"; terms: LifeCafeTerms }
  | {
      state: "recoverable" | "paid";
      terms: LifeCafeTerms;
      visit: LifeCafeVisit;
    };

const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;

function matches(scope: Scope | undefined) {
  return (
    scope?.mode === lifeCafeScope.mode &&
    scope.destination === lifeCafeScope.destination &&
    scope.world === lifeCafeScope.world
  );
}
function object(value: unknown): Record<string, unknown> | undefined {
  return !!value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}
function exactKeys(row: Record<string, unknown>, keys: readonly string[]) {
  return (
    Object.keys(row).length === keys.length &&
    keys.every((key) => Object.hasOwn(row, key))
  );
}
function knownDrink(value: unknown): value is LifeCafeDrinkId {
  return typeof value === "string" && Object.hasOwn(lifeCafeMenu, value);
}

export function isLifeCafeEveningDrink(
  id: unknown,
): id is "hotTea" | "lemonade" {
  return id === "hotTea" || id === "lemonade";
}

export function isLifeCafeEveningOpen(clock: unknown): boolean {
  const time = decodeLifeClock(clock);
  if (!time) return false;
  const { minuteOfDay } = readLifeCalendar(time);
  return (
    minuteOfDay >= lifeCafeEveningWindow.opensAt &&
    minuteOfDay < lifeCafeEveningWindow.closesAt
  );
}

/** Only authorize a new order; never reapply this rule to an in-flight drink or receipt. */
export function canOrderLifeCafeDrink(
  id: unknown,
  eveningPreview: unknown,
  clock: unknown,
): boolean {
  return (
    knownDrink(id) &&
    (!isLifeCafeEveningDrink(id) ||
      (eveningPreview === true && isLifeCafeEveningOpen(clock)))
  );
}

export function createLifeCafeVisit(
  scope: Scope,
  id: unknown,
): LifeCafeVisit | undefined {
  if (!matches(scope) || typeof id !== "string" || !uuid.test(id)) return;
  return { version: 1, id, phase: "menu" };
}

export function readLifeCafeVisit(
  scope: Scope,
  raw: unknown,
): LifeCafeVisit | undefined {
  const row = object(raw);
  if (
    !matches(scope) ||
    !row ||
    row.version !== 1 ||
    typeof row.id !== "string" ||
    !uuid.test(row.id)
  )
    return;
  const base = { version: 1 as const, id: row.id };
  if (row.phase === "menu")
    return exactKeys(row, ["version", "id", "phase"])
      ? { ...base, phase: "menu" }
      : undefined;
  if (
    (row.phase === "ordered" ||
      row.phase === "picked-up" ||
      row.phase === "drunk" ||
      row.phase === "bill" ||
      row.phase === "paid") &&
    knownDrink(row.drinkId) &&
    exactKeys(row, ["version", "id", "phase", "drinkId"])
  )
    return { ...base, phase: row.phase, drinkId: row.drinkId };
}

/** Ordering and picking up are separate; guest actions cannot change the Life wallet. */
export function advanceLifeCafeVisit(
  scope: Scope,
  raw: unknown,
  action: unknown,
): LifeCafeVisit | undefined {
  const visit = readLifeCafeVisit(scope, raw);
  const command = object(action);
  if (!visit || !command) return;
  if (command.type === "order")
    return visit.phase === "menu" &&
      exactKeys(command, ["type", "drinkId"]) &&
      knownDrink(command.drinkId)
      ? { ...visit, phase: "ordered", drinkId: command.drinkId }
      : undefined;
  if (!exactKeys(command, ["type"])) return;
  switch (command.type) {
    case "pickup":
      if (visit.phase === "ordered") return { ...visit, phase: "picked-up" };
      return;
    case "drink":
      if (visit.phase === "picked-up") return { ...visit, phase: "drunk" };
      return;
    case "request-bill":
      if (visit.phase === "drunk") return { ...visit, phase: "bill" };
      return;
    default:
      return;
  }
}

/** Amounts are read from the authored menu, never accepted from saved visits or UI commands. */
export function lifeCafeBill(
  scope: Scope,
  raw: unknown,
): LifeCafeBill | undefined {
  const visit = readLifeCafeVisit(scope, raw);
  if (!visit || (visit.phase !== "bill" && visit.phase !== "paid")) return;
  return {
    billId: `cafe-${visit.id}`,
    amountFen: lifeCafeMenu[visit.drinkId].amountFen,
  };
}

/**
 * Resolve paid status against the trusted Life wallet after validation. A
 * recoverable bill already has its one debit and must never charge again.
 */
export function inspectLifeCafeSettlement(
  scope: Scope,
  raw: unknown,
  inventory: unknown,
): LifeCafeSettlement {
  const visit = readLifeCafeVisit(scope, raw);
  const wallet = readInventory(inventory, "beijing");
  if (!visit || !wallet || wallet.openingFen !== 0)
    return { state: "inconsistent" };
  const expenseId = `cafe-${visit.id}`;
  const receiptId = `life-expense-${expenseId}`;
  const receipt = wallet.wallet.find(({ id }) => id === receiptId);
  if (visit.phase !== "bill" && visit.phase !== "paid")
    return {
      state: wallet.applied.includes(receiptId) ? "inconsistent" : "not-billed",
    };

  const amountFen = lifeCafeMenu[visit.drinkId].amountFen;
  const terms = { billId: expenseId, expenseId, receiptId, amountFen };
  if (!receipt)
    return visit.phase === "paid" || wallet.applied.includes(receiptId)
      ? { state: "inconsistent" }
      : { state: "due", terms };
  if (receipt.deltaFen !== -amountFen) return { state: "inconsistent" };
  return visit.phase === "paid"
    ? { state: "paid", terms, visit }
    : { state: "recoverable", terms, visit: { ...visit, phase: "paid" } };
}
