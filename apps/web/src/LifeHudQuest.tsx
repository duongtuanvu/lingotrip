import { roleObjective } from "./life-role-objective.ts";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { worldById } from "../../../packages/core/content.ts";
import type { LifeCharacter } from "../../../packages/core/life-character.ts";
import { createLifeClock } from "../../../packages/core/life-clock.ts";
import {
  getLifeHotelTrainingOffer,
  lifeHotelTrainingTarget,
} from "../../../packages/core/life-hotel-training.ts";
import { logisticsTargets } from "../../../packages/core/life-logistics-shift.ts";
import { resolveLifeStart } from "../../../packages/core/life-start-scenario.ts";
import { lifeHome } from "../../../packages/core/life-worlds.ts";
import { loadLifeClock } from "./life-clock-storage.ts";
import {
  inspectLogistics,
  nextLogisticsWage,
} from "./life-logistics-storage.ts";
import { loadLifeWallet } from "./life-wallet-storage.ts";
import "./life-hud-quest.css";

type Props = {
  character: LifeCharacter;
  worldId: string;
  storage: Pick<Storage, "getItem" | "setItem">;
  refreshToken: number;
  orientation?: boolean;
  onTargetChange?: (worldId: string, target?: string) => void;
  map?: (target: string | undefined) => ReactNode;
};

type Objective = {
  title: string;
  hint: string;
  target?: string;
};

const firstLogisticsRoute = {
  "pek-arrivals": { door: "taxi", to: "dongcheng" },
  dongzhimen: { door: "east-street", to: "dongcheng" },
  hotel: { door: "leave-lobby", to: "dongcheng" },
  dongcheng: { door: "to-hutong", to: "hutong" },
  hutong: { door: "marketside", to: logisticsTargets.world },
} as const;

function firstCommuteObjective(
  character: LifeCharacter,
  worldId: string,
  storage: Props["storage"],
): Objective | undefined {
  if (
    character.destination !== "china" ||
    character.role !== "logistics" ||
    ((worldId === "pek-arrivals" || worldId === "dongzhimen") &&
      character.beginning !== "arrival") ||
    !Object.hasOwn(firstLogisticsRoute, worldId)
  )
    return;
  const leg = firstLogisticsRoute[worldId as keyof typeof firstLogisticsRoute];
  const door = worldById
    .get(worldId)
    ?.entities.find(
      (item) =>
        item.kind === "portal" &&
        item.id === leg.door &&
        item.target === leg.to,
    );
  if (!door?.label) return;
  // Eligibility comes from the same schedule and saved shift as Tôn Mỹ's
  // market panel. The destination scope is only for a read, never a move.
  const shift = inspectLogistics(
    { destination: "china", role: "logistics", world: logisticsTargets.world },
    storage,
  );
  if (shift.state !== "open" || shift.day !== 1 || shift.phase !== undefined)
    return;
  return {
    title: door.label,
    target: door.id,
    hint: `Hãy chọn lối “${door.label}” trong khung chơi để đến chợ nhận việc từ Tôn Mỹ.`,
  };
}

