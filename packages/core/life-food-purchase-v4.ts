// Reuse the atomic purchase engine without widening historical quote parsers.
export {
  confirmLifeFoodPurchaseV4,
  readLifeFoodReceiptV4,
  type LifeFoodReceiptV4,
  type LifeFoodPurchaseV4Result,
} from "./life-food-purchase-v2.ts";
