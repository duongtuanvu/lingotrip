import { useEffect, useRef, useState } from "react";
import type { LifeCharacter } from "../../../packages/core/life-character.ts";
import {
  acknowledgeHotelNote,
  hotelNoteKey,
  hotelNoteTarget,
  readHotelNote,
} from "./life-hotel-note.ts";
import { readLifePhoneCalendar } from "./life-phone-calendar.ts";
import { restaurantInvitationKey } from "./life-restaurant-invitation-storage.ts";
import { marketAppointmentKey } from "./life-market-appointment-storage.ts";

const hotelSource = {
  destination: "china",
  world: hotelNoteTarget.world,
} as const;
const walletKey = "lingotrip:life:wallet:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const sources = [
  hotelNoteKey,
  walletKey,
  clockKey,
  restaurantInvitationKey,
  marketAppointmentKey,
];
const formatMinute = (minutes: number) =>
  `${Math.floor(minutes / 60)
    .toString()
    .padStart(2, "0")}:${(minutes % 60).toString().padStart(2, "0")}`;

export function LifePhone({
  world,
  role,
  onDismiss,
}: {
  world: string;
  role: LifeCharacter["role"];
  onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pendingRef = useRef(false);
  const [tab, setTab] = useState<"inbox" | "calendar">("inbox");
  const [, refresh] = useState(0);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  let storage: Storage | undefined;
  try {
    storage = window.localStorage;
  } catch {
    /* local data unavailable */
  }
  const note = storage && readHotelNote(hotelSource, storage);
  const calendar =
    storage &&
    readLifePhoneCalendar(
      { mode: "life", destination: "china", world, role, preview: true },
      storage,
    );

  useEffect(() => {
    const panel = dialog.current;
    if (!panel?.open) panel?.showModal();
    const sync = (event: StorageEvent) => {
      if (event.key === null || sources.includes(event.key))
        refresh((n) => n + 1);
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  async function markRead() {
    if (
      !storage ||
      note?.state !== "unread" ||
      pendingRef.current ||
      document.hidden ||
      !dialog.current?.open
    )
      return;
    pendingRef.current = true;
    setPending(true);
    const saved = await acknowledgeHotelNote(
      hotelSource,
      storage,
      navigator.locks,
    );
    pendingRef.current = false;
    if (!dialog.current?.open) return;
    setPending(false);
    setNotice(
      saved
        ? "Đã đánh dấu đã đọc."
        : "Chưa lưu được. Tin nhắn vẫn có thể mở lại.",
    );
    refresh((n) => n + 1);
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="life-phone-title"
      onClose={onDismiss}
      className="life-phone"
    >
      <header className="life-phone-header">
        <h2 id="life-phone-title">Điện thoại Life</h2>
        <button type="button" onClick={() => dialog.current?.close()}>
          Đóng
        </button>
      </header>
      <div
        role="group"
        aria-label="Mục trên điện thoại"
        className="life-phone-tabs"
      >
        <button
          type="button"
          aria-pressed={tab === "inbox"}
          onClick={() => setTab("inbox")}
        >
          Hộp thư
        </button>
        <button
          type="button"
          aria-pressed={tab === "calendar"}
          onClick={() => setTab("calendar")}
        >
          Lịch
        </button>
      </div>
      {tab === "inbox" ? (
        <section aria-label="Hộp thư">
          {note?.state !== "read" && note?.state !== "unread" ? (
            <p>Bạn chưa có tin nhắn nào.</p>
          ) : (
            <article aria-label="Tin nhắn từ Vương Lệ">
              <h3>Vương Lệ</h3>
              <p>{note.state === "read" ? "Đã đọc" : "Chưa đọc"}</p>
              <p>
                Chào bạn, cùng ôn lại cách báo với lễ tân khi phòng tắm không có
                nước nóng nhé.
              </p>
              <p lang="zh-Hans">{note.phrase.example}</p>
              <p>{note.phrase.translation}</p>
              {note.state === "unread" && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => void markRead()}
                >
                  Đánh dấu đã đọc
                </button>
              )}
            </article>
          )}
          {notice && <p role="status">{notice}</p>}
        </section>
      ) : (
        <section aria-label="Lịch Life">
          {calendar?.state !== "ready" ? (
            <p>Chưa đọc được lịch trong game.</p>
          ) : (
            <>
              <p>
                Ngày {calendar.day} trong game ·{" "}
                {formatMinute(calendar.minuteOfDay)}
              </p>
              <h3>Lịch làm việc và học tập</h3>
              {calendar.schedule.today ? (
                <p>
                  Hôm nay:{" "}
                  {formatMinute(calendar.schedule.today.startMinuteOfDay)}–
                  {formatMinute(calendar.schedule.today.endMinuteOfDay)}.{" "}
                  {calendar.schedule.dayStatus === "active"
                    ? "Ca đang diễn ra."
                    : calendar.schedule.dayStatus === "finished"
                      ? "Ca đã kết thúc."
                      : "Ca chưa bắt đầu."}
                </p>
              ) : (
                <p>Hôm nay bạn không có ca.</p>
              )}
              {calendar.schedule.next.day !== calendar.schedule.today?.day && (
                <p>
                  Ca tiếp theo: ngày {calendar.schedule.next.day},{" "}
                  {formatMinute(calendar.schedule.next.startMinuteOfDay)}–
                  {formatMinute(calendar.schedule.next.endMinuteOfDay)}.
                </p>
              )}
              <h3>Lịch hẹn</h3>
              {calendar.dinner ? (
                <p>
                  Bữa tối với Tôn Mỹ tại nhà hàng: ngày {calendar.dinner.day},{" "}
                  {formatMinute(calendar.dinner.startMinuteOfDay)}–
                  {formatMinute(calendar.dinner.endMinuteOfDay)}.{" "}
                  {calendar.dinner.state === "expired"
                    ? "Đã qua giờ hẹn."
                    : calendar.dinner.state === "arrival"
                      ? "Đã đến giờ hẹn."
                      : "Đã lên lịch."}
                </p>
              ) : (
                <p>Bạn chưa có lịch hẹn nào.</p>
              )}
            </>
          )}
        </section>
      )}
    </dialog>
  );
}
