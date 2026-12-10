import { quoteLifeFoodBasket } from "./life-food-basket.ts";
import {
  quoteLifeFoodBasketV2,
  type LifeFoodBasketV2Line,
} from "./life-food-basket-v2.ts";
import { lifeFoodGarlic } from "./life-food-garlic.ts";

type GarlicLine = Readonly<
  Pick<typeof lifeFoodGarlic, "item" | "unit" | "unitFen" | "gramsPerUnit"> & {
    quantity: number;
    lineFen: number;
    weightGrams: number;
  }
>;
export type LifeFoodBasketV3Line = LifeFoodBasketV2Line | GarlicLine;
export type LifeFoodBasketV3Quote = Readonly<{
  version: 3;
  orderId: string;
  expectedRevision: number;
  merchant: typeof lifeFoodGarlic.merchant;
  lines: readonly LifeFoodBasketV3Line[];
  totalFen: number;
  totalWeightGrams: number;
}>;

// Garlic is required here so older-only combinations continue to use v1/v2.
const grammar =
  /^j01-food-v3-r(0|[1-9][0-9]{0,3})(?:-b([1-9][0-9]{0,2}))?(?:-t([1-9][0-9]{0,2}))?(?:-g([1-9][0-9]{0,2}))?-a([1-9][0-9]{0,2})$/u;
const skus = ["banana", "tomato", "rice", "garlic"] as const;
const bananaGrams = 120;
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
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === null || proto === Object.prototype;
}
function own(value: object, key: PropertyKey) {
  const d = Object.getOwnPropertyDescriptor(value, key);
  return d?.enumerable === true && Object.hasOwn(d, "value");
}
function exact(
  value: unknown,
  keys: readonly string[],
): value is Record<string, unknown> {
  return (
    plain(value) &&
    Reflect.ownKeys(value).length === keys.length &&
    keys.every((key) => own(value, key))
  );
}
function dense(value: unknown): value is readonly unknown[] {
  return (
    Array.isArray(value) &&
    Object.getPrototypeOf(value) === Array.prototype &&
    value.length >= 1 &&
    value.length <= skus.length &&
    Reflect.ownKeys(value).length === value.length + 1 &&
    Array.from({ length: value.length }, (_, i) => own(value, i)).every(Boolean)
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
function allowed(context: unknown) {
  return (
    plain(context) &&
    Object.getOwnPropertyDescriptor(context, "mode")?.value === "life" &&
    Object.getOwnPropertyDescriptor(context, "destination")?.value ===
      "china" &&
    Object.getOwnPropertyDescriptor(context, "world")?.value === "market"
  );
}

export function quoteLifeFoodBasketV3(
  context: unknown,
  expectedRevision: unknown,
  items: unknown,
): LifeFoodBasketV3Quote | undefined {
  if (!allowed(context) || !whole(expectedRevision, 0, 4095) || !dense(items))
    return;
  const quantities = new Map<string, number>();
  for (const line of items) {
    if (
      !exact(line, ["item", "quantity"]) ||
      typeof line.item !== "string" ||
      !skus.some((item) => item === line.item) ||
      !whole(line.quantity, 1, 999) ||
      quantities.has(line.item)
    )
      return;
    quantities.set(line.item, line.quantity);
  }
  const quantity = quantities.get("garlic");
  if (quantity === undefined) return;
  const older = skus.flatMap((item) => {
    const count = quantities.get(item);
    return item !== "garlic" && count !== undefined
      ? [{ item, quantity: count }]
      : [];
  });
  let suffix = "";
  let prior: readonly LifeFoodBasketV2Line[] = [];
  if (older.length === 1 && older[0]?.item === "banana") {
    const base = quoteLifeFoodBasket(context, expectedRevision, older)
      ?.lines[0];
    if (!base) return;
    suffix = "-b" + base.quantity;
    prior = [
      Object.freeze({
        ...base,
        gramsPerUnit: bananaGrams,
        weightGrams: bananaGrams * base.quantity,
      }),
    ];
  } else if (older.length > 0) {
    const v2 = quoteLifeFoodBasketV2(context, expectedRevision, older);
    if (!v2) return;
    suffix = v2.orderId.slice(("j01-food-v2-r" + expectedRevision).length);
    prior = v2.lines;
  }
  const { item, unit, unitFen, gramsPerUnit, merchant } = lifeFoodGarlic;
  const garlic = Object.freeze({
    item,
    quantity,
    unit,
    unitFen,
    gramsPerUnit,
    lineFen: unitFen * quantity,
    weightGrams: gramsPerUnit * quantity,
  });
  const lines = Object.freeze([...prior, garlic]);
  return Object.freeze({
    version: 3,
    orderId: "j01-food-v3-r" + expectedRevision + suffix + "-a" + quantity,
    expectedRevision,
    merchant,
    lines,
    totalFen: lines.reduce((n, l) => n + l.lineFen, 0),
    totalWeightGrams: lines.reduce((n, l) => n + l.weightGrams, 0),
  });
}

export function decodeLifeFoodBasketV3OrderId(context: unknown, id: unknown) {
  if (typeof id !== "string" || id.length > 64) return;
  const parts = grammar.exec(id);
  if (!parts || parts[0] !== id) return;
  const items = skus.flatMap((item, i) =>
    parts[i + 2] === undefined
      ? []
      : [{ item, quantity: Number(parts[i + 2]) }],
  );
  const quote = quoteLifeFoodBasketV3(context, Number(parts[1]), items);
  return quote?.orderId === id ? quote : undefined;
}

export function parseLifeFoodBasketV3Quote(context: unknown, input: unknown) {
  if (!exact(input, quoteKeys) || !dense(input.lines)) return;
  const quote = decodeLifeFoodBasketV3OrderId(context, input.orderId);
  if (
    !quote ||
    quoteKeys.some(
      (key) => key !== "lines" && !Object.is(input[key], quote[key]),
    ) ||
    input.lines.length !== quote.lines.length
  )
    return;
  for (const [index, line] of quote.lines.entries()) {
    const given = input.lines[index];
    if (
      !exact(given, lineKeys) ||
      lineKeys.some((key) => !Object.is(given[key], line[key]))
    )
      return;
  }
  return quote;
}
