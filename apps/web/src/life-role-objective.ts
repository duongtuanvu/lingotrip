import type { LifeCharacter } from "../../../packages/core/life-character.ts";
import { officeShiftTargets } from "../../../packages/core/life-office-shift.ts";
import { factoryQualityTargets } from "../../../packages/core/life-factory-quality.ts";
import { restaurantWorkTargets } from "../../../packages/core/life-restaurant-work.ts";
import { retailTargets } from "../../../packages/core/life-retail.ts";
import { studentOrientationTargets } from "../../../packages/core/life-student-orientation.ts";
import { readOfficeShift } from "./life-office-shift-storage.ts";
import { readFactoryQuality } from "./life-factory-quality-storage.ts";
import { inspectRestaurantWork } from "./life-restaurant-work-storage.ts";
import { inspectRetail } from "./life-retail-storage.ts";
import { readStudentOrientation } from "./life-student-orientation-storage.ts";

type Objective = { title: string; hint: string };
const closed = {
  title: "Ngoài giờ làm việc",
  hint: "Mở lịch Life để xem giờ bắt đầu ca tiếp theo.",
};
const unavailable = {
  title: "Chưa đọc được tiến độ",
  hint: "Bạn hãy mở lại bảng công việc để kiểm tra dữ liệu của ca này.",
};

export function roleObjective(
  { destination, role }: LifeCharacter,
  world: string,
  storage: Pick<Storage, "getItem" | "setItem">,
  orientation: boolean,
): Objective | undefined {
  if (destination !== "china") return;
  const scope = { mode: "life", destination, role, world } as const;
  if (role === "office" && world === officeShiftTargets.world) {
    const shift = readOfficeShift(scope, storage);
    if (shift.state !== "ready") return unavailable;
    const hint = {
      available: "Gặp Lý Mai để nhận yêu cầu đổi lịch họp.",
      requested: "Đến bảng lịch họp để kiểm tra giờ và phòng trống.",
      "board-read": "Chọn giờ mới và đặt phòng còn trống trên bảng lịch họp.",
      booked: "Quay lại gặp Lý Mai để báo giờ và số phòng đã đặt.",
      completed:
        "Bạn đã báo lịch họp. Hãy gặp Lý Mai để xem công việc tiếp theo.",
    }[shift.stage];
    return { title: "Lịch họp văn phòng", hint };
  }
  if (role === "factory" && world === factoryQualityTargets.world) {
    const work = readFactoryQuality(scope, storage);
    if (work.state !== "ready") return unavailable;
    if (!work.day) return closed;
    return {
      title: "Kiểm tra nhãn hàng",
      hint:
        work.completion?.day === work.day
          ? "Bạn đã hoàn thành lượt kiểm tra hôm nay."
          : work.attempt?.inspectedMask === 15
            ? "Báo cho quản ca Lâm thùng hàng có nhãn sai."
            : work.attempt
              ? "Đến bàn kiểm tra và đối chiếu nhãn của cả bốn thùng."
              : "Gặp quản ca Lâm để nhận yêu cầu kiểm tra nhãn.",
    };
  }
  if (role === "restaurant" && world === restaurantWorkTargets.world) {
    const shift = inspectRestaurantWork(scope, storage);
    if (shift.state !== "open")
      return shift.state === "closed" ? closed : unavailable;
    const hint = shift.stage?.endsWith("received")
      ? "Đọc phiếu gọi món để kiểm tra món ăn và số lượng."
      : shift.stage?.endsWith("counted")
        ? "Kiểm tra yêu cầu gia vị trên phiếu gọi món."
        : shift.stage?.endsWith("confirmed")
          ? "Đến khay trả món để bàn giao đơn đã xác nhận."
          : shift.stage?.endsWith("handed-over")
            ? "Bạn đã trả món. Gặp Cao Giai để kiểm tra yêu cầu tiếp theo."
            : "Gặp Cao Giai để nhận phiếu gọi món.";
    return { title: "Phục vụ tại nhà hàng", hint };
  }
  if (role === "retail" && world === retailTargets.world) {
    const shift = inspectRetail(scope, storage);
    if (shift.state !== "open")
      return shift.state === "closed" ? closed : unavailable;
    return {
      title: "Ca cửa hàng tiện lợi",
      hint:
        shift.stage === "requested"
          ? "Đến kệ hàng để chọn đúng loại và số chai khách yêu cầu."
          : shift.stage === "packed"
            ? "Đến quầy thu ngân để bàn giao hàng."
            : shift.stage === "handed-over"
              ? "Bạn đã giao hàng. Gặp Kiều Tân để xem yêu cầu tiếp theo."
              : "Gặp Kiều Tân để nhận yêu cầu chuẩn bị hàng.",
    };
  }
  if (
    role === "student" &&
    orientation &&
    world === studentOrientationTargets.world
  ) {
    const current = readStudentOrientation(scope, storage);
    if (current.state !== "ready") return unavailable;
    return {
      title: "Ngày đầu nhập học",
      hint: {
        start: "Gặp người hướng dẫn để nhận thông tin nhập học.",
        received: "Đọc thông báo để tìm giờ điểm danh.",
        "notice-read": "Đến chỗ phát tài liệu để lấy tài liệu học tập.",
        "materials-collected":
          "Quay lại gặp người hướng dẫn và xác nhận giờ điểm danh.",
        completed: "Bạn đã điểm danh. Gặp người hướng dẫn để bắt đầu buổi học.",
      }[current.stage],
    };
  }
}
