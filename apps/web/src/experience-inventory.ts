import {
  isRestaurantMealPaymentId,
  isRestaurantMealAmount,
} from "./restaurant-meal.ts";
import { browserSavePosition } from "./save.ts";
import {
  marketAppleDelivery,
  marketAppleOffer,
  marketAppleStock,
} from "./market-shop.ts";
import { marketBagOwnership } from "./market-bag-ownership.ts";
import { marketCollectable } from "./market-collectables.ts";
import { marketQuestRewardIds } from "./market-quest.ts";
import type { ExperienceId } from "../../../packages/core/experiences.ts";
import {
  inventoryFromProfile,
  readInventory,
  transactInventory,
  type InventoryState,
  type InventoryAction,
} from "../../../packages/core/inventory.ts";
import { marketHelperOwner } from "../../../packages/core/inventory-owners.ts";
import type { Profile } from "../../../packages/core/profile.ts";
import { readMarketStep, type MarketStep } from "./market-pilot.ts";

import {
  isAppleQuantity,
  marketOrderGrams,
  readAppleOrder,
  type AppleOrder,
} from "./market-order.ts";

type Store = Pick<Storage, "getItem" | "setItem">;
type Save = {
  version: 1;
  experience: ExperienceId;
  marketStep: MarketStep;
  stock: InventoryState;
  appleOrder?: AppleOrder;
};
const instanceId = "market-paper-bag";
const slot = "ground:market:paper-bag";
const steps = ["idle", "search", "return", "done"] as const;
const item = { kind: "instance", instanceId } as const;
const commands: Record<Exclude<MarketStep, "idle">, InventoryAction> = {
  search: {
    id: "market-reveal-paper-bag",
    type: "grant",
    line: { ...item, item: "paperBag", owner: slot },
  },
  return: {
    id: "market-pickup-paper-bag",
    type: "move",
    from: slot,
    to: "player",
    item,
  },
  done: {
    id: "market-return-paper-bag",
    type: "move",
    from: "player",
    to: marketHelperOwner,
    item,
  },
};
const record = (data: unknown): data is Record<string, unknown> =>
  !!data && typeof data === "object" && !Array.isArray(data);

export function readAdventureInventory(
  raw: unknown,
  experience: ExperienceId,
): Save | undefined {
  if (
    !record(raw) ||
    raw.version !== 1 ||
    raw.experience !== experience ||
    typeof raw.marketStep !== "string" ||
    !(steps as readonly string[]).includes(raw.marketStep)
  )
    return;
  const stock = readInventory(raw.stock, experience);
  const step = raw.marketStep as MarketStep;
  if (!stock || (experience !== "beijing" && step !== "idle")) return;
  const bag = stock.lines.find(
    (line) => line.kind === "instance" && line.instanceId === instanceId,
  );
  const expectedOwners = {
    idle: undefined,
    search: slot,
    return: "player",
    done: marketHelperOwner,
  };
  const index = steps.indexOf(step);
  if (
    bag?.owner !== expectedOwners[step] ||
    (bag && bag.item !== "paperBag") ||
    steps
      .slice(1)
      .some(
        (s, i) =>
          stock.applied.includes(
            commands[s as Exclude<MarketStep, "idle">].id,
          ) !==
          i < index,
      )
  )
    return;
  const appleOrder =
    experience === "beijing"
      ? readAppleOrder(raw.appleOrder, stock)
      : undefined;
  // Optional preview state never invalidates the player's existing inventory.
  return {
    version: 1,
    experience,
    marketStep: step,
    stock,
    ...(appleOrder ? { appleOrder } : {}),
  };
}

