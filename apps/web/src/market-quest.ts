import {
  marketCollectable,
  marketCollectables,
} from "./market-collectables.ts";
import {
  orderCorrection,
  orderCorrectionConversation,
} from "../../../packages/language/restaurant-order-correction.ts";
import { hutongClue } from "../../../packages/language/hutong-clue.ts";
import { marketBagOwnership } from "./market-bag-ownership.ts";
import { stationGuidance } from "../../../packages/language/station-guidance.ts";
import { marketWeight } from "../../../packages/language/market-weight.ts";
import {
  marketOrder,
  marketOrderCandidates,
  marketOrderLabels,
  marketOrderPuzzles,
} from "../../../packages/language/market-order-catalog.ts";
import { conversationStops } from "../../../packages/language/conversation-registry.ts";
import { marketBagActors, type MarketStep } from "./market-pilot.ts";
import data from "../../../content/quests/beijing/market-directions.json" with { type: "json" };
import {
  buildQuestCatalog,
  chooseProceduralQuest,
  playProceduralQuest,
  restoreProceduralQuest,
  type ProceduralQuest,
} from "../../../packages/core/procedural-quests.ts";
import type { GameEvent } from "../../../packages/core/game-events.ts";

export const beijingQuestCatalog = buildQuestCatalog(
  "beijing",
  [...data, ...marketOrderCandidates],
  {
    merchantOffers: { "market/sun": ["apple"] },
    conversations: Object.fromEntries(
      conversationStops.map((entry) => [
        entry.world + "/" + entry.npc,
        entry.world === orderCorrection.world &&
        entry.npc === orderCorrection.npc
          ? [entry.scenario.id, orderCorrectionConversation.id]
          : [entry.scenario.id],
      ]),
    ),
    recoverables: {
      [marketBagOwnership.world + "/" + marketBagOwnership.station]: {
        item: marketBagOwnership.item,
        instanceId: marketBagOwnership.correct,
      },
      ["market/" + marketBagActors.bag.id]: {
        item: "paperBag",
        instanceId: "market-paper-bag",
        directPickup: true,
      },
    },
    collectables: Object.fromEntries(
      Object.entries(marketCollectables).map(([point, item]) => [
        "market/" + point,
        item,
      ]),
    ),
    authoredActors: { market: Object.values(marketBagActors) },
    exercises: { "pek-arrivals/mei": ["airport-baggage-check"] },
    puzzles: {
      ...marketOrderPuzzles,
      [hutongClue.world + "/" + hutongClue.note]: [hutongClue.id],
      [stationGuidance.world + "/" + stationGuidance.npc]: [stationGuidance.id],
      [marketWeight.world + "/" + marketWeight.npc]: [marketWeight.id],
    },
  },
);
const id = "lingotrip:rpg:market-route:beijing:v1";
const durableSession = "beijing-market-route";
type Run = ReturnType<typeof playProceduralQuest>;
type StoragePort = Pick<Storage, "getItem" | "setItem">;
const dataById = new Map(data.map((row) => [row.id, row]));
export const marketQuestRewardIds: ReadonlySet<string> = new Set([
  ...beijingQuestCatalog.map((q) => q.rewardId),
  marketOrder.achievement,
]);

const explicitModeKinds = {
  buy: "buy",
  write: "challenge",
  find: "find-person",
  deliver: "deliver",
  collect: "collect-items",
  "correct-order": "correct-order",
  decode: "decode",
  "return-owner": "return-owner",
  guide: "guide",
  reweigh: "reweigh",
  "pack-order": "pack-order",
} as const satisfies Record<string, ProceduralQuest["kind"]>;
type Mode = boolean | keyof typeof explicitModeKinds;

function modeOffers(
  kind: ProceduralQuest["kind"],
  mode: Mode,
  market: MarketStep,
  stock: boolean,
) {
  if (typeof mode === "string")
    return (
      kind === explicitModeKinds[mode] &&
      ((mode !== "buy" && mode !== "deliver") || stock)
    );
  if (mode) return kind === "conversation";
  return kind === "directions" || (kind === "recover" && market === "search");
}

