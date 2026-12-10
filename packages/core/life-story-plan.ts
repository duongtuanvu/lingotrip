import { lifeGoals, readLifeCharacter } from "./life-character.ts";

export type LifeStoryEvidence = Readonly<{
  logisticsPaid: boolean;
  marketMet: boolean;
  officeReported: boolean;
  officeHelped: boolean;
  officeConflict: boolean;
  mealCooked: boolean;
}>;

const activity = {
  "logistics-paid": {
    title: "Hoàn thành ca logistics ở chợ",
    detail:
      "Bạn hãy gặp Tôn Mỹ ở chợ Bắc Kinh và dán đúng nhãn cho kiện hàng. Nếu cô ấy yêu cầu chuẩn bị đường trắng, bạn hãy cân đủ 500 gam đường. Sau khi bàn giao kiện hàng cho cô ấy, bạn có thể nhận tiền công của ca đó.",
  },
  "market-met": {
    title: "Gặp Tôn Mỹ bên sạp trái cây",
    detail:
      "Bạn có thể hẹn gặp Tôn Mỹ bên sạp trái cây và đến đúng khung giờ đã chọn.",
  },
  "office-reported": {
    title: "Báo lại lịch họp cho Lý Mai",
    detail:
      "Bạn hãy gặp Lý Mai ở Văn phòng Đông Thành, tìm phòng còn trống trên bảng lịch rồi báo lại giờ họp và số phòng bằng tiếng Trung.",
  },
  "office-helped": {
    title: "Giúp Lý Mai tìm biên bản cuộc họp",
    detail:
      "Nếu muốn giúp Lý Mai, bạn hãy đọc nhãn tiếng Trung trên tủ hồ sơ, lấy đúng tập biên bản và mang lại cho cô ấy.",
  },
  "office-conflict": {
    title: "Xử lý lịch phòng họp bị trùng",
    detail:
      "Bạn có thể đổi phòng hoặc đổi giờ họp trên bảng lịch, sau đó báo phương án đã chọn cho Lý Mai.",
  },
  "meal-cooked": {
    title: "Tự nấu một bữa tại căn hộ",
    detail:
      "Bạn hãy mua hai quả cà chua và hai quả trứng gà ở chợ. Nếu chưa thuê căn hộ ở Đông Thành, bạn có thể nhận tiền công ở chợ trước. Khi đã thuê căn hộ, bạn hãy dùng bếp để làm món trứng xào cà chua.",
  },
} as const;

type StepId = keyof typeof activity;
type Role = "logistics" | "office";
type Goal = keyof typeof lifeGoals;

export type LifeStoryPlan = Readonly<{
  heading: string;
  intro: string;
  goalLabel: string;
  steps: readonly Readonly<{
    id: StepId;
    title: string;
    detail: string;
    complete: boolean;
  }>[];
}>;

const order = {
  logistics: {
    career: ["logistics-paid", "market-met", "meal-cooked"],
    friends: ["market-met", "logistics-paid", "meal-cooked"],
    independence: ["meal-cooked", "logistics-paid", "market-met"],
  },
  office: {
    career: ["office-reported", "office-conflict", "office-helped"],
    friends: ["office-helped", "office-reported", "office-conflict"],
    independence: ["office-conflict", "office-reported", "office-helped"],
  },
} as const satisfies Record<Role, Record<Goal, readonly StepId[]>>;

const starts = {
  logistics: {
    arrival:
      "Hành trình của bạn bắt đầu ở sân bay Bắc Kinh. Khi đã quen đường ra phố, bạn có thể đến chợ để nhận ca làm đầu tiên.",
    settling:
      "Hành trình của bạn bắt đầu ở sảnh khách sạn. Khi đã sẵn sàng, bạn có thể rời khách sạn và gặp Tôn Mỹ ở chợ.",
  },
  office: {
    arrival:
      "Hành trình của bạn bắt đầu ở sân bay Bắc Kinh. Khi đã quen đường ra phố, bạn có thể ghé Văn phòng Đông Thành để gặp Lý Mai.",
    settling:
      "Hành trình của bạn bắt đầu ở Văn phòng Đông Thành. Bạn có thể hỏi Lý Mai về lịch họp hoặc ra phố làm quen với khu mình sẽ sống.",
  },
} as const;

/** A read-only plan, derived each time from the current profile and validated gameplay evidence. */
export function planLifeStory(
  character: unknown,
  evidence: LifeStoryEvidence,
): LifeStoryPlan | undefined {
  const c = readLifeCharacter(character);
  if (
    c?.destination !== "china" ||
    (c.role !== "logistics" && c.role !== "office")
  )
    return;

  const paid = evidence?.logisticsPaid === true;
  const reported = evidence?.officeReported === true;
  const completion: Record<StepId, boolean> = {
    "logistics-paid": paid,
    "market-met": paid && evidence?.marketMet === true,
    "office-reported": reported,
    "office-helped": reported && evidence?.officeHelped === true,
    "office-conflict": reported && evidence?.officeConflict === true,
    "meal-cooked": evidence?.mealCooked === true,
  };
  const prerequisite: Partial<Record<StepId, string>> = {};
  if (!paid)
    prerequisite["market-met"] =
      "Sau khi đã bàn giao hàng và nhận tiền công, bạn có thể hẹn gặp Tôn Mỹ vào một ngày làm việc sau đó.";
  if (!reported) {
    prerequisite["office-helped"] =
      "Bạn hãy báo lại lịch họp của ca đầu. Sau đó, bạn có thể quay lại hỏi Lý Mai xem cô ấy có cần bạn tìm biên bản không.";
    prerequisite["office-conflict"] =
      "Bạn hãy báo lại lịch họp của ca đầu trước khi nhận yêu cầu xử lý lịch bị trùng từ Lý Mai.";
  }

  return {
    heading: "Kế hoạch cuộc sống",
    intro: starts[c.role][c.beginning],
    goalLabel: lifeGoals[c.goal],
    steps: order[c.role][c.goal].map((id) => ({
      id,
      title: activity[id].title,
      detail: prerequisite[id] ?? activity[id].detail,
      complete: completion[id],
    })),
  };
}
