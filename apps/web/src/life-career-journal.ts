import type { LifeCharacter } from "../../../packages/core/life-character.ts";
import {
  createLifeClock,
  readLifeCalendar,
} from "../../../packages/core/life-clock.ts";
import { factoryQualityTargets } from "../../../packages/core/life-factory-quality.ts";
import { lateCheckoutTargets } from "../../../packages/core/life-hotel-late-checkout.ts";
import { logisticsTargets } from "../../../packages/core/life-logistics-shift.ts";
import {
  canReceiveRestaurantAmendment,
  decodeRestaurantWorkShift,
  restaurantWorkDay,
  restaurantWorkTargets,
} from "../../../packages/core/life-restaurant-work.ts";
import {
  decodeRetailDay,
  decodeRetailSubstitute,
  readRetailSubstitute,
  retailDay,
  retailTargets,
} from "../../../packages/core/life-retail.ts";
import { readLifeSchedule } from "../../../packages/core/life-schedule.ts";
import { studentOrientationTargets } from "../../../packages/core/life-student-orientation.ts";
import { readDispatchJournal } from "./life-dispatch-journal.ts";
import { loadLifeClock } from "./life-clock-storage.ts";
import { readFactoryCareerJournal } from "./life-factory-journal.ts";
import {
  officeJournalActivity,
  readOfficeJournal,
} from "./life-office-journal.ts";
import {
  hotelCheckoutWorkKey,
  readHotelCheckoutWork,
} from "./life-hotel-checkout-work.ts";
import {
  lateCheckoutKey,
  readHotelLateCheckout,
} from "./life-hotel-late-checkout.ts";
import {
  inspectLogisticsCareer,
  logisticsCareerKey,
} from "./life-logistics-career.ts";
import {
  exceptionKey,
  inspectLogisticsException,
} from "./life-logistics-exception.ts";
import { restaurantWorkKey } from "./life-restaurant-work-storage.ts";
import { retailKey, retailSubstituteKey } from "./life-retail-storage.ts";
import { readStudentClassroom } from "./life-student-classroom-storage.ts";
import { readStudentOrientation } from "./life-student-orientation-storage.ts";
import { loadLifeWallet } from "./life-wallet-storage.ts";

type Scope = Readonly<Pick<LifeCharacter, "destination" | "role">>;
type ReadStorage = Pick<Storage, "getItem">;

const activity = {
  office: officeJournalActivity,
  factory: {
    title: "Kiểm tra nhãn thùng giấy",
    world: factoryQualityTargets.world,
  },
  restaurant: {
    title: "Sửa phiếu đổi món",
    world: restaurantWorkTargets.world,
  },
  retail: { title: "Đề nghị đồ uống thay thế", world: retailTargets.world },
  hospitality: {
    title: "Tư vấn trả phòng muộn",
    world: lateCheckoutTargets.world,
  },
  logistics: {
    title: "Xử lý phiếu giao bị lệch",
    world: logisticsTargets.world,
  },
  student: {
    title: "Hướng dẫn điểm danh tân sinh viên",
    world: studentOrientationTargets.world,
  },
} as const;
type Activity = keyof typeof activity;
type Marker = "not-started" | "available" | "in-progress" | "completed";
type Note = {
  state: Marker;
  detail: string;
  next?: string;
  day?: number;
};
export type CareerJournalView =
  | { state: "hidden" }
  | ({ title: string } & (Note | { state: "unavailable" }));

function supported(role: LifeCharacter["role"]): role is Activity {
  return Object.hasOwn(activity, role);
}

