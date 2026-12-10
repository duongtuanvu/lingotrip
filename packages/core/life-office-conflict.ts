import {
  isOfficeShiftEligible,
  officeShiftTargets,
  type OfficeShiftScope,
} from "./life-office-shift.ts";

export const officeConflictTargets = officeShiftTargets;
export const officeConflictRequest = {
  zh: "302号会议室下午四点要检查设备。您可以换到204号会议室，也可以把会议推迟到下午四点半。请确认新的安排。",
  pinyin:
    "Sān líng èr hào huìyìshì xiàwǔ sì diǎn yào jiǎnchá shèbèi. Nín kěyǐ huàn dào èr líng sì hào huìyìshì, yě kěyǐ bǎ huìyì tuīchí dào xiàwǔ sì diǎn bàn. Qǐng quèrèn xīn de ānpái.",
  vi: "Nhân viên sẽ kiểm tra thiết bị trong phòng họp 302 lúc 16:00. Bạn có thể chuyển sang phòng họp 204 hoặc lùi cuộc họp đến 16:30. Bạn hãy xác nhận lịch mới.",
} as const;
export const officeConflictSlots = {
  "keep-original": {
    room: "302",
    time: "16:00",
    available: false,
    note: "Phòng họp 302 không trống lúc 16:00 vì cần kiểm tra thiết bị.",
  },
  "change-room": {
    room: "204",
    time: "16:00",
    available: true,
    note: "Giờ họp không đổi. Lý Mai sẽ báo cho người tham dự biết số phòng mới.",
  },
  "change-time": {
    room: "302",
    time: "16:30",
    available: true,
    note: "Phòng họp không đổi. Lý Mai sẽ báo cho người tham dự biết giờ họp mới.",
  },
} as const;
type Branch = "change-room" | "change-time";
type Choice = keyof typeof officeConflictSlots;
export const officeConflictReports = {
  "change-room": {
    zh: "会议还是下午四点开始，地点改到204号会议室。",
    pinyin:
      "Huìyì háishì xiàwǔ sì diǎn kāishǐ, dìdiǎn gǎi dào èr líng sì hào huìyìshì.",
    vi: "Cuộc họp vẫn bắt đầu lúc 16:00, nhưng địa điểm chuyển sang phòng họp 204.",
  },
  "change-time": {
    zh: "会议推迟到下午四点半，地点还是302号会议室。",
    pinyin:
      "Huìyì tuīchí dào xiàwǔ sì diǎn bàn, dìdiǎn háishì sān líng èr hào huìyìshì.",
    vi: "Cuộc họp lùi đến 16:30 và vẫn diễn ra tại phòng họp 302.",
  },
  "keep-original": {
    zh: "会议还是下午四点在302号会议室举行。",
    pinyin: "Huìyì háishì xiàwǔ sì diǎn zài sān líng èr hào huìyìshì jǔxíng.",
    vi: "Cuộc họp vẫn diễn ra lúc 16:00 tại phòng họp 302.",
  },
} as const;
export type OfficeConflictProgress =
  | { stage: "available" | "requested" | "board-read" }
  | { stage: "selected" | "completed"; branch: Branch };
export const initialOfficeConflict: OfficeConflictProgress = {
  stage: "available",
};
export function parseOfficeConflict(
  input: unknown,
): OfficeConflictProgress | undefined {
  if (!input || typeof input !== "object") return;
  const { stage, branch } = input as Record<string, unknown>;
  if (stage === "available" || stage === "requested" || stage === "board-read")
    return branch === undefined ? { stage } : undefined;
  if (
    (stage === "selected" || stage === "completed") &&
    (branch === "change-room" || branch === "change-time")
  )
    return { stage, branch };
}
export type OfficeConflictAction =
  | { at: typeof officeConflictTargets.coworker; type: "receive" }
  | { at: typeof officeConflictTargets.board; type: "read-board" }
  | { at: typeof officeConflictTargets.board; type: "select"; choice: Choice }
  | {
      at: typeof officeConflictTargets.coworker;
      type: "report";
      choice: Choice;
    };
export function nextOfficeConflict(
  scope: OfficeShiftScope,
  completedH14: boolean,
  progress: OfficeConflictProgress,
  action: OfficeConflictAction,
) {
  const saved = (value: OfficeConflictProgress) =>
    ({ state: "saved", value }) as const;
  if (!completedH14 || !isOfficeShiftEligible(scope))
    return { state: "unavailable" } as const;
  if (
    progress.stage === "available" &&
    action.at === officeConflictTargets.coworker &&
    action.type === "receive"
  )
    return saved({ stage: "requested" });
  if (
    progress.stage === "requested" &&
    action.at === officeConflictTargets.board &&
    action.type === "read-board"
  )
    return saved({ stage: "board-read" });
  if (
    progress.stage === "board-read" &&
    action.at === officeConflictTargets.board &&
    action.type === "select"
  ) {
    if (action.choice === "keep-original")
      return {
        state: "wrong",
        feedback: officeConflictSlots[action.choice].note,
      } as const;
    if (action.choice === "change-room" || action.choice === "change-time")
      return saved({ stage: "selected", branch: action.choice });
  }
  if (
    progress.stage === "selected" &&
    action.at === officeConflictTargets.coworker &&
    action.type === "report"
  ) {
    if (action.choice === progress.branch)
      return saved({ stage: "completed", branch: progress.branch });
    if (Object.hasOwn(officeConflictReports, action.choice))
      return {
        state: "wrong",
        feedback:
          progress.branch === "change-room"
            ? "Bạn đã giữ giờ họp 16:00 và chuyển sang phòng họp 204. Hãy báo đủ giờ và số phòng."
            : "Bạn đã giữ phòng họp 302 và lùi giờ họp đến 16:30. Hãy báo đủ giờ và số phòng.",
      } as const;
  }
  return { state: "changed" } as const;
}
