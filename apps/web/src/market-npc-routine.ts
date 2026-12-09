import {
  npcRoutine,
  type NpcActivity,
} from "../../../packages/core/npc-routine.ts";
import type { RuntimeEntities } from "../../../packages/core/runtime-entities.ts";
import type { Entity, World } from "../../../packages/core/world.ts";

export const marketWalker = {
  id: "dyn:market-attendant",
  label: "Lâm An",
  work: { x: 4.75, y: 10.75 },
  rest: { x: 6.25, y: 10.75 },
} as const;

const lines: Record<NpcActivity, string> = {
  working: "Tôi đang kiểm tra lối đi để khách qua lại dễ dàng.",
  walking: "Tôi đang đi sang đầu kia của lối đi để kiểm tra các quầy.",
  resting: "Tôi nghỉ một lát rồi sẽ quay lại kiểm tra lối đi.",
  helping: "Quầy thử trái cây vừa có thẻ mới. Bạn có thể đến đó xem nhé.",
};

export function createMarketNpc(world: World, registry: RuntimeEntities) {
  if (world.id !== "market") return;
  const routine = npcRoutine(world, {
    work: marketWalker.work,
    rest: marketWalker.rest,
    workMs: 1800,
    restMs: 2800,
    tilesPerSecond: 1.15,
  });
  if (
    !routine ||
    !registry.spawn({
      id: marketWalker.id,
      label: marketWalker.label,
      ...marketWalker.work,
      kind: "npc",
      asset: "npc",
      visible: true,
      interactive: true,
      solid: false,
      speech: lines.working,
      emotion: "calm",
    })
  )
    return;
  let applied = routine.view();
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
        speech: lines[next.activity],
        emotion: next.activity === "helping" ? "happy" : "calm",
      })
    )
      return false;
    applied = next;
    return true;
  }
  return {
    activity: () => applied.activity,
    tick: (delta: number, blocked: boolean) =>
      apply(routine.advance(delta, blocked)),
    tastingOpened: () => apply(routine.react("market-tasting-opened")),
    talk(entity: Entity): Entity | undefined {
      return entity.id === marketWalker.id
        ? { ...entity, role: "Nhân viên chợ", message: lines[applied.activity] }
        : undefined;
    },
  };
}