/** A snapshot of the named activity, not an achievement count or full task history. */
export function readLifeCareerJournal(
  { destination, role }: Scope,
  source: ReadStorage,
): CareerJournalView {
  if (destination !== "china" || !supported(role)) return { state: "hidden" };
  const { title, world } = activity[role];
  const scope = { destination, world, role } as const;
  const unavailable = { state: "unavailable", title } as const;
  // Existing selectors take a read/write storage port. This adapter exposes
  // only reads of customer data: an accidental write fails before hitting it.
  const data = new Map<string, string | null>();
  const storage = {
    getItem(key: string) {
      if (!data.has(key)) data.set(key, source.getItem(key));
      return data.get(key) ?? null;
    },
    setItem() {
      throw new Error("Career journal is read-only");
    },
  };
  try {
    const time = loadLifeClock(scope, storage);
    if (time.state !== "saved" && time.state !== "empty") return unavailable;
    const clock = time.state === "saved" ? time.clock : createLifeClock(8 * 60);
    if (role === "office") return readOfficeJournal(scope, storage);
    if (role === "factory")
      return readFactoryCareerJournal(scope, storage, clock);
    const { day } = readLifeCalendar(clock);
    const note = (
      state: Marker,
      detail: string,
      next?: string,
      onDay?: number,
    ) =>
      ({
        title,
        state,
        detail,
        ...(next ? { next } : {}),
        ...(onDay === undefined ? {} : { day: onDay }),
      }) as const;

    if (role === "restaurant") {
      const raw = storage.getItem(restaurantWorkKey);
      const saved =
        raw === null ? null : decodeRestaurantWorkShift(JSON.parse(raw));
      if (saved === undefined || (saved && saved.day > day)) return unavailable;
      const active = restaurantWorkDay(scope, clock);
      if (saved?.stage === "amendment-handed-over")
        return note(
          "completed",
          "Bạn đã bàn giao phiếu đổi món cho bếp.",
          undefined,
          saved.day,
        );
      if (saved?.stage.startsWith("amendment-")) {
        const next =
          saved.day !== day
            ? "Gặp Cao Giai trong ca làm để kiểm tra phiếu hiện tại."
            : !active
              ? "Hãy xem lịch làm để biết giờ có thể tiếp tục."
              : saved.stage === "amendment-confirmed"
                ? "Đến Quầy nhận món để bàn giao phiếu đã sửa."
                : "Đến Bàn giới thiệu món đạm để đối chiếu phiếu.";
        return note(
          "in-progress",
          "Bạn đã nhận phiếu đổi món nhưng chưa bàn giao.",
          next,
          saved.day,
        );
      }
      if (canReceiveRestaurantAmendment(saved, day))
        return note(
          active ? "available" : "not-started",
          "Bạn đã bàn giao phiếu thường ở một ngày trước.",
          active
            ? "Gặp Cao Giai để nhận phiếu đổi món."
            : "Gặp Cao Giai trong ca làm tiếp theo.",
        );
      return note(
        "not-started",
        "Chưa có phiếu đổi món trong bản ghi hiện tại.",
        "Hoàn tất một phiếu thường rồi gặp Cao Giai vào một ngày làm sau đó.",
      );
    }

    if (role === "retail") {
      const raw = storage.getItem(retailSubstituteKey);
      const regularRaw = raw === null ? storage.getItem(retailKey) : null;
      const regular =
        regularRaw === null ? null : decodeRetailDay(JSON.parse(regularRaw));
      if (regular === undefined || (regular && regular.day > day))
        return unavailable;
      const substitute =
        raw === null ? null : decodeRetailSubstitute(JSON.parse(raw));
      if (substitute === undefined) return unavailable;
      const ticket = readRetailSubstitute(day, regular, substitute);
      const active = retailDay(scope, clock);
      if (ticket.state === "unavailable") return unavailable;
      if (ticket.state === "active") {
        const { stage, startedDay } = ticket.ticket;
        if (stage === "handed-over")
          return note(
            "completed",
            "Bạn đã xin ý kiến khách và bàn giao đồ uống thay thế.",
            undefined,
            startedDay,
          );
        const steps = {
          requested: "Đến kệ đồ uống để kiểm tra còn sữa hay không.",
          "stock-checked":
            "Hỏi khách ở quầy xem họ có muốn đổi sang hai chai nước không.",
          consented: "Đến kệ đồ uống để chuẩn bị hai chai nước.",
          packed: "Đến quầy thu ngân để bàn giao hai chai nước.",
        };
        return note(
          "in-progress",
          "Bạn đã nhận yêu cầu nhưng chưa bàn giao.",
          active ? steps[stage] : "Hãy xem lịch để tiếp tục trong ca làm.",
          startedDay,
        );
      }
      if (ticket.state === "offered")
        return note(
          active ? "available" : "not-started",
          "Bạn đã bàn giao một đơn thường.",
          "Gặp Kiều Tân trong ca làm để nhận yêu cầu mới.",
        );
      return note(
        "not-started",
        "Chưa có yêu cầu thay đồ uống trong bản ghi.",
        "Bàn giao một đơn thường rồi gặp Kiều Tân.",
      );
    }

    if (role === "student") {
      const view = readStudentOrientation(scope, storage);
      if (view.state !== "ready") return unavailable;
      const active = readLifeSchedule(role, clock).dayStatus === "active";
      if (view.stage === "completed") {
        const classroom = readStudentClassroom(
          { ...scope, mode: "life" },
          storage,
        );
        const title = "Thông báo đổi phòng học";
        if (classroom.state !== "ready") return { title, state: "unavailable" };
        if (classroom.stage === "available")
          return note(
            "completed",
            "Bạn đã nhận tài liệu và xác nhận đúng giờ điểm danh.",
            "Gặp lại chị Lan để nhận thông báo đổi phòng học.",
          );
        if (classroom.stage === "completed")
          return {
            title,
            state: "completed",
            detail: "Bạn đã báo đúng nhóm và phòng học mới cho chị Lan.",
          };
        return {
          title,
          state: "in-progress",
          detail: "Bạn đã nhận thông báo đổi phòng học.",
          next:
            classroom.stage === "location-selected"
              ? "Gặp lại chị Lan và báo đúng nhóm, phòng học mới."
              : "Đến Biển tập trung và điểm danh để kiểm tra nhóm và phòng học.",
        };
      }
      if (view.stage === "start")
        return note(
          active ? "available" : "not-started",
          "Chưa nhận hướng dẫn điểm danh.",
          "Gặp chị Lan ở sân ga trong giờ hướng dẫn.",
        );
      const steps = {
        received: "Đọc Biển tập trung và điểm danh ở sân ga.",
        "notice-read": "Đến Kệ tài liệu học để lấy một bộ tài liệu.",
        "materials-collected": "Quay lại chị Lan để xác nhận giờ điểm danh.",
      };
      return note(
        "in-progress",
        "Bạn đã nhận hướng dẫn nhưng chưa hoàn tất điểm danh.",
        active
          ? steps[view.stage]
          : "Hãy xem lịch để tiếp tục trong giờ hướng dẫn.",
      );
    }

    const wallet = loadLifeWallet(scope, storage);
    if (wallet.state === "invalid" || wallet.state === "unavailable")
      return unavailable;
    if (role === "hospitality") {
      const progress = readHotelLateCheckout(scope, storage);
      if (progress.state === "invalid" || progress.state === "unavailable")
        return unavailable;
      if (progress.state !== "ready") {
        if (
          storage.getItem(lateCheckoutKey) !== null ||
          (storage.getItem(hotelCheckoutWorkKey) !== null &&
            readHotelCheckoutWork(scope, storage).state === "locked")
        )
          return unavailable;
        return note(
          "not-started",
          "Chưa có yêu cầu trả phòng muộn trong bản ghi.",
          "Hoàn thành bài thực hành và ca trả phòng với Vương Lệ trước.",
        );
      }
      if (progress.trainingDay > day) return unavailable;
      if (progress.stage === "completed")
        return note(
          "completed",
          "Bạn đã tư vấn hạn trả phòng và hướng dẫn khách gửi hành lý.",
        );
      if (progress.stage === "requested")
        return note(
          "in-progress",
          "Bạn đã nhận yêu cầu của khách.",
          "Đọc giờ trả phòng trên Bảng dịch vụ khách sạn.",
        );
      if (progress.stage === "policy-read")
        return note(
          "in-progress",
          "Bạn đã kiểm tra giờ trả phòng.",
          "Quay lại Vương Lệ để trả lời khách.",
        );
      return note(
        "available",
        "Bạn đã hoàn tất ca trả phòng trước đó.",
        "Gặp Vương Lệ để nhận yêu cầu mới.",
      );
    }

    const dispatchView = readDispatchJournal(scope, storage);
    if (dispatchView.state !== "hidden" && dispatchView.state !== "not-started")
      return dispatchView;

    const stage = inspectLogisticsException(scope, storage);
    if (stage === "approved")
      return note(
        "completed",
        "Bạn đã giữ hàng, kiểm tra lại số cân và được duyệt phiếu giao.",
      );
    if (stage === "offered")
      return note(
        "available",
        "Tôn Mỹ có phiếu giao cần kiểm tra.",
        "Gặp Tôn Mỹ ở chợ Bắc Kinh để nhận phiếu.",
      );
    if (stage) {
      const steps = {
        accepted: "Đến bàn đóng gói để đối chiếu phiếu và nhãn cân.",
        held: "Kiểm tra lại túi hàng tại cân.",
        corrected: "Báo Tôn Mỹ để duyệt phiếu đã sửa.",
      };
      return note("in-progress", "Phiếu giao chưa được duyệt.", steps[stage]);
    }
    if (storage.getItem(exceptionKey) !== null) return unavailable;
    const career = inspectLogisticsCareer(scope, storage);
    if (!career && storage.getItem(logisticsCareerKey) !== null)
      return unavailable;
    return note(
      "not-started",
      "Chưa có phiếu giao bị lệch trong bản ghi.",
      "Hoàn thành ca và nhận nhiệm vụ kiểm tra đơn từ Tôn Mỹ.",
    );
  } catch {
    return unavailable;
  }
}
