import { authoredDynamicOwners } from "./inventory-owners.ts";
import { canStand } from "./world.ts";
import { isBeijingWorld, worldById } from "./content.ts";
import { readProfile } from "./profile.ts";

export const itemCatalog = Object.freeze({
  passport: {
    kind: "instance",
    category: "travel",
    label: "Hộ chiếu",
    asset: "passport",
    trade: false,
    usable: false,
  },
  travelBag: {
    kind: "instance",
    category: "travel",
    label: "Túi hành lý",
    asset: "luggage",
    trade: false,
    usable: false,
  },
  postcard: {
    kind: "instance",
    category: "collectible",
    label: "Bưu thiếp khu phố",
    asset: "object",
    trade: false,
    usable: false,
  },
  paperBag: {
    kind: "instance",
    category: "quest",
    label: "Túi giấy của quầy",
    asset: "paper-bag",
    trade: false,
    usable: false,
  },
  marketSampleVoucher: {
    kind: "instance",
    category: "quest",
    label: "Phiếu thử trái cây",
    asset: "object",
    trade: false,
    usable: false,
  },
  marketPackingVoucher: {
    kind: "instance",
    category: "quest",
    label: "Phiếu đóng gói",
    asset: "object",
    trade: false,
    usable: false,
  },
  marketDeliveryReceipt: {
    kind: "instance",
    category: "collectible",
    label: "Biên nhận giao phiếu",
    asset: "object",
    trade: false,
    usable: false,
  },
  roomCard: {
    kind: "instance",
    category: "quest",
    label: "Thẻ phòng",
    asset: "object",
    trade: false,
    usable: false,
  },
  letter: {
    kind: "instance",
    category: "collectible",
    label: "Lá thư",
    asset: "object",
    trade: false,
    usable: false,
  },
  apple: {
    kind: "stack",
    category: "food",
    label: "Quả táo",
    asset: "object",
    trade: true,
    usable: true,
  },
  banana: {
    kind: "stack",
    category: "food",
    label: "Quả chuối",
    asset: "object",
    trade: true,
    usable: false,
  },
  tomato: {
    kind: "stack",
    category: "food",
    label: "Quả cà chua",
    asset: "object",
    trade: true,
    usable: false,
  },
  rice: {
    kind: "stack",
    category: "food",
    label: "Gạo (phần 100 g)",
    asset: "object",
    trade: true,
    usable: false,
  },
  garlic: {
    kind: "stack",
    category: "food",
    label: "Củ tỏi",
    asset: "object",
    trade: true,
    usable: false,
  },
  egg: {
    kind: "stack",
    category: "food",
    label: "Trứng gà",
    asset: "object",
    trade: true,
    usable: false,
  },
  "chicken-pack": {
    kind: "stack",
    category: "food",
    label: "Khay thịt gà",
    asset: "object",
    trade: true,
    usable: false,
  },
  water: {
    kind: "stack",
    category: "drink",
    label: "Chai nước",
    asset: "object",
    trade: true,
    usable: true,
  },
  umbrella: {
    kind: "stack",
    category: "travel",
    label: "Ô che mưa",
    asset: "object",
    trade: true,
    usable: false,
  },
} as const);

for (const item of Object.values(itemCatalog)) Object.freeze(item);

export type ItemId = keyof typeof itemCatalog;
type StackId = {
  [K in ItemId]: (typeof itemCatalog)[K]["kind"] extends "stack" ? K : never;
}[ItemId];
type InstanceId = Exclude<ItemId, StackId>;
export type JourneyInventory = "beijing" | "london";
export type Owner =
  | "player"
  | `npc:${string}:${string}`
  | `ground:${string}:${string}`;
export type InventoryLine =
  | { kind: "stack"; item: StackId; owner: Owner; count: number }
  | { kind: "instance"; item: InstanceId; owner: Owner; instanceId: string };
type Selection =
  | { kind: "stack"; item: StackId; count: number }
  | { kind: "instance"; instanceId: string };

