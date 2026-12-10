import { logisticsTargets } from "../../../packages/core/life-logistics-shift.ts";
import { inspectLogisticsDestinationHistory } from "./life-logistics-destination-storage.ts";

export const dispatchJournalActivity = {
  title: "Đối chiếu địa chỉ nhận hàng",
  world: logisticsTargets.world,
} as const;

const step = {
  requested: {
    detail: "Bạn đã nhận phiếu đối chiếu địa chỉ nhưng chưa kiểm tra nhãn.",
    next: "Đến bàn đóng gói để đối chiếu tên người nhận, địa điểm, tầng và số quầy trên nhãn.",
  },
  "label-checked": {
    detail: "Nhãn đã khớp với phiếu giao hàng.",
    next: "Đến xe hàng ở phía đông nam của chợ để đặt gói vào khu chờ.",
  },
  staged: {
    detail: "Bạn đã đặt gói lên xe hàng. Gói chưa được gửi đi.",
    next: "Quay lại gặp Tôn Mỹ để xác nhận địa chỉ trên nhãn.",
  },
} as const;

export function readDispatchJournal(
  { destination, role }: Readonly<{ destination: string; role: string }>,
  source: Pick<Storage, "getItem">,
) {
  if (destination !== "china" || role !== "logistics")
    return { state: "hidden" } as const;

  const { title, world } = dispatchJournalActivity;
  const view = inspectLogisticsDestinationHistory(
    { destination, role, world },
    source,
  );
  // An unapproved H05 is not a new H16 activity. Let the existing logistics
  // journal continue to show H05 progress until its approval is verified.
  if (view.state === "closed" || view.state === "locked")
    return { state: "hidden" } as const;
  if (view.state === "unavailable" || !("activeShift" in view))
    return { title, state: "unavailable" } as const;
  if (view.state === "unstarted")
    return {
      title,
      state: view.activeShift ? "available" : "not-started",
      detail: "Bạn chưa nhận phiếu đối chiếu địa chỉ.",
      next: view.activeShift
        ? "Gặp Tôn Mỹ tại chợ Bắc Kinh để nhận phiếu đối chiếu địa chỉ."
        : "Gặp Tôn Mỹ trong ca làm tiếp theo để nhận phiếu.",
    } as const;
  if (view.ticket.stage === "confirmed")
    return {
      title,
      state: "completed",
      detail:
        "Tôn Mỹ đã xác nhận địa chỉ. Gói đang chờ bàn giao cho người vận chuyển, chưa giao đến người nhận.",
    } as const;
  const current = step[view.ticket.stage];
  return {
    title,
    state: "in-progress",
    detail: current.detail,
    next: view.activeShift
      ? current.next
      : "Hãy xem lịch làm để tiếp tục đối chiếu địa chỉ trong ca tiếp theo.",
  } as const;
}
