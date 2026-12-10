import {
  isStudentOrientationContext,
  studentOrientationTargets,
  type StudentOrientationContext,
} from "./life-student-orientation.ts";

export const studentClassroomTargets = {
  world: studentOrientationTargets.world,
  guide: studentOrientationTargets.guide,
  notice: studentOrientationTargets.notice,
} as const;

export const studentClassroomBrief = {
  zh: "你是第二组的学生。上课地点有变动。请看通知，再来告诉我你要去哪个教室。",
  pinyin:
    "Nǐ shì dì èr zǔ de xuésheng. Shàngkè dìdiǎn yǒu biàndòng. Qǐng kàn tōngzhī, zài lái gàosu wǒ nǐ yào qù nǎ ge jiàoshì.",
  vi: "Em thuộc nhóm 2. Địa điểm học có thay đổi. Em hãy đọc thông báo rồi quay lại cho chị biết em sẽ đến phòng học nào.",
} as const;

export const studentClassroomNotice = {
  zh: "第一组仍在201教室上课。第二组从201教室改到305教室上课。",
  pinyin:
    "Dì yī zǔ réng zài èr líng yī jiàoshì shàngkè. Dì èr zǔ cóng èr líng yī jiàoshì gǎi dào sān líng wǔ jiàoshì shàngkè.",
  vi: "Nhóm 1 vẫn học ở phòng 201. Nhóm 2 chuyển từ phòng 201 sang phòng 305.",
} as const;

export const studentClassroomChoices = [
  { id: "group-one", group: 1, room: "201", vi: "Nhóm 1, phòng học 201" },
  { id: "old-room", group: 2, room: "201", vi: "Nhóm 2, phòng học 201" },
  { id: "updated", group: 2, room: "305", vi: "Nhóm 2, phòng học 305" },
] as const;

export const studentClassroomReports = [
  {
    id: "old-room",
    zh: "我是第二组的，我要去201教室上课。",
    pinyin: "Wǒ shì dì èr zǔ de, wǒ yào qù èr líng yī jiàoshì shàngkè.",
  },
  {
    id: "updated",
    zh: "我是第二组的，我要去305教室上课。",
    pinyin: "Wǒ shì dì èr zǔ de, wǒ yào qù sān líng wǔ jiàoshì shàngkè.",
  },
  {
    id: "group-one",
    zh: "我是第一组的，我要去201教室上课。",
    pinyin: "Wǒ shì dì yī zǔ de, wǒ yào qù èr líng yī jiàoshì shàngkè.",
  },
] as const;

const stages = [
  "available",
  "requested",
  "notice-read",
  "location-selected",
  "completed",
] as const;
export type StudentClassroomStage = (typeof stages)[number];
export type StudentClassroomScope = StudentOrientationContext & {
  mode: "life" | "travel";
};
type Choice = (typeof studentClassroomChoices)[number]["id"];
export type StudentClassroomAction =
  | { type: "receive" | "defer"; at: typeof studentClassroomTargets.guide }
  | { type: "read-notice"; at: typeof studentClassroomTargets.notice }
  | {
      type: "choose";
      at: typeof studentClassroomTargets.notice;
      choice: Choice;
    }
  | {
      type: "report";
      at: typeof studentClassroomTargets.guide;
      choice: Choice;
    };

export function isStudentClassroomScope(scope: StudentClassroomScope) {
  return scope.mode === "life" && isStudentOrientationContext(scope);
}

export function decodeStudentClassroom(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  const { version, stage } = value as Record<string, unknown>;
  if (version === 1)
    return stages.find((entry) => entry !== "available" && entry === stage);
}

export function nextStudentClassroomStage(
  scope: StudentClassroomScope,
  orientationCompleted: boolean,
  stage: StudentClassroomStage,
  action: StudentClassroomAction,
) {
  if (!isStudentClassroomScope(scope) || orientationCompleted !== true)
    return { state: "locked" } as const;

  if (action.at === studentClassroomTargets.guide) {
    if (stage === "available" && action.type === "receive")
      return { state: "saved", stage: "requested" } as const;
    if (stage !== "completed" && action.type === "defer")
      return {
        state: "deferred",
        feedback:
          "Em có thể quay lại khi đã sẵn sàng. Chị Lan chưa ghi nhận thông tin nào.",
      } as const;
  }
  if (
    stage === "requested" &&
    action.type === "read-notice" &&
    action.at === studentClassroomTargets.notice
  )
    return { state: "saved", stage: "notice-read" } as const;

  const selecting =
    stage === "notice-read" &&
    action.type === "choose" &&
    action.at === studentClassroomTargets.notice;
  const reporting =
    stage === "location-selected" &&
    action.type === "report" &&
    action.at === studentClassroomTargets.guide;
  if (!selecting && !reporting) return { state: "changed" } as const;
  const selected = studentClassroomChoices.find(
    ({ id }) => id === action.choice,
  );
  if (!selected) return { state: "changed" } as const;
  if (selected.group !== 2)
    return {
      state: "wrong",
      feedback: "第一组 nghĩa là nhóm 1. Em thuộc 第二组, tức là nhóm 2.",
    } as const;
  if (selected.room !== "305")
    return {
      state: "wrong",
      feedback:
        "Phòng 201 là phòng cũ của nhóm 2. Trên biển, 改到305教室 nghĩa là chuyển sang phòng học 305.",
    } as const;

  return selecting
    ? ({ state: "saved", stage: "location-selected" } as const)
    : ({ state: "saved", stage: "completed" } as const);
}
