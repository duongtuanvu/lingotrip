import {
  readInventory,
  transactInventory,
  type InventoryState,
} from "./inventory.ts";
import {
  decodeLifeClock,
  readLifeCalendar,
  type LifeClock,
} from "./life-clock.ts";

export const LIFE_WEEKLY_SAVINGS_FEN = 500;
const reserved = /^life-savings(?:-|$)/u;
const savingsId = /^life-savings-(deposit|return)-w([1-9][0-9]*)$/u;

export function isReservedLifeSavingsId(id: string): boolean {
  return reserved.test(id);
}

export function lifeSavingsJournalKind(
  id: string,
): "deposit" | "return" | undefined {
  const match = savingsId.exec(id);
  if (!match || !Number.isSafeInteger(Number(match[2]))) return;
  return match[1] === "deposit" ? "deposit" : "return";
}

/** Classify one journal row for cashflow display, not for authorization. */
export function isLifeSavingsTransfer(
  row: InventoryState["wallet"][number],
): boolean {
  const kind = lifeSavingsJournalKind(row.id);
  return Boolean(
    kind &&
      row.deltaFen ===
        (kind === "deposit"
          ? -LIFE_WEEKLY_SAVINGS_FEN
          : LIFE_WEEKLY_SAVINGS_FEN),
  );
}

export type LifeSavingsAction =
  | Readonly<{ type: "deposit" }>
  | Readonly<{ type: "return"; originWeek: number }>;

export type LifeSavingsQuote = Readonly<{
  type: LifeSavingsAction["type"];
  week: number;
  originWeek: number;
  id: string;
  amountFen: number;
  expectedSpendableFen: number;
  expectedSavingsFen: number;
  expectedAppliedCount: number;
  expectedRevision: string;
}>;

type Failure = Readonly<{
  ok: false;
  reason:
    | "invalid"
    | "unavailable"
    | "already-deposited"
    | "insufficient-funds"
    | "changed"
    | "capacity";
}>;
const fail = (reason: Failure["reason"]): Failure => ({ ok: false, reason });

function fold(inventory: InventoryState, clock: LifeClock) {
  const ledger = readInventory(inventory, "beijing");
  const time = decodeLifeClock(clock);
  if (!ledger || !time) return;
  const { week } = readLifeCalendar(time);
  const deposits = new Set<number>();
  const open = new Set<number>();
  const rows = new Set<string>();
  let lastDepositWeek = 0;
  for (const row of ledger.wallet) {
    if (!isReservedLifeSavingsId(row.id)) continue;
    const match = savingsId.exec(row.id);
    const origin = Number(match?.[2]);
    if (!match || !Number.isSafeInteger(origin) || origin > week) return;
    rows.add(row.id);
    if (match[1] === "deposit") {
      if (
        row.deltaFen !== -LIFE_WEEKLY_SAVINGS_FEN ||
        origin <= lastDepositWeek
      )
        return;
      lastDepositWeek = origin;
      deposits.add(origin);
      open.add(origin);
    } else {
      if (row.deltaFen !== LIFE_WEEKLY_SAVINGS_FEN || !open.delete(origin))
        return;
    }
  }
  if (ledger.applied.some((id) => isReservedLifeSavingsId(id) && !rows.has(id)))
    return;
  return {
    ledger,
    week,
    spendableFen: ledger.fen,
    savingsFen: open.size * LIFE_WEEKLY_SAVINGS_FEN,
    depositedThisWeek: deposits.has(week),
    openWeeks: [...open],
  };
}

export function readLifeSavings(inventory: InventoryState, clock: LifeClock) {
  const current = fold(inventory, clock);
  if (!current) return { state: "invalid" } as const;
  const { week, spendableFen, savingsFen, depositedThisWeek, openWeeks } =
    current;
  return {
    state: "ready",
    week,
    spendableFen,
    savingsFen,
    depositedThisWeek,
    openWeeks,
  } as const;
}

export function quoteLifeSavings(
  inventory: InventoryState,
  clock: LifeClock,
  action: LifeSavingsAction,
): Failure | Readonly<{ ok: true; quote: LifeSavingsQuote }> {
  const current = fold(inventory, clock);
  if (!current || (action?.type !== "deposit" && action?.type !== "return"))
    return fail("invalid");
  const {
    ledger,
    week,
    spendableFen,
    savingsFen,
    depositedThisWeek,
    openWeeks,
  } = current;
  const originWeek = action.type === "deposit" ? week : action.originWeek;
  if (!Number.isSafeInteger(originWeek) || originWeek <= 0 || originWeek > week)
    return fail("invalid");
  if (action.type === "deposit") {
    if (depositedThisWeek) return fail("already-deposited");
    if (spendableFen < LIFE_WEEKLY_SAVINGS_FEN)
      return fail("insufficient-funds");
  } else if (!openWeeks.includes(originWeek)) return fail("unavailable");
  const id = `life-savings-${action.type}-w${originWeek}`;
  return {
    ok: true,
    quote: {
      type: action.type,
      week,
      originWeek,
      id,
      amountFen: LIFE_WEEKLY_SAVINGS_FEN,
      expectedSpendableFen: spendableFen,
      expectedSavingsFen: savingsFen,
      expectedAppliedCount: ledger.applied.length,
      // Exact snapshot comparison: a different valid ledger of the same length
      // and balance must still invalidate the quote, without storing a revision.
      expectedRevision: JSON.stringify(ledger),
    },
  };
}

export function applyLifeSavings(
  inventory: InventoryState,
  clock: LifeClock,
  quote: LifeSavingsQuote,
): Failure | Readonly<{ ok: true; state: InventoryState }> {
  if (quote?.type !== "deposit" && quote?.type !== "return")
    return fail("invalid");
  const current = quoteLifeSavings(inventory, clock, quote);
  if (!current.ok)
    return current.reason === "invalid" ? current : fail("changed");
  if (
    current.quote.week !== quote.week ||
    current.quote.originWeek !== quote.originWeek ||
    current.quote.id !== quote.id ||
    current.quote.amountFen !== quote.amountFen ||
    current.quote.expectedSpendableFen !== quote.expectedSpendableFen ||
    current.quote.expectedSavingsFen !== quote.expectedSavingsFen ||
    current.quote.expectedAppliedCount !== quote.expectedAppliedCount ||
    current.quote.expectedRevision !== quote.expectedRevision
  )
    return fail("changed");

  const next = transactInventory(inventory, {
    id: quote.id,
    type: quote.type === "deposit" ? "debit" : "credit",
    fen: quote.amountFen,
  });
  if (!next.ok)
    return fail(
      next.reason === "capacity" || next.reason === "balance"
        ? "capacity"
        : "invalid",
    );
  const after = readLifeSavings(next.state, clock);
  if (
    after.state !== "ready" ||
    after.spendableFen + after.savingsFen !==
      quote.expectedSpendableFen + quote.expectedSavingsFen
  )
    return fail("invalid");
  return next;
}
