import {
  officeShiftRole,
  officeShiftTargets,
} from "../../../packages/core/life-office-shift.ts";
import { officeConflictSlots } from "../../../packages/core/life-office-conflict.ts";
import { readOfficeConflict } from "./life-office-conflict-storage.ts";
import { readOfficeShift } from "./life-office-shift-storage.ts";

export const officeJournalActivity = {
  title: "Dời lịch họp và đặt phòng",
  world: officeShiftTargets.world,
} as const;

export function readOfficeJournal(
  { destination, role }: Readonly<{ destination: string; role: string }>,
  source: Pick<Storage, "getItem">,
) {
  if (destination !== "china" || role !== officeShiftRole)
    return { state: "hidden" } as const;

  const { title, world } = officeJournalActivity;
  const storage = {
    getItem: (key: string) => source.getItem(key),
    setItem() {
      throw new Error("Office journal is read-only");
    },
  };
  const scope = { mode: "life", destination, role, world };
  const progress = readOfficeShift(scope, storage);
  if (progress.state !== "ready")
    return { title, state: "unavailable" } as const;

  // The office save records no date. Neither the current clock day nor the
  // next shift's day can stand in for the actual completion day.
  switch (progress.stage) {
    case "available":
      return {
        title,
        state: "available",
        detail: "Bạn chưa nhận yêu cầu dời cuộc họp.",
        next: "Gặp Lý Mai tại Văn phòng Đông Thành để nhận yêu cầu.",
      } as const;
    case "requested":
      return {
        title,
        state: "in-progress",
        detail: "Lý Mai muốn dời cuộc họp từ 15:00 sang 16:00.",
        next: "Đến Bảng lịch phòng họp để xem phòng nào còn trống lúc 16:00.",
      } as const;
    case "board-read":
      return {
        title,
        state: "in-progress",
        detail: "Bạn đã xem lịch phòng họp nhưng chưa đặt phòng.",
        next: "Chọn một phòng họp còn trống lúc 16:00 trên bảng lịch.",
      } as const;
    case "booked":
      return {
        title,
        state: "in-progress",
        detail: "Bạn đã đặt phòng họp 302 cho khung giờ 16:00.",
        next: "Quay lại gặp Lý Mai để báo giờ họp mới và số phòng.",
      } as const;
    case "completed": {
      const followUp = readOfficeConflict(scope, storage);
      const followUpTitle = "Xử lý trùng lịch phòng họp";
      if (followUp.state !== "ready")
        return { title: followUpTitle, state: "unavailable" } as const;
      if (followUp.progress.stage !== "available") {
        if (followUp.progress.stage === "completed") {
          const slot = officeConflictSlots[followUp.progress.branch];
          return {
            title: followUpTitle,
            state: "completed",
            detail: `Lý Mai đã xác nhận cuộc họp lúc ${slot.time} tại phòng họp ${slot.room}.`,
            next: slot.note,
          } as const;
        }
        return {
          title: followUpTitle,
          state: "in-progress",
          detail: "Bạn đang xử lý lịch họp trùng giờ kiểm tra thiết bị.",
          next:
            followUp.progress.stage === "selected"
              ? "Quay lại gặp Lý Mai để báo giờ và phòng họp mới."
              : "Đến Bảng lịch phòng họp để kiểm tra phương án đổi giờ hoặc đổi phòng.",
        } as const;
      }
      return {
        title,
        state: "completed",
        detail:
          "Bạn đã báo cho Lý Mai rằng cuộc họp sẽ diễn ra lúc 16:00 tại phòng họp 302.",
      } as const;
    }
  }
}
