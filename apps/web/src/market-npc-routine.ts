import {
  npcRoutine,
  type NpcActivity,
} from "../../../packages/core/npc-routine.ts";
import type { RuntimeEntities } from "../../../packages/core/runtime-entities.ts";
import type { Entity, Point, World } from "../../../packages/core/world.ts";

export const marketWalker = {
  id: "dyn:market-attendant",
  label: "Lâm An",
  work: { x: 4.75, y: 10.75 },
  rest: { x: 6.25, y: 10.75 },
} as const;

export const marketNpcSaveKey = "lingotrip:rpg:npc:beijing:market-attendant:v1";
type Store = Pick<Storage, "getItem" | "setItem">;

const lines: Record<NpcActivity, string> = {
  working: "Tôi đang kiểm tra lối đi để khách qua lại dễ dàng.",
  walking: "Tôi đang đi sang đầu kia của lối đi để kiểm tra các quầy.",
  resting: "Tôi nghỉ một lát rồi sẽ quay lại kiểm tra lối đi.",
  helping: "Quầy thử trái cây vừa có thẻ mới. Bạn có thể đến đó xem nhé.",
};

const serviceLines: Record<NpcActivity, string> = {
  working: "Tôi đang chuẩn bị túi giấy ở bàn đóng gói để khách mang hàng về.",
  walking: "Tôi đang đi giữa bàn đóng gói và khu để hàng.",
  resting: "Tôi nghỉ một lát cạnh khu để hàng rồi sẽ quay lại bàn đóng gói.",
  helping: lines.helping,
};

export function createMarketNpc(
  world: World,
  registry: RuntimeEntities,
  storage?: Store,
  restoreHelping = true,
  layout?: { work: Point; rest: Point },
) {
  if (world.id !== "market") return;
  const key = layout ? marketNpcSaveKey + ":polish" : marketNpcSaveKey;
  const speech = layout ? serviceLines : lines;
  let saved: unknown,
    onDisk: string | null = null,
    canSave = !!storage;
  try {
    onDisk = storage?.getItem(key) ?? null;
    if (onDisk !== null) saved = JSON.parse(onDisk);
  } catch {
    canSave = false;
  }
  const routine = npcRoutine(
    world,
    {
      work: layout?.work ?? marketWalker.work,
      rest: layout?.rest ?? marketWalker.rest,
      workMs: layout ? 2500 : 1800,
      restMs: 2800,
      tilesPerSecond: 1.15,
    },
    saved,
    restoreHelping,
  );
  if (!routine) return;
  const opening = routine.view();
  if (
    !registry.spawn({
      id: marketWalker.id,
      label: marketWalker.label,
      ...opening.at,
      kind: "npc",
      asset: "npc",
      visible: true,
      interactive: true,
      solid: false,
      speech: speech[opening.activity],
      emotion: opening.activity === "helping" ? "happy" : "calm",
    })
  )
    return;
  let applied = opening;
  let sinceSave = 0;
  const snapshot = routine.snapshot;
  function checkpoint() {
    if (!storage || !canSave) return false;
    sinceSave = 0;
    try {
      const next = JSON.stringify(snapshot());
      if (storage.getItem(key) !== onDisk) {
        canSave = false;
        return false;
      }
      if (next !== onDisk) {
        storage.setItem(key, next);
        onDisk = next;
      }
      return true;
    } catch {
      canSave = false;
      return false;
    }
  }
  function apply(
    next: ReturnType<NonNullable<ReturnType<typeof npcRoutine>>["view"]>,
  ) {
    if (
      next.activity === applied.activity &&
      next.at.x === applied.at.x &&
      next.at.y === applied.at.y
    )
      return false;
    if (
      !registry.update(marketWalker.id, {
        ...next.at,
        speech: speech[next.activity],
        emotion: next.activity === "helping" ? "happy" : "calm",
      })
    )
      return false;
    applied = next;
    return true;
  }
  return {
    activity: () => applied.activity,
    workElapsed: routine.workElapsed,
    checkpoint,
    tick(delta: number, blocked: boolean) {
      const changed = apply(routine.advance(delta, blocked));
      if (!blocked && Number.isFinite(delta) && delta > 0) {
        sinceSave += Math.min(delta, 100);
        if (sinceSave >= 2500) checkpoint();
      }
      return changed;
    },
    tastingOpened() {
      const changed = apply(routine.react("market-tasting-opened"));
      checkpoint();
      return changed;
    },
    talk(entity: Entity): Entity | undefined {
      return entity.id === marketWalker.id
        ? {
            ...entity,
            role: "Nhân viên chợ",
            message: speech[applied.activity],
          }
        : undefined;
    },
  };
}
