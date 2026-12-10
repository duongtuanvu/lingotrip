import type { LifeCharacter } from "../../../packages/core/life-character.ts";
import {
  readLifeCalendar,
  type LifeClock,
} from "../../../packages/core/life-clock.ts";
import {
  factoryQualityDay,
  factoryQualityTargets,
} from "../../../packages/core/life-factory-quality.ts";
import { decodeFactoryQuarantine } from "../../../packages/core/life-factory-quarantine.ts";
import { factoryQuarantineKey } from "./life-factory-quarantine-storage.ts";
import type { CareerJournalView } from "./life-career-journal.ts";
import { readFactoryQualitySnapshot } from "./life-factory-quality-storage.ts";

type Scope = Readonly<Pick<LifeCharacter, "destination" | "role">>;
type ReadStorage = Pick<Storage, "getItem">;
const title = "Kiểm tra nhãn thùng giấy";
const unavailable = { state: "unavailable", title } as const;
const nextShift = "Hãy xem lịch làm rồi gặp quản ca Lâm trong ca tiếp theo.";

/** Show only the saved factory activity, including outside its playable shift. */
export function readFactoryCareerJournal(
  { destination, role }: Scope,
  source: ReadStorage,
  clock: LifeClock,
): CareerJournalView {
  if (destination !== "china" || role !== "factory") return { state: "hidden" };
  try {
    const saved = readFactoryQualitySnapshot(source);
    if (!saved) return unavailable;
    const { attempt, completion } = saved;
    const { day } = readLifeCalendar(clock);
    if ((attempt && attempt.day > day) || (completion && completion.day > day))
      return unavailable;

    const active = factoryQualityDay(
      {
        mode: "life",
        destination,
        world: factoryQualityTargets.world,
        role,
      },
      clock,
    );
    if (attempt) {
      const inspected = [1, 2, 4, 8].filter(
        (bit) => attempt.inspectedMask & bit,
      ).length;
      const next = !active
        ? nextShift
        : attempt.day !== day
          ? "Gặp quản ca Lâm để nhận yêu cầu cho ca hiện tại."
          : inspected === 4
            ? "Quay lại gặp quản ca Lâm để báo cáo số thùng, vị trí và lý do nhãn sai."
            : "Đến bàn kiểm tra để đọc nhãn trên các thùng giấy còn lại.";
      return {
        title,
        state: "in-progress",
        detail: `Bạn đã đọc nhãn trên ${inspected} trong 4 thùng giấy.`,
        next,
        day: attempt.day,
      };
    }
    if (completion) {
      const raw = source.getItem(factoryQuarantineKey);
      const held =
        raw === null ? null : decodeFactoryQuarantine(JSON.parse(raw));
      const holdTitle = "Xử lý thùng giấy có nhãn sai";
      if (held === undefined || (held && held.day > completion.day))
        return { title: holdTitle, state: "unavailable" };
      if (held?.day === completion.day) {
        if (held.stage === "reported")
          return {
            title: holdTitle,
            state: "completed",
            detail: `Bạn đã tạm giữ thùng số ${held.box} và báo quản ca Lâm.`,
            day: held.day,
          };
        const steps = {
          received: "Đến bàn kiểm tra và chọn thùng có nhãn sai.",
          carrying: "Đặt thùng vào khu vực chờ xử lý.",
          parked: "Gặp quản ca Lâm và báo cách xử lý.",
        };
        return {
          title: holdTitle,
          state: "in-progress",
          detail:
            held.stage === "received"
              ? "Bạn đã nhận yêu cầu tạm giữ thùng có nhãn sai."
              : `Bạn đã chọn thùng số ${held.box} có nhãn sai.`,
          next: held.day === day && active ? steps[held.stage] : nextShift,
          day: held.day,
        };
      }
      return {
        title,
        state: "completed",
        detail: "Bạn đã báo cáo đúng kết quả kiểm tra nhãn thùng giấy.",
        day: completion.day,
      };
    }
    return {
      title,
      state: active ? "available" : "not-started",
      detail: "Bạn chưa nhận yêu cầu kiểm tra bốn thùng giấy.",
      next: active
        ? "Gặp quản ca Lâm để nhận yêu cầu kiểm tra nhãn."
        : nextShift,
    };
  } catch {
    return unavailable;
  }
}
