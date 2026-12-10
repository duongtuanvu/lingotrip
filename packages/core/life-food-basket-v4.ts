import { quoteLifeFoodBasket } from "./life-food-basket.ts";
import { quoteLifeFoodBasketV2 } from "./life-food-basket-v2.ts";
import {
  quoteLifeFoodBasketV3,
  type LifeFoodBasketV3Line,
} from "./life-food-basket-v3.ts";

/** Fictional shop terms frozen for v4. Never rewrite historical prices. */
export const lifeFoodFreshOffers = Object.freeze({
  egg: Object.freeze({
    item: "egg",
    shelf: "market-egg-tray",
    label: "Trứng gà",
    unit: "quả",
    unitFen: 100,
    gramsPerUnit: 55,
    weightPolicy: "simulated-piece",
    seller: "sun",
    merchant: "npc:market:sun",
  }),
  "chicken-pack": Object.freeze({
    item: "chicken-pack",
    shelf: "market-meat-case",
    label: "Khay thịt gà đóng kín",
    unit: "khay",
    unitFen: 1200,
    gramsPerUnit: 300,
    weightPolicy: "fixed-pack-net-mass",
    seller: "sun",
    merchant: "npc:market:sun",
  }),
} as const);

type FreshOffer =
  (typeof lifeFoodFreshOffers)[keyof typeof lifeFoodFreshOffers];
type FreshLine = Readonly<
  Pick<FreshOffer, "item" | "unit" | "unitFen" | "gramsPerUnit"> & {
    quantity: number;
    lineFen: number;
    weightGrams: number;
  }
>;
export type LifeFoodBasketV4Line = LifeFoodBasketV3Line | FreshLine;
export type LifeFoodBasketV4Quote = Readonly<{
  version: 4;
  orderId: string;
  expectedRevision: number;
  merchant: FreshOffer["merchant"];
  lines: readonly LifeFoodBasketV4Line[];
  totalFen: number;
  totalWeightGrams: number;
}>;

// v4 is used only when at least one of the new products appears.
const grammar =
  /^j01-food-v4-r(0|[1-9][0-9]{0,3})(?:-b([1-9][0-9]{0,2}))?(?:-t([1-9][0-9]{0,2}))?(?:-g([1-9][0-9]{0,2}))?(?:-a([1-9][0-9]{0,2}))?(?:-e([1-9][0-9]{0,2}))?(?:-c([1-9][0-9]{0,2}))?$/u;
const olderSkus = ["banana", "tomato", "rice", "garlic"] as const;
const freshSkus = ["egg", "chicken-pack"] as const;
const skus = [...olderSkus, ...freshSkus] as const;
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
function ownEnumerableData(value: object, key: PropertyKey) {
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
    keys.every((key) => ownEnumerableData(value, key))
  );
}
function dense(value: unknown): value is readonly unknown[] {
  return (
    Array.isArray(value) &&
    Object.getPrototypeOf(value) === Array.prototype &&
    value.length >= 1 &&
    value.length <= skus.length &&
    Reflect.ownKeys(value).length === value.length + 1 &&
    Array.from({ length: value.length }, (_, i) =>
      ownEnumerableData(value, i),
    ).every(Boolean)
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

function legacyTerms(
  context: unknown,
  revision: number,
  draft: readonly { item: (typeof olderSkus)[number]; quantity: number }[],
): { suffix: string; lines: readonly LifeFoodBasketV3Line[] } | undefined {
  if (!draft.length) return { suffix: "", lines: [] };

  if (draft.some(({ item }) => item === "garlic")) {
    const v3 = quoteLifeFoodBasketV3(context, revision, draft);
    return (
      v3 && {
        suffix: v3.orderId.slice(("j01-food-v3-r" + revision).length),
        lines: v3.lines,
      }
    );
  }
  if (draft.length === 1 && draft[0]?.item === "banana") {
    const banana = quoteLifeFoodBasket(context, revision, draft)?.lines[0];
    return (
      banana && {
        suffix: "-b" + banana.quantity,
        lines: [
          Object.freeze({
            ...banana,
            gramsPerUnit: 120,
            weightGrams: 120 * banana.quantity,
          }),
        ],
      }
    );
  }
  const v2 = quoteLifeFoodBasketV2(context, revision, draft);
  return (
    v2 && {
      suffix: v2.orderId.slice(("j01-food-v2-r" + revision).length),
      lines: v2.lines,
    }
  );
}

export function quoteLifeFoodBasketV4(
  context: unknown,
  expectedRevision: unknown,
  items: unknown,
): LifeFoodBasketV4Quote | undefined {
  if (!allowed(context) || !whole(expectedRevision, 0, 4095) || !dense(items))
    return;

  const counts = new Map<string, number>();
  for (const row of items) {
    if (
      !exact(row, ["item", "quantity"]) ||
      typeof row.item !== "string" ||
      !skus.some((item) => item === row.item) ||
      !whole(row.quantity, 1, 999) ||
      counts.has(row.item)
    )
      return;
    counts.set(row.item, row.quantity);
  }
  if (!freshSkus.some((item) => counts.has(item))) return;

  const older = olderSkus.flatMap((item) => {
    const quantity = counts.get(item);
    return quantity === undefined ? [] : [{ item, quantity }];
  });
  const base = legacyTerms(context, expectedRevision, older);
  if (!base) return;

  let suffix = base.suffix;
  const fresh = freshSkus.flatMap((id) => {
    const quantity = counts.get(id);
    if (quantity === undefined) return [];
    const { item, unit, unitFen, gramsPerUnit } = lifeFoodFreshOffers[id];
    suffix += (id === "egg" ? "-e" : "-c") + quantity;
    return [
      Object.freeze({
        item,
        quantity,
        unit,
        unitFen,
        gramsPerUnit,
        lineFen: unitFen * quantity,
        weightGrams: gramsPerUnit * quantity,
      }),
    ];
  });

  const lines = Object.freeze([...base.lines, ...fresh]);
  return Object.freeze({
    version: 4,
    orderId: "j01-food-v4-r" + expectedRevision + suffix,
    expectedRevision,
    merchant: lifeFoodFreshOffers.egg.merchant,
    lines,
    totalFen: lines.reduce((sum, line) => sum + line.lineFen, 0),
    totalWeightGrams: lines.reduce((sum, line) => sum + line.weightGrams, 0),
  });
}

export function decodeLifeFoodBasketV4OrderId(context: unknown, id: unknown) {
  if (typeof id !== "string" || id.length > 64) return;
  const parts = grammar.exec(id);
  if (!parts || parts[0] !== id) return;
  const items = skus.flatMap((item, index) =>
    parts[index + 2] === undefined
      ? []
      : [{ item, quantity: Number(parts[index + 2]) }],
  );
  const rebuilt = quoteLifeFoodBasketV4(context, Number(parts[1]), items);
  return rebuilt?.orderId === id ? rebuilt : undefined;
}

export function parseLifeFoodBasketV4Quote(context: unknown, input: unknown) {
  if (!exact(input, quoteKeys) || !dense(input.lines)) return;
  const truth = decodeLifeFoodBasketV4OrderId(context, input.orderId);
  if (
    !truth ||
    quoteKeys.some(
      (key) => key !== "lines" && !Object.is(input[key], truth[key]),
    ) ||
    input.lines.length !== truth.lines.length
  )
    return;
  for (const [i, line] of truth.lines.entries()) {
    const offered = input.lines[i];
    if (
      !exact(offered, lineKeys) ||
      lineKeys.some((key) => !Object.is(offered[key], line[key]))
    )
      return;
  }
  return truth;
}