export function openAdventureInventory(
  profile: Profile,
  experience: ExperienceId,
  storage: Store | undefined,
  notify: (stock: InventoryState, durable: boolean) => void,
  onMarketAction?: (
    step: Exclude<MarketStep, "idle">,
    actionId: string,
  ) => void,
  onMarketPurchase?: (actionId: string, quantity: number) => void,
  onMarketDelivery?: (actionId: string) => void,
  currentWorld: () => string = () => profile.world,
) {
  const key = `lingotrip:rpg:inventory:${experience}:v1`;
  let durable = !!storage;
  let saved: Save | undefined;
  let onDisk: string | null = null;
  let restoreFrom: MarketStep = "idle";
  try {
    onDisk = storage?.getItem(key) ?? null;
    if (onDisk !== null) {
      saved = readAdventureInventory(JSON.parse(onDisk), experience);
      if (!saved) durable = false; // Do not overwrite a corrupt local save.
    } else if (experience === "beijing") {
      restoreFrom = readMarketStep(
        JSON.parse(
          storage?.getItem("lingotrip:rpg:market:beijing:v1") ?? "null",
        ),
      );
    }
  } catch {
    durable = false;
  }
  const initial = inventoryFromProfile(profile, experience, (world, point) =>
    browserSavePosition(
      world,
      point,
      typeof location === "undefined" ? "" : location.search,
    ),
  );
  if (!initial) return undefined;
  let state: Save = saved ?? {
    version: 1,
    experience,
    marketStep: "idle",
    stock: initial,
  };
  if (!saved)
    for (const step of steps.slice(1, steps.indexOf(restoreFrom) + 1)) {
      const result = transactInventory(
        state.stock,
        commands[step as Exclude<MarketStep, "idle">],
      );
      if (result.ok)
        state = { ...state, marketStep: step, stock: result.state };
      else break;
    }

  function persist() {
    if (durable) {
      try {
        // An already-observed change from another tab must not be overwritten.
        if (storage?.getItem(key) !== onDisk) durable = false;
        else {
          const prepared = JSON.stringify(state);
          storage?.setItem(key, prepared);
          onDisk = prepared;
        }
      } catch {
        durable = false;
      }
    }
    notify(state.stock, durable);
  }
  persist();

  function atMarket() {
    return experience === "beijing" && currentWorld() === "market";
  }

  function canBuyMarketApples(quantity: number) {
    return (
      experience === "beijing" &&
      isAppleQuantity(quantity) &&
      marketAppleStock(state.stock) >= quantity &&
      state.stock.fen >= quantity * marketAppleOffer.unitFen
    );
  }

  function stageMarketSale(quantity: number) {
    const offer = marketAppleOffer;
    let staged = state.stock;
    if (!staged.applied.includes(offer.stockAction)) {
      const seed = transactInventory(staged, {
        id: offer.stockAction,
        type: "grant",
        line: {
          kind: "stack",
          item: offer.item,
          owner: offer.owner,
          count: offer.startingStock,
        },
      });
      if (!seed.ok) return undefined;
      staged = seed.state;
    }
    const actionId =
      "market-apple-buy-" +
      staged.applied.filter((key) => key.startsWith("market-apple-buy-"))
        .length;
    const result = transactInventory(staged, {
      id: actionId,
      type: "buy",
      merchant: offer.owner,
      priceFen: quantity * offer.unitFen,
      item: { kind: "stack", item: offer.item, count: quantity },
    });
    if (!result.ok) return undefined;
    return { stock: result.state, actionId };
  }

  // Save the receipt, wallet and both inventory owners together. Storage
  // failure or an already-observed concurrent edit leaves live state untouched.
  function commit(updated: Save) {
    if (!storage || !durable) return false;
    try {
      if (storage.getItem(key) !== onDisk) return false;
      const payload = JSON.stringify(updated);
      storage.setItem(key, payload);
      onDisk = payload;
      state = updated;
    } catch {
      return false;
    }
    notify(state.stock, true);
    return true;
  }

  return {
    payRestaurantMeal: ({
      id,
      amountFen,
    }: {
      id: string;
      amountFen: number;
    }): "paid" | "insufficient" | "unavailable" => {
      if (
        experience !== "beijing" ||
        currentWorld() !== "restaurant" ||
        !isRestaurantMealPaymentId(id) ||
        !isRestaurantMealAmount(amountFen)
      )
        return "unavailable";
      const receipt = state.stock.wallet.find((entry) => entry.id === id);
      if (receipt)
        return receipt.deltaFen === -amountFen ? "paid" : "unavailable";
      if (!storage || !durable) return "unavailable";
      const result = transactInventory(state.stock, {
        id,
        type: "debit",
        fen: amountFen,
      });
      if (!result.ok)
        return result.reason === "balance" ? "insufficient" : "unavailable";
      const updated = { ...state, stock: result.state };
      try {
        if (storage.getItem(key) !== onDisk) return "unavailable";
        const payload = JSON.stringify(updated);
        storage.setItem(key, payload);
        onDisk = payload;
        state = updated;
      } catch {
        return "unavailable";
      }
      notify(state.stock, true);
      return "paid";
    },
    restaurantReceipt: (id: string, amountFen: number) =>
      experience === "beijing" &&
      isRestaurantMealPaymentId(id) &&
      state.stock.wallet.some(
        (entry) => entry.id === id && entry.deltaFen === -amountFen,
      ),
    canBuyMarketApples,
    buyMarketApples: (quantity: number) => {
      if (currentWorld() !== "market" || !canBuyMarketApples(quantity))
        return false;
      const sale = stageMarketSale(quantity);
      if (!sale) return false;
      state = { ...state, stock: sale.stock };
      persist();
      onMarketPurchase?.(sale.actionId, quantity);
      return true;
    },
    appleOrder: () => state.appleOrder,
    startAppleOrder: (quantity: number) => {
      if (
        !atMarket() ||
        !canBuyMarketApples(quantity) ||
        (state.appleOrder && state.appleOrder.phase !== "paid")
      )
        return false;
      return commit({ ...state, appleOrder: { phase: "weigh", quantity } });
    },
    weighAppleOrder: (grams: number) => {
      const order = state.appleOrder;
      if (
        !atMarket() ||
        order?.phase !== "weigh" ||
        grams !== marketOrderGrams(order.quantity)
      )
        return false;
      return commit({ ...state, appleOrder: { ...order, phase: "pack" } });
    },
    packAppleOrder: () => {
      const order = state.appleOrder;
      if (!atMarket() || order?.phase !== "pack") return false;
      return commit({ ...state, appleOrder: { ...order, phase: "pay" } });
    },
    cancelAppleOrder: () => {
      if (!atMarket() || !state.appleOrder || state.appleOrder.phase === "paid")
        return false;
      return commit({ ...state, appleOrder: undefined });
    },
    payAppleOrder: () => {
      const order = state.appleOrder;
      if (
        !atMarket() ||
        order?.phase !== "pay" ||
        !canBuyMarketApples(order.quantity)
      )
        return false;
      const sale = stageMarketSale(order.quantity);
      if (
        !sale ||
        !commit({
          ...state,
          stock: sale.stock,
          appleOrder: {
            phase: "paid",
            quantity: order.quantity,
            receipt: sale.actionId,
          },
        })
      )
        return false;
      onMarketPurchase?.(sale.actionId, order.quantity);
      return true;
    },
    grantMarketEventItem: (item: string, count: number, effectId: string) => {
      if (
        experience !== "beijing" ||
        currentWorld() !== "market" ||
        count !== 1 ||
        (item !== "delivery-slip-receipt" && item !== "market-thanks-postcard")
      )
        return false;
      const expected =
        item === "delivery-slip-receipt"
          ? {
              effect: "slip-once:effect:reward",
              id: "market-slip-receipt",
              item: "marketDeliveryReceipt" as const,
            }
          : {
              effect: "market-courier-thanks-once:effect:reward",
              id: "market-thanks-postcard",
              item: "postcard" as const,
            };
      if (effectId !== expected.effect) return false;
      const id = expected.id;
      const result = transactInventory(state.stock, {
        id,
        type: "grant",
        line: {
          kind: "instance",
          item: expected.item,
          owner: "player",
          instanceId: id,
        },
      });
      if (!result.ok)
        return (
          result.reason === "duplicate" &&
          state.stock.lines.some(
            (line) =>
              line.kind === "instance" &&
              line.instanceId === id &&
              line.owner === "player" &&
              line.item === expected.item,
          )
        );
      state = { ...state, stock: result.state };
      persist();
      return true;
    },
    prepareMarketBags: () => {
      const bags = marketBagOwnership;
      if (experience !== "beijing" || currentWorld() !== bags.world)
        return false;
      let staged = state.stock;
      for (const option of bags.options) {
        const id = "set-out-" + option.id;
        if (staged.applied.includes(id)) continue;
        const granted = transactInventory(staged, {
          id,
          type: "grant",
          line: {
            kind: "instance",
            item: bags.item,
            instanceId: option.id,
            owner: bags.ground,
          },
        });
        if (!granted.ok) return false;
        staged = granted.state;
      }
      if (staged !== state.stock) {
        state = { ...state, stock: staged };
        persist();
      }
      return true;
    },
    returnMarkedMarketBag: (instanceId: string) => {
      const bags = marketBagOwnership;
      if (
        experience !== "beijing" ||
        currentWorld() !== bags.world ||
        instanceId !== bags.correct
      )
        return;
      const actionId = "handoff-" + instanceId;
      const receipt = {
        actionId,
        instanceId,
        npcId: bags.npc,
        itemId: bags.item,
        count: 1,
      };
      if (state.stock.applied.includes(actionId))
        return state.stock.lines.some(
          (line) =>
            line.kind === "instance" &&
            line.instanceId === instanceId &&
            line.item === bags.item &&
            line.owner === bags.owner,
        )
          ? receipt
          : undefined;
      const taken = transactInventory(state.stock, {
        id: "pick-up-" + instanceId,
        type: "move",
        from: bags.ground,
        to: "player",
        item: { kind: "instance", instanceId },
      });
      if (!taken.ok) return;
      const given = transactInventory(taken.state, {
        id: actionId,
        type: "move",
        from: "player",
        to: bags.owner,
        item: { kind: "instance", instanceId },
      });
      if (!given.ok) return;
      state = { ...state, stock: given.state };
      persist();
      return receipt;
    },
    collectMarketVoucher: (point: string) => {
      if (experience !== "beijing" || currentWorld() !== "market") return;
      const token = marketCollectable(point);
      if (!token) return;
      const actionId = "collect-" + token.instanceId;
      const result = transactInventory(state.stock, {
        id: actionId,
        type: "grant",
        line: {
          kind: "instance",
          owner: "player",
          instanceId: token.instanceId,
          item: token.item,
        },
      });
      if (result.ok) {
        state = { ...state, stock: result.state };
        persist();
      } else if (
        result.reason !== "duplicate" ||
        !state.stock.lines.some(
          (line) =>
            line.kind === "instance" &&
            line.owner === "player" &&
            line.item === token.item &&
            line.instanceId === token.instanceId,
        )
      )
        return;
      return {
        count: 1,
        itemId: token.item,
        instanceId: token.instanceId,
        actionId,
      };
    },
    committedHutongAppleDelivery: () => {
      const receipt = marketAppleDelivery;
      if (
        !durable ||
        experience !== "beijing" ||
        !state.stock.applied.includes(receipt.actionId) ||
        !state.stock.lines.some(
          (line) =>
            line.kind === "stack" &&
            line.item === receipt.itemId &&
            line.owner === receipt.owner &&
            line.count === receipt.count,
        )
      )
        return;
      try {
        if (onDisk !== null && storage?.getItem(key) === onDisk)
          return receipt.actionId;
      } catch {
        // No reliable local transaction evidence.
      }
    },
    deliverHutongApples: () => {
      const receipt = marketAppleDelivery;
      if (experience !== "beijing" || currentWorld() !== receipt.world)
        return false;
      const actionId = receipt.actionId;
      const result = transactInventory(state.stock, {
        id: actionId,
        type: "move",
        from: "player",
        to: receipt.owner,
        item: { kind: "stack", item: receipt.itemId, count: receipt.count },
      });
      if (!result.ok) return false;
      state = { ...state, stock: result.state };
      persist();
      onMarketDelivery?.(actionId);
      return true;
    },
    claimMarketPostcard: (rewardId: string) => {
      if (experience !== "beijing" || !marketQuestRewardIds.has(rewardId))
        return false;
      const result = transactInventory(state.stock, {
        id: rewardId,
        type: "grant",
        line: {
          kind: "instance",
          item: "postcard",
          instanceId: rewardId,
          owner: "player",
        },
      });
      if (!result.ok)
        return (
          result.reason === "duplicate" &&
          state.stock.lines.some(
            (line) =>
              line.kind === "instance" &&
              line.instanceId === rewardId &&
              line.item === "postcard",
          )
        );
      state = { ...state, stock: result.state };
      persist();
      return true;
    },
    loadMarket: () => ({
      version: 1,
      experience,
      world: "market",
      step: state.marketStep,
    }),
    advanceMarket: (step: MarketStep) => {
      if (
        experience !== "beijing" ||
        step === "idle" ||
        steps.indexOf(step) !== steps.indexOf(state.marketStep) + 1
      )
        return false;
      const result = transactInventory(state.stock, commands[step]);
      if (!result.ok) return false;
      state = { ...state, marketStep: step, stock: result.state };
      persist();
      onMarketAction?.(step, commands[step].id);
      return true;
    },
  };
}