function currentObjective({
  character,
  worldId,
  orientation = false,
  storage,
}: Omit<Props, "refreshToken">): Objective {
  const { destination, role, beginning } = character;
  const scope = { destination, world: worldId, role };

  if (
    destination === "china" &&
    role === "logistics" &&
    worldId === logisticsTargets.world
  ) {
    const shift = inspectLogistics(scope, storage);
    if (shift.state === "open") {
      const product = shift.product === "sugar" ? "đường trắng" : "muối";
      if (shift.phase === undefined)
        return {
          title: "Nhận yêu cầu đóng gói",
          target: logisticsTargets.npc,
          hint: "Hãy gặp Tôn Mỹ ở sạp trái cây để nhận yêu cầu của ca này.",
        };
      if (shift.phase === "accepted")
        return {
          title: "Chọn nhãn hàng",
          target: logisticsTargets.station,
          hint: `Hãy đến bàn đóng gói và chọn nhãn cho túi ${product}.`,
        };
      if (shift.phase === "labeled" && shift.product === "sugar")
        return {
          title: "Cân túi đường trắng",
          target: logisticsTargets.scale,
          hint: "Hãy đến trạm cân và cân đủ 500 g đường trắng.",
        };
      if (shift.phase !== "handed-off")
        return {
          title: "Bàn giao đơn hàng",
          target: logisticsTargets.npc,
          hint: `Hãy mang túi ${product} đến cho Tôn Mỹ.`,
        };
    }
    if (nextLogisticsWage(scope, storage) !== undefined)
      return {
        title: "Nhận tiền công",
        target: logisticsTargets.npc,
        hint: "Hãy gặp Tôn Mỹ để nhận khoản tiền công cho ca đã hoàn thành.",
      };
    return {
      title: "Ca logistics",
      hint:
        shift.state === "open"
          ? "Bạn đã bàn giao đơn hàng của ca này. Bạn có thể tiếp tục khám phá chợ."
          : shift.state === "unavailable"
            ? "Chưa đọc được tiến độ ca làm. Bạn có thể kiểm tra lại ở quầy Tôn Mỹ."
            : "Hiện chưa đến giờ nhận việc. Hãy xem lịch Life để biết giờ ca tiếp theo.",
    };
  }

  if (
    destination === "china" &&
    role === "hospitality" &&
    worldId === lifeHotelTrainingTarget.world
  ) {
    const clock = loadLifeClock(scope, storage);
    const offer = getLifeHotelTrainingOffer(
      { ...scope, mode: "life", npc: lifeHotelTrainingTarget.npc },
      clock.state === "saved"
        ? clock.clock
        : clock.state === "empty"
          ? createLifeClock(480)
          : undefined,
    );
    const wallet = offer ? loadLifeWallet(scope, storage) : undefined;
    const paid =
      wallet?.state === "saved" &&
      wallet.inventory.applied.includes(`life-wage-${offer?.shiftId}`);
    return {
      title: "Thực hành tại quầy lễ tân",
      hint: paid
        ? "Bạn đã nhận tiền công của ca này. Bạn có thể gặp Vương Lệ để luyện thêm."
        : offer
          ? "Hãy gặp Vương Lệ để nhận ca và luyện hội thoại nhận phòng."
          : "Hãy xem lịch Life để biết khi nào bạn có thể nhận ca tại quầy lễ tân.",
    };
  }

  const work = roleObjective(character, worldId, storage, orientation);
  if (work) return work;
  const commute = firstCommuteObjective(character, worldId, storage);
  if (commute) return commute;

  if (worldId === lifeHome.world)
    return {
      title: "Sinh hoạt tại căn hộ",
      hint: "Bạn có thể xem hồ sơ thuê nhà hoặc khám phá các vật dụng trong căn hộ.",
    };
  const start = resolveLifeStart(destination, beginning, role);
  if (worldId === start.world && beginning === "arrival")
    return {
      title: start.title,
      hint:
        destination === "china"
          ? "Bạn có thể đọc biển chỉ dẫn và tìm lối ra khỏi khu vực đến."
          : "Bạn có thể đọc biển chỉ dẫn trong ga và tìm lối ra phố.",
    };
  return {
    title: "Khám phá khu vực",
    hint: "Hãy chọn người, vật dụng hoặc lối đi trên bản đồ để tương tác.",
  };
}

export function LifeHudQuest({
  character,
  worldId,
  orientation = false,
  storage,
  refreshToken,
  map,
  onTargetChange,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  // Position updates do not require another read of the stored shift.
  const objective = useMemo(
    () => currentObjective({ character, worldId, storage, orientation }),
    [character, worldId, storage, refreshToken, orientation],
  );
  useEffect(() => {
    onTargetChange?.(worldId, objective.target);
  }, [worldId, objective.target, onTargetChange]);
  return (
    <>
      <aside className="life-hud-quest" aria-label="Nhiệm vụ hiện tại">
        <details
          open={expanded}
          onToggle={(event) => setExpanded(event.currentTarget.open)}
        >
          <summary>
            <svg
              className="life-quest-compass"
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              focusable="false"
            >
              <circle
                cx="12"
                cy="12"
                r="8.25"
                stroke="currentColor"
                strokeWidth="1.3"
              />
              <path
                d="m15.8 8.2-2.3 5.3-5.3 2.3 2.3-5.3z"
                fill="currentColor"
              />
              <path
                d="M12 2v2m10 8h-2M12 22v-2M2 12h2"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
            <span className="life-hud-quest-label">Nhiệm vụ</span>
            <strong>{objective.title}</strong>
          </summary>
          <p>{objective.hint}</p>
        </details>
      </aside>
      {map?.(objective.target)}
    </>
  );
}
