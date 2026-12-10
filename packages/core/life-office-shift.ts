import { lifeOffice } from "./life-office-world.ts";

export const officeShiftTargets = {
  world: lifeOffice.world,
  coworker: lifeOffice.coworker,
  board: lifeOffice.meetingBoard,
} as const;

export const officeShiftRequest = {
  originalTime: "15:00",
  requestedTime: "16:00",
  zh: "请把下午三点的会议改到下午四点，并预订一间空着的会议室。订好以后，请告诉我房间号。",
  pinyin:
    "Qǐng bǎ xiàwǔ sān diǎn de huìyì gǎi dào xiàwǔ sì diǎn, bìng yùdìng yì jiān kòngzhe de huìyìshì. Dìng hǎo yǐhòu, qǐng gàosu wǒ fángjiānhào.",
  vi: "Bạn hãy dời cuộc họp từ 15:00 sang 16:00 và đặt một phòng họp còn trống. Khi đặt xong, bạn hãy báo lại cho tôi số phòng.",
} as const;

export const officeShiftTimes = [
  { id: "15:00", zh: "下午三点", pinyin: "xiàwǔ sān diǎn", vi: "15:00" },
  { id: "16:00", zh: "下午四点", pinyin: "xiàwǔ sì diǎn", vi: "16:00" },
] as const;
type Time = (typeof officeShiftTimes)[number]["id"];

export const officeShiftRooms = [
  {
    id: "201",
    zh: "201号会议室",
    pinyin: "èr líng yī hào huìyìshì",
    vi: "Phòng họp 201",
    occupied: ["16:00"],
  },
  {
    id: "302",
    zh: "302号会议室",
    pinyin: "sān líng èr hào huìyìshì",
    vi: "Phòng họp 302",
    occupied: ["15:00"],
  },
] as const satisfies readonly {
  id: string;
  zh: string;
  pinyin: string;
  vi: string;
  occupied: readonly Time[];
}[];
type Room = (typeof officeShiftRooms)[number]["id"];

export function officeShiftAvailability(room: Room, time: Time) {
  const slot = officeShiftRooms.find(({ id }) => id === room);
  if (!slot || !officeShiftTimes.some(({ id }) => id === time)) return;
  return slot.occupied.some((occupiedTime) => occupiedTime === time)
    ? "occupied"
    : "available";
}

export const officeShiftReports = [
  {
    id: "confirmed",
    room: "302",
    time: "16:00",
    zh: "我已经把会议改到下午四点，并预订了302号会议室。",
    pinyin:
      "Wǒ yǐjīng bǎ huìyì gǎi dào xiàwǔ sì diǎn, bìng yùdìng le sān líng èr hào huìyìshì.",
    vi: "Tôi đã dời cuộc họp sang 16:00 và đặt phòng họp 302.",
  },
  {
    id: "wrong-time",
    room: "302",
    time: "15:00",
    zh: "我已经预订了下午三点的302号会议室。",
    pinyin: "Wǒ yǐjīng yùdìng le xiàwǔ sān diǎn de sān líng èr hào huìyìshì.",
    vi: "Tôi đã đặt phòng họp 302 cho khung giờ 15:00.",
  },
  {
    id: "wrong-room",
    room: "201",
    time: "16:00",
    zh: "我已经把会议改到下午四点，并预订了201号会议室。",
    pinyin:
      "Wǒ yǐjīng bǎ huìyì gǎi dào xiàwǔ sì diǎn, bìng yùdìng le èr líng yī hào huìyìshì.",
    vi: "Tôi đã dời cuộc họp sang 16:00 và đặt phòng họp 201.",
  },
] as const satisfies readonly {
  id: string;
  room: Room;
  time: Time;
  zh: string;
  pinyin: string;
  vi: string;
}[];

export const officeShiftCompletion = {
  zh: "好，谢谢。会议改到下午四点，在302号会议室举行。",
  pinyin:
    "Hǎo, xièxie. Huìyì gǎi dào xiàwǔ sì diǎn, zài sān líng èr hào huìyìshì jǔxíng.",
  vi: "Được, cảm ơn bạn. Cuộc họp sẽ diễn ra lúc 16:00 tại phòng họp 302.",
} as const;

const stages = [
  "available",
  "requested",
  "board-read",
  "booked",
  "completed",
] as const;
export type OfficeShiftStage = (typeof stages)[number];

export function parseOfficeShiftStage(
  value: unknown,
): OfficeShiftStage | undefined {
  return stages.find((stage) => stage === value);
}

export const officeShiftRole = "office" as const;

export type OfficeShiftScope = {
  mode: string;
  destination: string;
  world: string;
  role: string;
};

export function isOfficeShiftEligible(scope: OfficeShiftScope) {
  return (
    scope.mode === "life" &&
    scope.destination === "china" &&
    scope.world === officeShiftTargets.world &&
    scope.role === officeShiftRole
  );
}

export type OfficeShiftAction =
  | { at: typeof officeShiftTargets.coworker; type: "receive" }
  | { at: typeof officeShiftTargets.board; type: "read-board" }
  | {
      at: typeof officeShiftTargets.board;
      type: "book";
      room: Room;
      time: Time;
    }
  | {
      at: typeof officeShiftTargets.coworker;
      type: "report";
      choice: (typeof officeShiftReports)[number]["id"];
    };

export function nextOfficeShiftStage(
  scope: OfficeShiftScope,
  stage: OfficeShiftStage,
  action: OfficeShiftAction,
) {
  if (!isOfficeShiftEligible(scope)) return { state: "unavailable" } as const;
  if (action.at === officeShiftTargets.coworker) {
    if (stage === "available" && action.type === "receive")
      return { state: "saved", stage: "requested" } as const;
    if (stage === "booked" && action.type === "report") {
      const report = officeShiftReports.find(({ id }) => id === action.choice);
      if (!report) return { state: "changed" } as const;
      if (report.time !== officeShiftRequest.requestedTime)
        return {
          state: "wrong",
          reason: "report-time",
          feedback:
            "Câu này nói cuộc họp lúc 15:00. Bạn hãy báo cho Lý Mai giờ họp mới là 16:00.",
        } as const;
      if (officeShiftAvailability(report.room, report.time) !== "available")
        return {
          state: "wrong",
          reason: "report-room",
          feedback:
            "Câu này nói bạn đã đặt phòng họp 201. Bạn đã đặt phòng họp 302, nên hãy báo đúng số phòng.",
        } as const;
      return { state: "saved", stage: "completed" } as const;
    }
  }
  if (action.at === officeShiftTargets.board) {
    if (stage === "requested" && action.type === "read-board")
      return { state: "saved", stage: "board-read" } as const;
    if (stage === "board-read" && action.type === "book") {
      const availability = officeShiftAvailability(action.room, action.time);
      if (!availability) return { state: "changed" } as const;
      if (action.time !== officeShiftRequest.requestedTime)
        return {
          state: "wrong",
          reason: "time",
          feedback:
            "15:00 là giờ họp ban đầu. Lý Mai muốn dời cuộc họp sang 16:00.",
        } as const;
      if (availability !== "available")
        return {
          state: "wrong",
          reason: "occupied",
          feedback:
            "Phòng họp 201 đã có người đặt lúc 16:00. Bạn hãy chọn phòng còn trống.",
        } as const;
      return { state: "saved", stage: "booked" } as const;
    }
  }
  return { state: "changed" } as const;
}
