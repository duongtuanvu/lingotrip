import type { LifeCharacter } from "../../../packages/core/life-character.ts";
import {
  readLifeCalendar,
  type LifeClock,
} from "../../../packages/core/life-clock.ts";
import {
  factoryQualityDay,
  factoryQualityTargets,
} from "../../../packages/core/life-factory-quality.ts";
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
    if (completion)
      return {
        title,
        state: "completed",
        detail: "Bạn đã báo cáo đúng kết quả kiểm tra nhãn thùng giấy.",
        day: completion.day,
      };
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
