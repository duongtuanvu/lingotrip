import {
  inspectInventory,
  type InventoryState,
} from "../../../packages/core/inventory.ts";

export const marketAppleOffer = Object.freeze({
  npc: "sun",
  owner: "npc:market:sun",
  item: "apple",
  startingStock: 8,
  unitFen: 200,
  stockAction: "market-apple-stock",
} as const);

export const marketAppleDelivery = Object.freeze({
  world: "hutong",
  npcId: "chen",
  owner: "npc:hutong:chen",
  itemId: "apple",
  count: 2,
  actionId: "market-hutong-apple-delivery",
} as const);

export function marketAppleStock(stock: InventoryState) {
  if (!stock.applied.includes(marketAppleOffer.stockAction))
    return marketAppleOffer.startingStock;
  const offer = inspectInventory(stock, marketAppleOffer.owner).find(
    ({ line }) => line.item === marketAppleOffer.item,
  )?.line;
  return offer?.kind === "stack" ? offer.count : 0;
}