export type InventoryState = {
  version: 1;
  journey: JourneyInventory;
  /** Integer fen (1 CNY = 100 fen). London currently has no wallet. */
  fen: number;
  openingFen: number;
  wallet: { id: string; deltaFen: number; afterFen: number }[];
  lines: InventoryLine[];
  applied: string[];
};

export type InventoryAction =
  | { id: string; type: "move"; from: Owner; to: Owner; item: Selection }
  | {
      id: string;
      type: "buy" | "sell";
      merchant: Owner;
      item: Selection;
      priceFen: number;
    }
  | { id: string; type: "use"; item: Selection }
  | { id: string; type: "grant"; line: InventoryLine }
  | { id: string; type: "credit" | "debit"; fen: number };

export type InventoryResult =
  | { ok: true; state: InventoryState }
  | {
      ok: false;
      reason:
        | "invalid"
        | "duplicate"
        | "not-owned"
        | "not-tradable"
        | "not-usable"
        | "balance"
        | "capacity";
    };
const maxCount = 999;
const maxLines = 160;
const maxApplied = 4096;
const maxFen = 10_000_000;
const id = /^[a-z0-9][a-z0-9-]{0,63}$/;
const ownerPattern = /^(npc|ground):([a-z0-9-]+):([a-z0-9-]{1,48})$/;
const whole = (input: unknown, lower: number, upper: number): input is number =>
  typeof input === "number" &&
  Number.isSafeInteger(input) &&
  input >= lower &&
  input <= upper;
const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const itemDefinition = (value: unknown) =>
  typeof value === "string" && Object.hasOwn(itemCatalog, value)
    ? itemCatalog[value as ItemId]
    : undefined;
export function inventoryOwner(
  journey: JourneyInventory,
  value: unknown,
): value is Owner {
  if (value === "player") return true;
  const match = typeof value === "string" ? ownerPattern.exec(value) : null;
  if (!match) return false;
  const [, kind, worldId, entityId] = match;
  const world = worldById.get(worldId);
  if (!world) return false;
  if (
    journey === "beijing"
      ? !isBeijingWorld(worldId)
      : !worldId.startsWith("london-")
  )
    return false;
  return (
    kind === "ground" ||
    (journey === "beijing" && authoredDynamicOwners.has(String(value))) ||
    world.entities.some((e) => e.kind === "npc" && e.id === entityId)
  );
}

/** Ground ownership names a checked placement slot, never a raw coordinate from input. */
export function inventoryGround(
  journey: JourneyInventory,
  worldId: string,
  slot: string,
  at: { x: number; y: number },
): Owner | undefined {
  const owner = `ground:${worldId}:${slot}`;
  const world = worldById.get(worldId);
  if (world && inventoryOwner(journey, owner) && canStand(world, at))
    return owner;
}

function lineOf(
  value: unknown,
  journey: JourneyInventory,
): InventoryLine | undefined {
  if (!record(value) || !inventoryOwner(journey, value.owner)) return;
  const def = itemDefinition(value.item);
  if (!def || value.kind !== def.kind) return;
  const starterId =
    value.item === "passport"
      ? "starter-passport"
      : value.item === "travelBag"
        ? "starter-travel-bag"
        : undefined;
  if (
    starterId &&
    (journey !== "beijing" ||
      value.owner !== "player" ||
      value.instanceId !== starterId)
  )
    return;
  if (
    !starterId &&
    typeof value.instanceId === "string" &&
    value.instanceId.startsWith("starter-")
  )
    return;
  if (value.kind === "stack" && whole(value.count, 1, maxCount)) {
    return {
      kind: "stack",
      item: value.item as StackId,
      owner: value.owner,
      count: value.count,
    };
  }
  if (
    value.kind === "instance" &&
    typeof value.instanceId === "string" &&
    id.test(value.instanceId)
  ) {
    return {
      kind: "instance",
      item: value.item as InstanceId,
      owner: value.owner,
      instanceId: value.instanceId,
    };
  }
}

const ownershipKey = (line: InventoryLine) =>
  line.kind === "instance"
    ? `instance:${line.instanceId}`
    : `stack:${line.owner}:${line.item}`;