export type MarketQuestView = {
  instruction?: string;
  next?: string;
  status: "idle" | "active" | "completed" | "cancelled";
  canAccept: boolean;
  canPractice: boolean;
  canShop: boolean;
  canWrite: boolean;
  canFind: boolean;
  canDeliver: boolean;
  canCollectItems: boolean;
  canCorrectOrder: boolean;
  canDecode: boolean;
  canReturnOwner: boolean;
  canGuide: boolean;
  canReweigh: boolean;
  canPackOrder: boolean;
  orderList?: readonly { label: string; point: string; checked: boolean }[];
  completedOrder: boolean;
  postcard: boolean;
};
export function createMarketQuest(
  storage: StoragePort | undefined,
  activeSession: () => string | undefined,
  grantPostcard: (rewardId: string) => boolean,
  notify: () => void,
  marketStep: () => MarketStep = () => "idle",
  canShop: () => boolean = () => false,
) {
  let quest: ProceduralQuest | undefined;
  let run: Run | undefined;
  let issued: string[] = [];
  let nonce = 0;
  let claimed = false;
  let durable = !!storage;
  let onDisk: string | null = null;
  try {
    onDisk = storage?.getItem(id) ?? null;
    if (onDisk !== null) {
      const raw = JSON.parse(onDisk) as Record<string, unknown>;
      if (
        !raw ||
        raw.version !== 1 ||
        !Number.isInteger(raw.nonce) ||
        Number(raw.nonce) < 0 ||
        Number(raw.nonce) > 10000 ||
        !Array.isArray(raw.issued) ||
        raw.issued.length > beijingQuestCatalog.length ||
        raw.issued.some(
          (v) => typeof v !== "string" || !marketQuestRewardIds.has(v),
        ) ||
        new Set(raw.issued).size !== raw.issued.length
      )
        throw new Error("Invalid market quest save");
      const selected = beijingQuestCatalog.find((q) => q.id === raw.quest);
      const restored =
        selected && restoreProceduralQuest(selected, durableSession, raw.run);
      if (raw.quest !== null && !restored)
        throw new Error("Invalid active market quest");
      nonce = Number(raw.nonce);
      issued = [...raw.issued];
      quest = selected;
      run = restored;
    }
  } catch {
    durable = false;
  }

  function persist() {
    if (!durable || !storage) return;
    try {
      if (storage.getItem(id) !== onDisk) {
        durable = false;
        return;
      }
      const prepared = JSON.stringify({
        version: 1,
        nonce,
        issued,
        quest: quest?.id ?? null,
        run: run?.snapshot() ?? null,
      });
      storage.setItem(id, prepared);
      onDisk = prepared;
    } catch {
      durable = false;
    }
  }

  function reward() {
    const receipt = run?.view().rewardId;
    if (!receipt) return false;
    claimed = grantPostcard(
      quest?.kind === "pack-order" ? marketOrder.achievement : receipt,
    );
    if (claimed && !issued.includes(receipt)) issued.push(receipt);
    persist();
    notify();
    return claimed;
  }
  if (run?.view().status === "completed") reward();
  const select = (world: string, mode: Mode = false) => {
    const market = marketStep();
    const stock = (mode === "buy" || mode === "deliver") && canShop();
    return chooseProceduralQuest(
      beijingQuestCatalog.filter((q) =>
        modeOffers(q.kind, mode, market, stock),
      ),
      "market-route-" + nonce,
      {
        experience: "beijing",
        world,
        skills: market === "search" ? ["recover"] : ["directions"],
        claimed: issued,
      },
    );
  };
  return {
    view(world: string): MarketQuestView {
      const status = run?.view();
      const orderList =
        quest?.kind === "pack-order"
          ? quest.objectives.flatMap((step, index) => {
              const row =
                step.kind === "answer" &&
                marketOrderLabels.get(step.exerciseId);
              return row
                ? [
                    {
                      label: row.vi,
                      point: row.point,
                      checked: (status?.completed ?? 0) > index,
                    },
                  ]
                : [];
            })
          : undefined;
      return {
        orderList,
        completedOrder:
          quest?.kind === "pack-order" && status?.status === "completed",
        ...(quest ? { instruction: quest.instruction } : {}),
        status: status?.status ?? "idle",
        ...(status?.status === "active"
          ? {
              next:
                quest?.kind === "pack-order"
                  ? [
                      "Bạn hãy nhận phiếu hàng từ Tôn Mỹ.",
                      "Bạn hãy tới quầy của món thứ nhất.",
                      "Bạn hãy chọn nhãn tiếng Trung của món thứ nhất.",
                      "Bạn hãy tới quầy của món thứ hai.",
                      "Bạn hãy chọn nhãn tiếng Trung của món thứ hai.",
                      "Bạn hãy chuyển phiếu đã đối chiếu tới bàn đóng gói.",
                    ][status.completed]
                  : quest?.kind === "reweigh"
                    ? [
                        "Bạn hãy nói chuyện với Tôn Mỹ về túi táo.",
                        "Bạn hãy xem số trên cân ở quầy tính tiền.",
                        "Bạn hãy nhờ Tôn Mỹ cân lại đúng 500 gam táo.",
                        "Bạn hãy kiểm tra lại số trên cân.",
                      ][status.completed]
                    : quest?.kind === "guide"
                      ? [
                          "Bạn hãy hỏi Lý Văn muốn đi đâu.",
                          "Bạn hãy chọn câu tiếng Trung chỉ đường đến ga Đông Trực Môn.",
                          "Bạn hãy đi qua lối về ga Đông Trực Môn.",
                          "Bạn hãy gặp Hà Bình tại ga.",
                        ][status.completed]
                      : quest?.kind === "return-owner"
                        ? [
                            "Bạn hãy hỏi Tôn Mỹ cách nhận ra túi giấy của bà.",
                            "Bạn hãy xem hai túi giấy tại bàn đóng gói.",
                            "Bạn hãy quay lại gặp Tôn Mỹ và chọn túi đúng với lời bà mô tả.",
                          ][status.completed]
                        : quest?.kind === "decode"
                          ? [
                              "Bạn hãy hỏi Trần Tú về lời nhắn.",
                              "Bạn hãy đọc lời nhắn tại bảng lời mời và cảm ơn.",
                              "Bạn hãy chọn cách hiểu đúng lời nhắn.",
                              "Bạn hãy tới điểm hẹn được nhắc trong lời nhắn.",
                            ][status.completed]
                          : quest?.kind === "correct-order"
                            ? [
                                "Bạn hãy hỏi Cao Giai về món đã gọi.",
                                "Bạn hãy đến quầy nhận món và xem trên khay có món gì.",
                                "Bạn hãy quay lại gặp Cao Giai và nhờ đổi đĩa sủi cảo thành một bát mì bò.",
                              ][status.completed]
                            : status.next?.kind === "deliver"
                              ? "Bạn hãy giao hai quả táo cho Trần Tú."
                              : status.next?.kind === "answer"
                                ? "Bạn hãy hoàn thành câu hỏi nhập câu tại điểm hỗ trợ."
                                : status.next?.kind === "buy"
                                  ? "Bạn hãy mua đúng hai quả táo ở quầy của Tôn Mỹ."
                                  : status.next?.kind === "conversation"
                                    ? "Bạn hãy hoàn thành cuộc hội thoại với nhân vật."
                                    : status.next?.kind === "collect"
                                      ? status.next.source
                                        ? `Bạn hãy lấy ${marketCollectable(status.next.source)?.label ?? "vật phẩm được chỉ"}.`
                                        : "Bạn hãy nhặt chiếc túi giấy cạnh lối đi."
                                      : status.next?.kind === "give"
                                        ? "Bạn hãy mang chiếc túi giấy về cho Tiểu Hà."
                                        : status.next?.kind === "interact"
                                          ? quest?.kind === "collect-items"
                                            ? "Bạn hãy nói chuyện với Tôn Mỹ để biết cần lấy phiếu ở đâu."
                                            : quest?.kind === "recover"
                                              ? "Bạn hãy nói chuyện với Tiểu Hà."
                                              : quest?.kind === "find-person" &&
                                                  status.completed > 0
                                                ? "Bạn hãy gặp người có vai trò được nêu trong chỉ dẫn."
                                                : "Bạn hãy nói chuyện với người chỉ đường."
                                          : "Bạn hãy đi qua cổng được chỉ.",
            }
          : {}),
        canAccept:
          status?.status !== "active" &&
          (status?.status !== "completed" || claimed) &&
          !!select(world),
        canPractice:
          status?.status !== "active" &&
          (status?.status !== "completed" || claimed) &&
          !!select(world, true),
        canShop:
          status?.status !== "active" &&
          (status?.status !== "completed" || claimed) &&
          !!select(world, "buy"),
        canWrite:
          status?.status !== "active" &&
          (status?.status !== "completed" || claimed) &&
          !!select(world, "write"),
        canFind:
          status?.status !== "active" &&
          (status?.status !== "completed" || claimed) &&
          !!select(world, "find"),
        canDeliver:
          status?.status !== "active" &&
          (status?.status !== "completed" || claimed) &&
          !!select(world, "deliver"),
        canCollectItems:
          status?.status !== "active" &&
          (status?.status !== "completed" || claimed) &&
          !!select(world, "collect"),
        canCorrectOrder:
          status?.status !== "active" &&
          (status?.status !== "completed" || claimed) &&
          !!select(world, "correct-order"),
        canDecode:
          status?.status !== "active" &&
          (status?.status !== "completed" || claimed) &&
          !!select(world, "decode"),
        canReturnOwner:
          status?.status !== "active" &&
          (status?.status !== "completed" || claimed) &&
          !!select(world, "return-owner"),
        canGuide:
          status?.status !== "active" &&
          (status?.status !== "completed" || claimed) &&
          !!select(world, "guide"),
        canReweigh:
          status?.status !== "active" &&
          (status?.status !== "completed" || claimed) &&
          !!select(world, "reweigh"),
        canPackOrder:
          status?.status !== "active" &&
          (status?.status !== "completed" || claimed) &&
          !!select(world, "pack-order"),
        postcard: claimed,
      };
    },
    accept(world: string, mode: Mode = false) {
      if (
        run?.view().status === "active" ||
        (run?.view().status === "completed" && !claimed) ||
        nonce >= 10000
      )
        return false;
      const chosen = select(world, mode);
      if (!chosen) return false;
      quest = chosen;
      nonce++;
      claimed = false;
      run = playProceduralQuest(chosen, durableSession);
      persist();
      notify();
      return true;
    },
    cancel() {
      if (!run?.cancel()) return false;
      persist();
      notify();
      return true;
    },
    reward,
    collectAt(world: string, entity: string) {
      const next = run?.view().next;
      if (
        next?.kind === "collect" &&
        next.world === world &&
        next.source === entity
      )
        return marketCollectable(entity);
    },
    canHandoff(world: string, npc: string) {
      const next = run?.view().next;
      return (
        next?.kind === "deliver" && next.world === world && next.npcId === npc
      );
    },
    orderAt(world: string, entity: string) {
      const next = run?.view().next;
      if (
        quest?.kind !== "pack-order" ||
        world !== marketOrder.world ||
        run?.view().status !== "active" ||
        next?.kind !== "answer"
      )
        return;
      const label = marketOrderLabels.get(next.exerciseId);
      if (label?.point === entity) return label;
    },
    weightAt(world: string, entity: string) {
      const view = run?.view();
      if (
        world !== marketWeight.world ||
        quest?.kind !== "reweigh" ||
        view?.status !== "active"
      )
        return;
      if (entity === marketWeight.scale && view.completed === 3) return "final";
      if (
        entity === marketWeight.scale &&
        (view.completed === 1 || view.completed === 2)
      )
        return "initial";
      if (entity === marketWeight.npc && view.next?.kind === "answer")
        return "correct";
    },
    guideAt(world: string, entity: string) {
      const view = run?.view();
      return (
        world === stationGuidance.world &&
        entity === stationGuidance.npc &&
        quest?.kind === "guide" &&
        view?.status === "active" &&
        view.next?.kind === "answer" &&
        view.next.exerciseId === stationGuidance.id
      );
    },
    bagAt(world: string, entity: string) {
      const view = run?.view();
      if (
        world !== marketBagOwnership.world ||
        quest?.kind !== "return-owner" ||
        view?.status !== "active"
      )
        return;
      if (entity === marketBagOwnership.station && view.completed >= 1)
        return "inspect";
      if (entity === marketBagOwnership.npc && view.next?.kind === "give")
        return "return";
      if (entity === marketBagOwnership.npc && view.completed === 0)
        return "ask";
    },
    decodeAt(world: string, entity: string) {
      const view = run?.view();
      return (
        world === hutongClue.world &&
        entity === hutongClue.note &&
        quest?.kind === "decode" &&
        view?.status === "active" &&
        view.next?.kind === "answer" &&
        view.next.exerciseId === hutongClue.id
      );
    },
    correctionAt(world: string, entity: string) {
      const view = run?.view();
      if (
        world !== orderCorrection.world ||
        quest?.kind !== "correct-order" ||
        view?.status !== "active"
      )
        return;
      if (entity === orderCorrection.tray && view.completed > 0) return "tray";
      if (entity === orderCorrection.npc && view.next?.kind === "conversation")
        return "conversation";
    },
    hint(world: string, npc: string) {
      const next = run?.view().next;
      if (
        quest &&
        next?.kind === "interact" &&
        run?.view().completed === 0 &&
        next.world === world &&
        next.entityId === npc
      )
        return quest.kind === "pack-order"
          ? "Bạn hãy đối chiếu hai món trên phiếu hàng. Sau đó bạn hãy mang phiếu tới bàn đóng gói."
          : dataById.get(quest.id)?.hint;
    },
    observe(event: GameEvent) {
      if (
        !run ||
        run.view().status !== "active" ||
        event.experience !== "beijing" ||
        event.session !== activeSession()
      )
        return;
      // Keep scope and precedence from the real bus; resequence accepted
      // evidence for this durable quest run across page reloads.
      const sequence = run.view().completed + 1;
      if (
        !run.accept({
          ...event,
          id: "evidence-" + sequence,
          session: durableSession,
          sequence,
        })
      )
        return;
      persist();
      if (run.view().status === "completed") reward();
      else notify();
    },
  };
}
