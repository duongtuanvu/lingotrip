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

import {
  lifePhoneWangReply,
  lifePhoneWangReplyKey,
  readLifePhoneWangReply,
  sendLifePhoneWangReply,
} from "./life-phone-wang-reply.ts";
import {
  lifePhoneStudyNoteKey,
  lifePhoneStudyNoteMaxLength,
  readLifePhoneStudyNote,
  writeLifePhoneStudyNote,
} from "./life-phone-study-note.ts";

import {
  LifeHomeCheckinPanel,
  type HomeCheckinPanelAction,
} from "./LifeHomeCheckinPanel.tsx";
import {
  lifeHomeCheckinKey,
  readLifeHomeCheckin,
  writeLifeHomeCheckin,
  type LifeHomeCheckinPresence,
} from "./life-home-checkin.ts";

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
  lifePhoneWangReplyKey,
  lifePhoneStudyNoteKey,
  lifeHomeCheckinKey,
];
const formatMinute = (minutes: number) =>
  `${Math.floor(minutes / 60)
    .toString()
    .padStart(2, "0")}:${(minutes % 60).toString().padStart(2, "0")}`;

export function LifePhone({
  world,
  role,
  checkinPreview,
  getCheckinPresence,
  onDismiss,
}: {
  world: string;
  role: LifeCharacter["role"];
  checkinPreview: boolean;
  getCheckinPresence: () => LifeHomeCheckinPresence | undefined;
  onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pendingRef = useRef(false);
  const [tab, setTab] = useState<"inbox" | "calendar" | "study" | "checkin">(
    "inbox",
  );
  const [checkinNotice, setCheckinNotice] = useState("");
  const [checkinBusy, setCheckinBusy] = useState(false);
  const [draft, setDraft] = useState<{
    text: string;
    remindTomorrow: boolean;
    keepReminder?: boolean;
    revision: number;
  }>();
  const [studyStatus, setStudyStatus] = useState("");
  const [savingStudy, setSavingStudy] = useState(false);
  const [replyStatus, setReplyStatus] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const actionPending = useRef(false);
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
  const scope = {
    mode: "life",
    destination: "china",
    world,
    preview: true,
  } as const;
  const checkinScope = {
    ...scope,
    preview: checkinPreview,
    clockPreview: true,
    phonePreview: true,
  };
  const checkin =
    storage && checkinPreview
      ? readLifeHomeCheckin(checkinScope, storage)
      : undefined;
  const reply = storage && readLifePhoneWangReply(hotelSource, storage);
  const study = storage && readLifePhoneStudyNote(scope, storage);
  const studyDraft =
    draft ??
    (study?.state === "empty" || study?.state === "saved"
      ? {
          text: study.state === "saved" ? study.note.text : "",
          remindTomorrow: false,
          keepReminder: true,
          revision: study.revision,
        }
      : undefined);
  const calendar =
    storage && readLifePhoneCalendar({ ...scope, role }, storage);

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

  async function answerWang() {
    if (
      !storage ||
      actionPending.current ||
      reply?.state !== "available" ||
      !dialog.current?.open ||
      document.hidden
    )
      return;
    actionPending.current = true;
    setSendingReply(true);
    try {
      const result = await sendLifePhoneWangReply(
        hotelSource,
        storage,
        navigator.locks,
        () => !!dialog.current?.open && !document.hidden,
      );
      if (!dialog.current?.open) return;
      setReplyStatus(
        result.state === "sent"
          ? ""
          : "Chưa lưu được câu trả lời. Bạn có thể thử lại.",
      );
      refresh((n) => n + 1);
    } finally {
      actionPending.current = false;
      if (dialog.current?.open) setSendingReply(false);
    }
  }

  async function saveStudy(remove: boolean) {
    if (
      !storage ||
      !studyDraft ||
      actionPending.current ||
      !dialog.current?.open ||
      document.hidden ||
      (study?.state !== "empty" && study?.state !== "saved")
    )
      return;
    actionPending.current = true;
    setSavingStudy(true);
    setStudyStatus("");
    try {
      const result = await writeLifePhoneStudyNote(
        scope,
        remove
          ? { type: "remove", expectedRevision: studyDraft.revision }
          : {
              type: "save",
              expectedRevision: studyDraft.revision,
              text: studyDraft.text,
              remindTomorrow: studyDraft.remindTomorrow,
              keepReminder: studyDraft.keepReminder === true,
            },
        storage,
        navigator.locks,
        () => !!dialog.current?.open && !document.hidden,
      );
      if (!dialog.current?.open) return;
      if (result.state === "empty" || result.state === "saved") {
        setDraft(undefined);
        setStudyStatus(remove ? "Đã xóa ghi chú." : "Đã lưu ghi chú.");
      } else {
        setStudyStatus(
          result.state === "changed"
            ? "Ghi chú đã thay đổi ở nơi khác. Bạn có thể tải lại bản đã lưu trước khi sửa tiếp."
            : "Chưa lưu được ghi chú. Bạn có thể thử lại.",
        );
      }
      refresh((n) => n + 1);
    } finally {
      actionPending.current = false;
      if (dialog.current?.open) setSavingStudy(false);
    }
  }

  async function actOnCheckin(action: HomeCheckinPanelAction) {
    if (
      !storage ||
      actionPending.current ||
      !dialog.current?.open ||
      document.hidden ||
      !checkin ||
      checkin.state === "unavailable"
    )
      return;
    const live = getCheckinPresence();
    if (!live) {
      setCheckinNotice("Bạn hãy đứng trong căn hộ đã thuê để tiếp tục.");
      return;
    }
    actionPending.current = true;
    setCheckinBusy(true);
    setCheckinNotice("");
    try {
      const result = await writeLifeHomeCheckin(
        checkinScope,
        {
          ...action,
          expected: checkin,
          sceneEpoch: live.sceneEpoch,
        },
        storage,
        navigator.locks,
        () => (dialog.current?.open ? getCheckinPresence() : undefined),
      );
      if (!dialog.current?.open) return;
      if (
        result.state === "unavailable" ||
        result.state === "changed" ||
        result.state === "invalid"
      )
        setCheckinNotice(
          "Chưa lưu được lựa chọn. Kiểm tra vị trí rồi thử lại.",
        );
      refresh((n) => n + 1);
    } finally {
      actionPending.current = false;
      if (dialog.current?.open) setCheckinBusy(false);
    }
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
        <button
          type="button"
          aria-pressed={tab === "study"}
          onClick={() => setTab("study")}
        >
          Ghi chú
        </button>
        {checkinPreview && (
          <button
            type="button"
            aria-pressed={tab === "checkin"}
            onClick={() => setTab("checkin")}
          >
            Hỏi thăm
          </button>
        )}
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
              {reply?.state === "available" && (
                <section aria-label="Câu trả lời gợi ý">
                  <p lang="zh-Hans">{lifePhoneWangReply.zh}</p>
                  <p lang="zh-Latn">{lifePhoneWangReply.pinyin}</p>
                  <p>{lifePhoneWangReply.vi}</p>
                  <button
                    type="button"
                    disabled={sendingReply}
                    onClick={() => void answerWang()}
                  >
                    Trả lời Vương Lệ
                  </button>
                </section>
              )}
              {reply?.state === "sent" && (
                <section aria-label="Câu trả lời đã lưu">
                  <h4>Đã trả lời</h4>
                  <p lang="zh-Hans">{lifePhoneWangReply.zh}</p>
                  <p lang="zh-Latn">{lifePhoneWangReply.pinyin}</p>
                  <p>{lifePhoneWangReply.vi}</p>
                </section>
              )}
              {replyStatus && <p role="status">{replyStatus}</p>}
            </article>
          )}
          {notice && <p role="status">{notice}</p>}
        </section>
      ) : tab === "calendar" ? (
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
      ) : tab === "checkin" ? (
        <LifeHomeCheckinPanel
          view={checkin}
          busy={checkinBusy}
          notice={checkinNotice}
          act={(a) => void actOnCheckin(a)}
        />
      ) : (
        <section aria-label="Ghi chú học tập">
          <h3>Ghi chú ôn câu về nước nóng</h3>
          {!studyDraft || study?.state === "unavailable" ? (
            <p>Đọc lời nhắn của Vương Lệ trước khi lưu ghi chú cho câu này.</p>
          ) : (
            <form
              className="life-phone-study"
              onSubmit={(event) => {
                event.preventDefault();
                void saveStudy(false);
              }}
            >
              <label htmlFor="life-phone-study-text">Ghi chú ôn tập</label>
              <textarea
                id="life-phone-study-text"
                rows={3}
                value={studyDraft.text}
                onChange={(event) => {
                  const text = [...event.target.value]
                    .slice(0, lifePhoneStudyNoteMaxLength)
                    .join("");
                  setDraft({ ...studyDraft, text });
                }}
              />
              <label>
                <input
                  type="checkbox"
                  checked={studyDraft.remindTomorrow}
                  onChange={(event) =>
                    setDraft({
                      ...studyDraft,
                      remindTomorrow: event.target.checked,
                      keepReminder: false,
                    })
                  }
                />{" "}
                Nhắc ôn vào ngày mai
              </label>
              {study?.state === "saved" &&
                study.note.reminderDay !== undefined && (
                  <p>
                    {study.due
                      ? "Đến ngày ôn lại."
                      : `Bạn đã đặt nhắc ôn vào ngày ${study.note.reminderDay} trong game.`}
                  </p>
                )}
              <div className="life-phone-study-actions">
                {study?.state === "saved" &&
                  study.note.reminderDay !== undefined &&
                  studyDraft.keepReminder !== false && (
                    <button
                      type="button"
                      disabled={savingStudy}
                      onClick={() => {
                        setDraft({
                          ...studyDraft,
                          remindTomorrow: false,
                          keepReminder: false,
                        });
                        setStudyStatus(
                          "Lời nhắc sẽ được bỏ khi bạn lưu ghi chú.",
                        );
                      }}
                    >
                      Bỏ lời nhắc khi lưu
                    </button>
                  )}
                <button
                  type="submit"
                  disabled={savingStudy || !studyDraft.text.trim()}
                >
                  Lưu ghi chú
                </button>
                {study?.state === "saved" && (
                  <button
                    type="button"
                    disabled={savingStudy}
                    onClick={() => void saveStudy(true)}
                  >
                    Xóa ghi chú
                  </button>
                )}
                {draft && (
                  <button
                    type="button"
                    disabled={savingStudy}
                    onClick={() => {
                      setDraft(undefined);
                      setStudyStatus("");
                    }}
                  >
                    Tải lại ghi chú
                  </button>
                )}
              </div>
            </form>
          )}
          {studyStatus && <p role="status">{studyStatus}</p>}
        </section>
      )}
    </dialog>
  );
}
