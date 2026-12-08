import { worldById } from "../core/content.ts";
import type { Entity } from "../core/world.ts";
import { conversationStops } from "./conversation-registry.ts";

type Goal = { world: string; npc: string; text: string };
type Route = {
  id: string;
  title: string;
  description: string;
  reward: string;
  goals: readonly Goal[];
};

export const routes: readonly Route[] = [
  {
    id: "arrival-v1",
    title: "Ngày đầu ở Bắc Kinh",
    description: "Từ khu nhận hành lý đến quầy lễ tân khách sạn.",
    reward: "Lữ khách tự tin",
    goals: [
      {
        world: "pek-arrivals",
        npc: "mei",
        text: "Hỏi nhân viên nơi lấy hành lý ký gửi.",
      },
      {
        world: "dongzhimen",
        npc: "he",
        text: "Hỏi mua một vé tàu điện đi ga Tây Đơn.",
      },
      {
        world: "dongcheng",
        npc: "li",
        text: "Hỏi người dân đường đến cửa hàng tiện lợi trước khi nhận phòng.",
      },
      {
        world: "hotel",
        npc: "wang",
        text: "Nói với lễ tân rằng bạn đã đặt một phòng.",
      },
    ],
  },
  {
    id: "food-shopping-v1",
    title: "Một buổi đi ăn và mua sắm",
    description: "Gọi món, mua trái cây và xử lý một món đồ mua nhầm.",
    reward: "Bạn của khu phố",
    goals: [
      {
        world: "restaurant",
        npc: "gao",
        text: "Gọi một bát mì bò và chọn có gọi thêm đồ uống không.",
      },
      {
        world: "market",
        npc: "sun",
        text: "Hỏi mua hai quả táo và chọn hỏi tổng giá hoặc nhờ đóng túi.",
      },
      {
        world: "convenience",
        npc: "qiao",
        text: "Hỏi cách đổi hoặc trả lại một chai nước chưa mở.",
      },
    ],
  },
  {
    id: "city-culture-v1",
    title: "Dạo hồ và thăm phố cổ",
    description: "Hỏi trước khi đi thuyền, tham quan và chụp ảnh.",
    reward: "Nhà khám phá lịch sự",
    goals: [
      {
        world: "beihai",
        npc: "marta",
        text: "Hỏi Marta về chuyến đi thuyền trên hồ.",
      },
      {
        world: "palace",
        npc: "xu",
        text: "Nói rằng bạn đã đặt lịch tham quan và hỏi bước tiếp theo.",
      },
      {
        world: "hutong",
        npc: "chen",
        text: "Xin phép cư dân trước khi chụp một tấm ảnh cánh cửa từ bên ngoài.",
      },
    ],
  },
];

export type QuestProgress = {
  version: 1;
  active: string | null;
  completed: Record<string, number>;
};
export const freshQuests = (): QuestProgress => ({
  version: 1,
  active: null,
  completed: {},
});
const routeById = new Map(routes.map((route) => [route.id, route]));

export function progressCount(state: QuestProgress, id: string) {
  return state.completed[id] ?? 0;
}

export function readQuests(input: unknown): QuestProgress {
  if (!input || typeof input !== "object") return freshQuests();
  const p = input as Partial<QuestProgress>;
  if (p.version !== 1) return freshQuests();
  const state = freshQuests();
  for (const route of routes) {
    const count = p.completed?.[route.id];
    if (
      typeof count === "number" &&
      Number.isSafeInteger(count) &&
      count > 0 &&
      count <= route.goals.length
    )
      state.completed[route.id] = count;
  }
  const active = typeof p.active === "string" ? routeById.get(p.active) : null;
  if (active && progressCount(state, active.id) < active.goals.length)
    state.active = active.id;
  return state;
}

export function selectQuest(state: QuestProgress, id: string): QuestProgress {
  const route = routeById.get(id);
  if (!route || progressCount(state, id) >= route.goals.length) return state;
  return { ...state, active: id };
}

export function nextGoal(state: QuestProgress) {
  const route = state.active ? routeById.get(state.active) : undefined;
  if (!route) return;
  const index = progressCount(state, route.id);
  const goal = route.goals[index];
  return goal ? { route, index, goal } : undefined;
}

export function finishQuestGoal(
  state: QuestProgress,
  visit: {
    world: string;
    npc: string;
    scenarioId: string;
    outcome: "complete" | "retry";
  },
) {
  const next = nextGoal(state);
  if (!next || next.goal.world !== visit.world || next.goal.npc !== visit.npc)
    return;
  const stop = conversationStops.find(
    (s) =>
      s.world === visit.world &&
      s.npc === visit.npc &&
      s.scenario.id === visit.scenarioId,
  );
  if (!stop || visit.outcome !== "complete") return;
  const count = next.index + 1;
  const reward =
    count === next.route.goals.length ? next.route.reward : undefined;
  const progress: QuestProgress = {
    ...state,
    active: reward ? null : state.active,
    completed: { ...state.completed, [next.route.id]: count },
  };
  return { progress, reward, count, total: next.route.goals.length };
}

/** Returns real directed portals from the current map, never a teleport. */
export function questPath(from: string, to: string): readonly Entity[] {
  if (!worldById.has(from) || !worldById.has(to) || from === to) return [];
  const queue: { world: string; path: Entity[] }[] = [
    { world: from, path: [] },
  ];
  const seen = new Set([from]);
  for (const item of queue) {
    for (const e of worldById.get(item.world)?.entities ?? []) {
      if (e.kind !== "portal" || !e.target || seen.has(e.target)) continue;
      const path = [...item.path, e];
      if (e.target === to) return path;
      seen.add(e.target);
      queue.push({ world: e.target, path });
    }
  }
  return [];
}