export function readInventory(
  value: unknown,
  journey: JourneyInventory,
): InventoryState | undefined {
  if (
    !record(value) ||
    value.version !== 1 ||
    value.journey !== journey ||
    !whole(value.fen, 0, journey === "beijing" ? maxFen : 0) ||
    !whole(value.openingFen, 0, journey === "beijing" ? maxFen : 0) ||
    !Array.isArray(value.wallet) ||
    value.wallet.length > maxApplied ||
    !Array.isArray(value.lines) ||
    value.lines.length > maxLines ||
    !Array.isArray(value.applied) ||
    value.applied.length > maxApplied
  )
    return;
  const ids = new Set<string>();
  const lines: InventoryLine[] = [];
  for (const entry of value.lines) {
    const item = lineOf(entry, journey);
    if (!item) return;
    const key = ownershipKey(item);
    if (ids.has(key)) return;
    ids.add(key);
    lines.push(item);
  }
  const applied = new Set<string>();
  for (const key of value.applied) {
    if (typeof key !== "string" || !id.test(key) || applied.has(key)) return;
    applied.add(key);
  }
  const appliedList = [...applied];
  const order = new Map(appliedList.map((entry, index) => [entry, index]));
  const wallet: InventoryState["wallet"] = [];
  let amount = value.openingFen;
  let last = -1;
  for (const raw of value.wallet) {
    if (
      !record(raw) ||
      typeof raw.id !== "string" ||
      !whole(raw.deltaFen, -maxFen, maxFen) ||
      raw.deltaFen === 0 ||
      !whole(raw.afterFen, 0, journey === "beijing" ? maxFen : 0)
    )
      return;
    const index = order.get(raw.id);
    if (
      index === undefined ||
      index <= last ||
      amount + raw.deltaFen !== raw.afterFen
    )
      return;
    last = index;
    amount = raw.afterFen;
    wallet.push({ id: raw.id, deltaFen: raw.deltaFen, afterFen: raw.afterFen });
  }
  if (amount !== value.fen) return;
  return {
    version: 1,
    journey,
    fen: value.fen,
    openingFen: value.openingFen,
    wallet,
    lines,
    applied: appliedList,
  };
}

/** Import old local data without rewriting a profile or resetting its avatar, history, or study. */
export function inventoryFromProfile(
  profile: unknown,
  journey: JourneyInventory,
  resolvePosition?: Parameters<typeof readProfile>[1],
): InventoryState | undefined {
  const old = readProfile(profile, resolvePosition);
  if (!old) return;
  const isLondon = old.world.startsWith("london-");
  if ((journey === "london") !== isLondon) return;
  const starter = journey === "beijing";
  const wallet = starter ? (old.journey?.wallet ?? 300) : 0;
  return {
    version: 1,
    journey,
    fen: wallet * 100,
    openingFen: wallet * 100,
    wallet: [],
    applied: [],
    lines: starter
      ? [
          {
            kind: "instance",
            item: "passport",
            owner: "player",
            instanceId: "starter-passport",
          },
          {
            kind: "instance",
            item: "travelBag",
            owner: "player",
            instanceId: "starter-travel-bag",
          },
        ]
      : [],
  };
}

function selectionOf(value: unknown): Selection | undefined {
  if (!record(value)) return;
  if (
    value.kind === "stack" &&
    itemDefinition(value.item)?.kind === "stack" &&
    whole(value.count, 1, maxCount)
  )
    return { kind: "stack", item: value.item as StackId, count: value.count };
  if (
    value.kind === "instance" &&
    typeof value.instanceId === "string" &&
    id.test(value.instanceId)
  )
    return { kind: "instance", instanceId: value.instanceId };
}

function add(state: InventoryState, line: InventoryLine) {
  const old = state.lines.find(
    (item) => ownershipKey(line) === ownershipKey(item),
  );
  if (old) {
    if (
      old.kind !== "stack" ||
      line.kind !== "stack" ||
      old.count + line.count > maxCount
    )
      return false;
    old.count += line.count;
  } else {
    if (state.lines.length >= maxLines) return false;
    state.lines.push(line);
  }
  return true;
}

