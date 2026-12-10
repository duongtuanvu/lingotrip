/** Versioned Life market quote contract. This module never grants or spends. */
export const lifeFoodCatalog = Object.freeze({
  banana: Object.freeze({
    item: "banana",
    seller: "sun",
    merchant: "npc:market:sun",
    shelf: "fruit-crate",
    vocabulary: "dining-banana",
    noun: "chuối",
    unit: "quả",
    // Authored in-game price; not an external market price.
    unitFen: 200,
  }),
} as const);

type Food = (typeof lifeFoodCatalog)[keyof typeof lifeFoodCatalog];
export type LifeFoodBasketLine = Readonly<
  Pick<Food, "item" | "unit" | "unitFen"> & {
    quantity: number;
    lineFen: number;
  }
>;
export type LifeFoodBasketQuote = Readonly<{
  version: 1;
  orderId: string;
  expectedRevision: number;
  merchant: Food["merchant"];
  lines: readonly LifeFoodBasketLine[];
  totalFen: number;
}>;

const offer = lifeFoodCatalog.banana;
const maxInventoryRevision = 4095;
const maxItemQuantity = 999;
const canonicalId = /^j01-food-v1-r(0|[1-9][0-9]{0,3})-b([1-9][0-9]{0,2})$/u;
const quoteKeys = [
  "version",
  "orderId",
  "expectedRevision",
  "merchant",
  "lines",
  "totalFen",
] as const;
const lineKeys = ["item", "quantity", "unit", "unitFen", "lineFen"] as const;

function plain(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object") return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === null || prototype === Object.prototype;
}

function exactKeys(
  value: unknown,
  fields: readonly string[],
): value is Record<string, unknown> {
  return (
    plain(value) &&
    Reflect.ownKeys(value).length === fields.length &&
    fields.every((key) => {
      const property = Object.getOwnPropertyDescriptor(value, key);
      return property?.enumerable === true && Object.hasOwn(property, "value");
    })
  );
}

function isLifeChinaMarket(context: unknown) {
  if (!plain(context)) return false;
  return (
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

// A basket in v1 holds exactly one catalog line. We can add new SKUs and a
// canonical sort order in a new version without changing a v1 receipt's price.
function oneLine(value: unknown): value is readonly [unknown] {
  if (!Array.isArray(value) || value.length !== 1) return false;
  const element = Object.getOwnPropertyDescriptor(value, "0");
  return (
    Reflect.ownKeys(value).length === 2 &&
    element?.enumerable === true &&
    Object.hasOwn(element, "value")
  );
}

export function quoteLifeFoodBasket(
  context: unknown,
  expectedRevision: unknown,
  items: unknown,
): LifeFoodBasketQuote | undefined {
  if (
    !isLifeChinaMarket(context) ||
    !whole(expectedRevision, 0, maxInventoryRevision) ||
    !oneLine(items)
  )
    return;
  const item = items[0];
  if (
    !exactKeys(item, ["item", "quantity"]) ||
    item.item !== offer.item ||
    !whole(item.quantity, 1, maxItemQuantity)
  )
    return;
  const { quantity } = item;
  const totalFen = quantity * offer.unitFen;
  const line: LifeFoodBasketLine = Object.freeze({
    item: offer.item,
    quantity,
    unit: offer.unit,
    unitFen: offer.unitFen,
    lineFen: totalFen,
  });
  return Object.freeze({
    version: 1,
    orderId: `j01-food-v1-r${expectedRevision}-b${quantity}`,
    expectedRevision,
    merchant: offer.merchant,
    lines: Object.freeze([line]),
    totalFen,
  });
}

/** Decode v1 order identity and reconstruct its original immutable terms.
 * This is not evidence of payment: actual receipt verification must require
 * the matching debit in the Life inventory journal.
 */
export function decodeLifeFoodBasketOrderId(
  context: unknown,
  id: unknown,
): LifeFoodBasketQuote | undefined {
  if (typeof id !== "string" || id.length > 64) return;
  const match = canonicalId.exec(id);
  if (!match || match[0] !== id) return;
  return quoteLifeFoodBasket(context, Number(match[1]), [
    { item: offer.item, quantity: Number(match[2]) },
  ]);
}

/** Accept only quotes that exactly match canonical, independently recomputed terms. */
export function parseLifeFoodBasketQuote(
  context: unknown,
  input: unknown,
): LifeFoodBasketQuote | undefined {
  if (!exactKeys(input, quoteKeys) || !oneLine(input.lines)) return;
  const line = input.lines[0];
  if (!exactKeys(line, lineKeys)) return;
  const quote = decodeLifeFoodBasketOrderId(context, input.orderId);
  const truth = quote?.lines[0];
  if (
    !quote ||
    !truth ||
    input.version !== quote.version ||
    !Object.is(input.expectedRevision, quote.expectedRevision) ||
    input.merchant !== quote.merchant ||
    input.totalFen !== quote.totalFen ||
    line.item !== truth.item ||
    line.quantity !== truth.quantity ||
    line.unit !== truth.unit ||
    line.unitFen !== truth.unitFen ||
    line.lineFen !== truth.lineFen
  )
    return;
  return quote;
}
