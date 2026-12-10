import { lifeFoodCatalog } from "./life-food-basket.ts";
import { lifeFoodMarketAdditions } from "./life-food-market-additions.ts";

/** These authored prices, physical units and tokens are versioned receipt
 * terms. Add a new version rather than changing the meaning of an old ID.
 */
const offers = Object.freeze({
  b: Object.freeze({ ...lifeFoodCatalog.banana, gramsPerUnit: 120 }),
  t: lifeFoodMarketAdditions.tomato,
  g: lifeFoodMarketAdditions.rice,
} as const);
const tokens = ["b", "t", "g"] as const;
type Token = (typeof tokens)[number];
const merchant = lifeFoodCatalog.banana.merchant;
const maxRevision = 4095;
const maxQuantity = 999;
const orderPattern =
  /^j01-food-v2-r(0|[1-9][0-9]{0,3})(?:-b([1-9][0-9]{0,2}))?(?:-t([1-9][0-9]{0,2}))?(?:-g([1-9][0-9]{0,2}))?$/u;

type Food = (typeof offers)[Token];
export type LifeFoodBasketV2Line = Readonly<
  Pick<Food, "item" | "unit" | "unitFen" | "gramsPerUnit"> & {
    quantity: number;
    lineFen: number;
    weightGrams: number;
  }
>;
export type LifeFoodBasketV2Quote = Readonly<{
  version: 2;
  orderId: string;
  expectedRevision: number;
  merchant: Food["merchant"];
  lines: readonly LifeFoodBasketV2Line[];
  totalFen: number;
  totalWeightGrams: number;
}>;

const draftKeys = ["item", "quantity"] as const;
const quoteKeys = [
  "version",
  "orderId",
  "expectedRevision",
  "merchant",
  "lines",
  "totalFen",
  "totalWeightGrams",
] as const;
const lineKeys = [
  "item",
  "quantity",
  "unit",
  "unitFen",
  "lineFen",
  "gramsPerUnit",
  "weightGrams",
] as const;

function plain(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object") return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === null || prototype === Object.prototype;
}

function ownData(value: object, key: PropertyKey) {
  const descriptor = Object.getOwnPropertyDescriptor(value, key);
  return descriptor?.enumerable === true && Object.hasOwn(descriptor, "value");
}

function exact(
  value: unknown,
  fields: readonly string[],
): value is Record<string, unknown> {
  return (
    plain(value) &&
    Reflect.ownKeys(value).length === fields.length &&
    fields.every((key) => ownData(value, key))
  );
}

function isLifeMarket(context: unknown) {
  return (
    plain(context) &&
    Object.getOwnPropertyDescriptor(context, "mode")?.value === "life" &&
    Object.getOwnPropertyDescriptor(context, "destination")?.value ===
      "china" &&
    Object.getOwnPropertyDescriptor(context, "world")?.value === "market"
  );
}

function whole(value: unknown, min: number, max: number): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    !Object.is(value, -0) &&
    value >= min &&
    value <= max
  );
}

/** Reject holes, hidden fields, accessors and inherited array behaviour. */
function dense(value: unknown): value is readonly unknown[] {
  return (
    Array.isArray(value) &&
    Object.getPrototypeOf(value) === Array.prototype &&
    value.length >= 1 &&
    value.length <= tokens.length &&
    Reflect.ownKeys(value).length === value.length + 1 &&
    Array.from({ length: value.length }, (_, i) => ownData(value, i)).every(
      Boolean,
    )
  );
}

function build(
  expectedRevision: number,
  quantities: ReadonlyMap<Token, number>,
): LifeFoodBasketV2Quote | undefined {
  // A sole banana selection is deliberately still a v1 order.
  if (!quantities.size || (quantities.size === 1 && quantities.has("b")))
    return;
  let orderId = `j01-food-v2-r${expectedRevision}`;
  const lines: LifeFoodBasketV2Line[] = [];
  let totalFen = 0;
  let totalWeightGrams = 0;
  for (const token of tokens) {
    const quantity = quantities.get(token);
    if (quantity === undefined) continue;
    const { item, unit, unitFen, gramsPerUnit } = offers[token];
    const lineFen = quantity * unitFen;
    const weightGrams = quantity * gramsPerUnit;
    totalFen += lineFen;
    totalWeightGrams += weightGrams;
    orderId += `-${token}${quantity}`;
    lines.push(
      Object.freeze({
        item,
        quantity,
        unit,
        unitFen,
        lineFen,
        gramsPerUnit,
        weightGrams,
      }),
    );
  }
  return Object.freeze({
    version: 2,
    orderId,
    expectedRevision,
    merchant,
    lines: Object.freeze(lines),
    totalFen,
    totalWeightGrams,
  });
}

/** Draft quote only. Selection order is normalized, duplicate SKUs are rejected. */
export function quoteLifeFoodBasketV2(
  context: unknown,
  expectedRevision: unknown,
  items: unknown,
): LifeFoodBasketV2Quote | undefined {
  if (
    !isLifeMarket(context) ||
    !whole(expectedRevision, 0, maxRevision) ||
    !dense(items)
  )
    return;
  const quantities = new Map<Token, number>();
  for (const candidate of items) {
    if (
      !exact(candidate, draftKeys) ||
      !whole(candidate.quantity, 1, maxQuantity)
    )
      return;
    const token = tokens.find(
      (letter) => offers[letter].item === candidate.item,
    );
    if (!token || quantities.has(token)) return;
    quantities.set(token, candidate.quantity);
  }
  return build(expectedRevision, quantities);
}

/** Canonical monetary/physical terms decoded from an ID are not a receipt. */
export function decodeLifeFoodBasketV2OrderId(
  context: unknown,
  id: unknown,
): LifeFoodBasketV2Quote | undefined {
  if (!isLifeMarket(context) || typeof id !== "string" || id.length > 64)
    return;
  const match = orderPattern.exec(id);
  if (!match || match[0] !== id) return;
  const revision = Number(match[1]);
  if (!whole(revision, 0, maxRevision)) return;
  const quantities = new Map<Token, number>();
  for (const [index, token] of tokens.entries()) {
    const count = match[index + 2];
    if (count !== undefined) quantities.set(token, Number(count));
  }
  const quote = build(revision, quantities);
  return quote?.orderId === id ? quote : undefined;
}

/** Stored or UI-supplied quotes must match a freshly decoded canonical quote. */
export function parseLifeFoodBasketV2Quote(
  context: unknown,
  input: unknown,
): LifeFoodBasketV2Quote | undefined {
  if (!exact(input, quoteKeys) || !dense(input.lines)) return;
  const quote = decodeLifeFoodBasketV2OrderId(context, input.orderId);
  if (
    !quote ||
    input.version !== quote.version ||
    !Object.is(input.expectedRevision, quote.expectedRevision) ||
    input.merchant !== quote.merchant ||
    input.totalFen !== quote.totalFen ||
    input.totalWeightGrams !== quote.totalWeightGrams ||
    input.lines.length !== quote.lines.length
  )
    return;
  for (const [index, canonical] of quote.lines.entries()) {
    const raw = input.lines[index];
    if (
      !exact(raw, lineKeys) ||
      lineKeys.some((key) => raw[key] !== canonical[key])
    )
      return;
  }
  return quote;
}