/** All mutations are applied to a validated clone; a failed command changes nothing. */
export function transactInventory(
  before: InventoryState,
  action: InventoryAction,
): InventoryResult {
  const fail = (
    reason: Extract<InventoryResult, { ok: false }>["reason"],
  ): InventoryResult => ({ ok: false, reason });
  const source = before?.journey;
  if (source !== "beijing" && source !== "london") return fail("invalid");
  const next = readInventory(before, source);
  if (
    !next ||
    !record(action) ||
    typeof action.id !== "string" ||
    !id.test(action.id)
  )
    return fail("invalid");
  if (next.applied.includes(action.id)) return fail("duplicate");
  if (next.applied.length >= maxApplied) return fail("capacity");

  if (action.type === "grant") {
    const line = lineOf(action.line, source);
    if (!line || line.item === "passport" || line.item === "travelBag")
      return fail("invalid");
    if (!add(next, line)) return fail("capacity");
  } else if (action.type === "credit" || action.type === "debit") {
    if (source !== "beijing" || !whole(action.fen, 1, maxFen))
      return fail("invalid");
    const delta = action.type === "debit" ? -action.fen : action.fen;
    if (!whole(next.fen + delta, 0, maxFen)) return fail("balance");
    next.fen += delta;
  } else if (
    action.type === "move" ||
    action.type === "buy" ||
    action.type === "sell" ||
    action.type === "use"
  ) {
    let from: Owner,
      to: Owner | undefined,
      price = 0;
    if (action.type === "move") {
      if (
        !inventoryOwner(source, action.from) ||
        !inventoryOwner(source, action.to) ||
        action.from === action.to
      )
        return fail("invalid");
      ({ from, to } = action);
    } else if (action.type === "use") {
      from = "player";
    } else {
      if (
        source !== "beijing" ||
        !inventoryOwner(source, action.merchant) ||
        !action.merchant.startsWith("npc:") ||
        !whole(action.priceFen, 1, maxFen)
      )
        return fail("invalid");
      from = action.type === "buy" ? action.merchant : "player";
      to = action.type === "buy" ? "player" : action.merchant;
      price = action.type === "buy" ? -action.priceFen : action.priceFen;
    }
    const selection = selectionOf(action.item);
    if (!selection) return fail("invalid");
    const index = next.lines.findIndex(
      (entry) =>
        entry.owner === from &&
        ((entry.kind === "stack" &&
          selection.kind === "stack" &&
          entry.item === selection.item) ||
          (entry.kind === "instance" &&
            selection.kind === "instance" &&
            entry.instanceId === selection.instanceId)),
    );
    const line = next.lines[index];
    if (
      !line ||
      (line.kind === "stack" &&
        selection.kind === "stack" &&
        line.count < selection.count)
    )
      return fail("not-owned");
    const def = itemCatalog[line.item];
    if (price && !def.trade) return fail("not-tradable");
    if (action.type === "use" && !def.usable) return fail("not-usable");
    if (line.item === "passport" || line.item === "travelBag")
      return fail("invalid");
    if (!whole(next.fen + price, 0, maxFen)) return fail("balance");
    const moved =
      line.kind === "stack" && selection.kind === "stack"
        ? { ...line, count: selection.count }
        : { ...line };
    if (
      line.kind === "stack" &&
      moved.kind === "stack" &&
      line.count > moved.count
    )
      line.count -= moved.count;
    else next.lines.splice(index, 1);
    if (to && !add(next, { ...moved, owner: to })) return fail("capacity");
    next.fen += price;
  } else {
    return fail("invalid");
  }
  if (next.fen !== before.fen)
    next.wallet.push({
      id: action.id,
      deltaFen: next.fen - before.fen,
      afterFen: next.fen,
    });
  next.applied.push(action.id);
  return { ok: true, state: next };
}

export function inspectInventory(
  state: InventoryState,
  owner: Owner = "player",
) {
  return state.lines
    .filter((line) => line.owner === owner)
    .map((line) => ({ line: { ...line }, definition: itemCatalog[line.item] }));
}
