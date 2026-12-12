import { LocalListening } from "./LocalListening.tsx";
import type { MarketMeetingPresence } from "./life-market-appointment-storage.ts";
import { LifeMarketAppointment } from "./LifeMarketAppointment.tsx";
import { LifeMarketFavor } from "./LifeMarketFavor.tsx";
import { LifeMarketAcquaintance } from "./LifeMarketAcquaintance.tsx";
import { useEffect, useRef, useState } from "react";
import type { LogisticsWeeklyPayQuote } from "../../../packages/core/life-logistics-weekly-pay.ts";
import type { LifeSunBirthdayPresence } from "./life-sun-birthday.ts";
import { LifeLogisticsExceptionPanel } from "./LifeLogisticsExceptionPanel.tsx";
import {
  logisticsTargets,
  type LogisticsAction,
  type LogisticsContext,
  type LogisticsSpot,
} from "../../../packages/core/life-logistics-shift.ts";
import { marketParcelQuestion } from "../../../packages/language/market-parcel-label.ts";
import {
  applyLogistics,
  claimLogisticsWage,
  claimLogisticsWeeklyPay,
  inspectLogisticsWeeklyPay,
  inspectLogistics,
  logisticsWageLabel,
  nextLogisticsWage,
} from "./life-logistics-storage.ts";

import {
  advanceLogisticsCareer,
  inspectLogisticsCareer,
  orderCheck,
} from "./life-logistics-career.ts";

export function LifeLogisticsPanel({
  at,
  scope,
  storage,
  close,
  onProgress,
  onWage,
  onDestination,
  memoryPreview = false,
  favorNear,
  meetingPresence,
  onMeetingChanged,
  weeklyPayPreview = false,
  payRefreshToken,
  weeklyPayPresence,
  canApply,
}: {
  at: LogisticsSpot;
  scope: LogisticsContext;
  storage: Pick<Storage, "getItem" | "setItem">;
  close: () => void;
  onProgress: () => void;
  onWage: () => void;
  onDestination?: () => void;
  memoryPreview?: boolean;
  favorNear?: () => boolean;
  meetingPresence?: () => MarketMeetingPresence | undefined;
  onMeetingChanged?: () => void;
  weeklyPayPreview?: boolean;
  payRefreshToken?: number;
  weeklyPayPresence?: () => LifeSunBirthdayPresence | undefined;
  canApply?: () => boolean;
}) {
  const [shift, setShift] = useState(() => inspectLogistics(scope, storage));
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [wageDay, setWageDay] = useState(() =>
    nextLogisticsWage(scope, storage),
  );
  const [career, setCareer] = useState(() =>
    inspectLogisticsCareer(scope, storage),
  );
  const pending = useRef(false);
  const panel = useRef<HTMLElement>(null);
  const [payIntent, setPayIntent] = useState<{
    quote: LogisticsWeeklyPayQuote;
    sceneEpoch: number;
  }>();
  const [, rereadPay] = useState(0);
  const weeklyScope = { ...scope, preview: weeklyPayPreview };
  const weekly =
    weeklyPayPreview && at === logisticsTargets.npc
      ? inspectLogisticsWeeklyPay(weeklyScope, storage)
      : undefined;
  useEffect(() => {
    if (!weeklyPayPreview) return;
    const reread = (event: StorageEvent) => {
      if (
        event.key === null ||
        [
          "lingotrip:life:clock:v1:china",
          "lingotrip:life:wallet:v1:china",
          "lingotrip:life:career:logistics:v2:china",
        ].includes(event.key)
      )
        rereadPay((n) => n + 1);
    };
    window.addEventListener("storage", reread);
    return () => window.removeEventListener("storage", reread);
  }, [weeklyPayPreview, payRefreshToken]);

  function openWeeklyPay() {
    if (pending.current || weekly?.state !== "ready") return;
    const live = weeklyPayPresence?.();
    if (!live || live.navigating || !live.target.settled) {
      setNotice("Bạn hãy đứng gần Tôn Mỹ rồi mở bảng công theo tuần.");
      return;
    }
    setNotice("");
    setPayIntent({ quote: weekly.quote, sceneEpoch: live.sceneEpoch });
  }
  async function confirmWeeklyPay() {
    const intent = payIntent;
    if (
      !intent ||
      pending.current ||
      !weeklyPayPreview ||
      at !== logisticsTargets.npc ||
      !panel.current?.isConnected ||
      document.hidden
    )
      return;
    pending.current = true;
    setBusy(true);
    try {
      const result = await claimLogisticsWeeklyPay(
        weeklyScope,
        {
          ...intent,
          getPresence: () =>
            panel.current?.isConnected && !document.hidden
              ? weeklyPayPresence?.()
              : undefined,
        },
        storage,
        navigator.locks,
        canApply
          ? () => Boolean(panel.current?.isConnected && canApply())
          : undefined,
      );
      if (!panel.current?.isConnected) return;
      setPayIntent(undefined);
      setWageDay(nextLogisticsWage(scope, storage));
      rereadPay((n) => n + 1);
      if (result.state === "saved") {
        onWage();
        setCareer(inspectLogisticsCareer(scope, storage));
        setNotice(
          `Ví Life đã ghi nhận ${intent.quote.amountFen / 100} CNY tiền công theo tuần.`,
        );
      } else
        setNotice(
          "Chưa ghi tiền công theo tuần. Bạn hãy kiểm tra lại các ca chưa lĩnh rồi xác nhận lại.",
        );
    } finally {
      pending.current = false;
      if (panel.current?.isConnected) setBusy(false);
    }
  }
  const sugar = shift.state === "open" && shift.product === "sugar";
  const item = sugar ? "đường trắng" : "muối";
  const phase = shift.state === "open" ? shift.phase : undefined;
  async function act(action: LogisticsAction) {
    if (pending.current || shift.state !== "open") return;
    pending.current = true;
    setBusy(true);
    try {
      const result = await applyLogistics(
        scope,
        action,
        shift.day,
        storage,
        navigator.locks,
        canApply
          ? () => Boolean(panel.current?.isConnected && canApply())
          : undefined,
      );
      setShift(inspectLogistics(scope, storage));
      onProgress();
      setWageDay(nextLogisticsWage(scope, storage));
      setNotice(
        result.state === "wrong-label"
          ? sugar
            ? "盐 là muối. Bạn hãy chọn nhãn dùng cho đường trắng."
            : marketParcelQuestion.wrongFeedback
          : result.state === "wrong-weight"
            ? "Khối lượng chưa đúng. Túi đường trắng cần nặng 500 g."
            : result.state === "unavailable"
              ? "Chưa lưu được buổi thực hành. Bạn có thể thử lại."
              : result.state === "wage-capacity"
                ? "Bạn hãy nhận một khoản công đã có trước khi bàn giao đơn này."
                : result.state === "closed"
                  ? "Ca làm đã thay đổi. Bạn có thể gặp Tôn Mỹ trong ca tiếp theo."
                  : "",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function claim() {
    if (pending.current || wageDay === undefined || at !== logisticsTargets.npc)
      return;
    pending.current = true;
    setBusy(true);
    try {
      const result = await claimLogisticsWage(
        scope,
        wageDay,
        storage,
        navigator.locks,
        canApply
          ? () => Boolean(panel.current?.isConnected && canApply())
          : undefined,
      );
      setWageDay(nextLogisticsWage(scope, storage));
      onWage();
      setCareer(inspectLogisticsCareer(scope, storage));
      setNotice(
        result === "paid"
          ? `Ví Life đã ghi nhận ${logisticsWageLabel} tiền công mô phỏng cho ca ngày ${wageDay}.`
          : result === "missing"
            ? "Khoản công này không còn chờ nhận. Bạn có thể kiểm tra ví Life."
            : "Chưa ghi nhận được tiền công. Khoản công vẫn chờ nhận nếu ví chưa ghi khoản này.",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function advanceCareer(
    action: "accept" | "confirm" | "finish",
    choice?: string,
  ) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const result = await advanceLogisticsCareer(
        scope,
        at,
        action,
        choice,
        storage,
        navigator.locks,
      );
      setCareer(inspectLogisticsCareer(scope, storage));
      setNotice(
        result === "wrong"
          ? "核对 nghĩa là đối chiếu. Bạn hãy chú ý hai thông tin Tôn Mỹ nhắc đến: tên hàng và khối lượng."
          : result === "unavailable"
            ? "Chưa lưu được bước này. Bạn có thể mở lại mục công việc và thử lại."
            : "",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  function careerTask() {
    if (at === logisticsTargets.npc) {
      if (career === "invited")
        return (
          <>
            <p>
              Tôn Mỹ: Bạn đã hoàn thành ca đóng gói. Bạn có muốn học cách kiểm
              tra phiếu hàng trước khi gửi không?
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void advanceCareer("accept")}
            >
              Nhận nhiệm vụ kiểm tra phiếu hàng
            </button>
          </>
        );
      if (career === "accepted")
        return (
          <p>
            Bạn hãy tới cân của chợ và đọc lời nhắn Tôn Mỹ để kiểm tra phiếu
            hàng.
          </p>
        );
      if (career === "verified")
        return (
          <button
            type="button"
            disabled={busy}
            onClick={() => void advanceCareer("finish")}
          >
            Báo kết quả kiểm tra cho Tôn Mỹ
          </button>
        );
      if (career === "appointed")
        return (
          <p>
            Tôn Mỹ: Bạn đã biết đối chiếu tên hàng và khối lượng. Từ giờ, bạn có
            thể phụ trách bước kiểm tra phiếu hàng.
          </p>
        );
    }
    if (at === logisticsTargets.scale && career === "accepted")
      return (
        <>
          <p lang="zh-Hans">{orderCheck.line}</p>
          <small lang="zh-Latn">{orderCheck.pinyin}</small>
          <LocalListening
            text={orderCheck.line}
            locale="zh-CN"
            label="yêu cầu"
          />
          <p>Tôn Mỹ đang yêu cầu bạn kiểm tra thông tin nào trên phiếu hàng?</p>
          {orderCheck.options.map(({ id, text }) => (
            <button
              key={id}
              type="button"
              disabled={busy}
              onClick={() => void advanceCareer("confirm", id)}
            >
              {text}
            </button>
          ))}
        </>
      );
    if (at === logisticsTargets.scale && career === "verified")
      return (
        <p>
          Bạn đã đối chiếu tên hàng và khối lượng. Bạn hãy báo kết quả cho Tôn
          Mỹ.
        </p>
      );
  }

  function task() {
    if (phase === "handed-off")
      return (
        <p>
          {sugar
            ? "Tôn Mỹ đã nhận một túi đường trắng nặng 500 g, có nhãn đúng. Bạn đã bàn giao xong."
            : marketParcelQuestion.done}
        </p>
      );
    if (at === logisticsTargets.scale) {
      if (sugar && phase === "labeled")
        return (
          <>
            <p>
              Tôn Mỹ cần một túi đường trắng nặng 500 g. Bạn hãy chọn số đo đúng
              trên cân.
            </p>
            {[250, 500, 750].map((grams) => (
              <button
                key={grams}
                type="button"
                disabled={busy}
                onClick={() => void act({ type: "weigh", at, grams })}
              >
                {grams} g
              </button>
            ))}
          </>
        );
      return (
        <p>
          {sugar && phase === "weighed"
            ? "Túi đường trắng đã đủ 500 g. Bạn hãy mang túi đến bàn giao cho Tôn Mỹ."
            : "Chưa có túi hàng cần cân. Bạn hãy kiểm tra yêu cầu của Tôn Mỹ."}
        </p>
      );
    }
    if (at === logisticsTargets.station) {
      if (phase === "accepted")
        return (
          <>
            <p>
              {sugar
                ? "Tôn Mỹ muốn gửi một túi đường trắng. Bạn hãy chọn nhãn tiếng Trung cho túi đường trắng."
                : marketParcelQuestion.prompt}
            </p>
            {marketParcelQuestion.options.map(({ id, zh }) => (
              <button
                key={id}
                type="button"
                disabled={busy}
                lang="zh-Hans"
                onClick={() => void act({ type: "label", at, choice: id })}
              >
                {zh}
              </button>
            ))}
          </>
        );
      return (
        <p>
          {phase === "labeled"
            ? sugar
              ? "白糖 là đường trắng. Bạn hãy mang túi đường trắng tới cân để kiểm tra khối lượng."
              : "盐 là muối. Bạn đã đóng gói một túi muối; hãy mang túi đến bàn giao cho Tôn Mỹ."
            : phase === "weighed"
              ? "Túi đường trắng đã có nhãn và đủ 500 g. Bạn hãy mang túi đến bàn giao."
              : "Bạn hãy gặp Tôn Mỹ để nhận yêu cầu trước khi đóng gói."}
        </p>
      );
    }
    if ((phase === "labeled" && !sugar) || phase === "weighed")
      return (
        <button
          type="button"
          disabled={busy}
          onClick={() => void act({ type: "handoff", at })}
        >
          Bàn giao một túi {item} cho Tôn Mỹ
        </button>
      );
    if (sugar && phase === "labeled")
      return (
        <p>
          Bạn hãy kiểm tra túi đường trắng nặng 500 g tại cân trước khi bàn
          giao.
        </p>
      );
    if (phase === "accepted")
      return (
        <p>
          Bạn hãy tới bàn đóng gói để chọn nhãn tiếng Trung cho một túi {item}.
        </p>
      );
    return (
      <>
        <p>
          Tôn Mỹ cần gửi một túi {item}
          {sugar ? " nặng 500 g" : ""}. Bạn có thể giúp cô ấy đóng gói và bàn
          giao túi {item}. Tiền công mô phỏng là {logisticsWageLabel} sau khi
          bàn giao đúng.
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={() => void act({ type: "accept", at })}
        >
          Nhận yêu cầu đóng gói
        </button>
      </>
    );
  }

  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label="Thực hành logistics ở chợ"
      aria-busy={busy}
      ref={panel}
    >
      <strong>
        {at === logisticsTargets.station
          ? "Bàn đóng gói của chợ"
          : at === logisticsTargets.scale
            ? "Cân của chợ"
            : "Tôn Mỹ · Hướng dẫn bàn giao hàng"}
      </strong>
      <button type="button" disabled={busy} onClick={close}>
        Đóng
      </button>
      {shift.state === "closed" && (
        <p>
          Ca logistics diễn ra từ 08:00 đến 12:00, từ thứ Hai đến thứ Sáu theo
          giờ trong game.
        </p>
      )}
      {shift.state === "unavailable" && (
        <p>Chưa đọc được bản lưu công việc logistics.</p>
      )}
      {shift.state === "open" && task()}
      {at === logisticsTargets.npc && wageDay !== undefined && (
        <button type="button" disabled={busy} onClick={() => void claim()}>
          Nhận {logisticsWageLabel} tiền công ca ngày {wageDay}
        </button>
      )}
      {weeklyPayPreview &&
        at === logisticsTargets.npc &&
        (weekly?.state === "ready" || payIntent) && (
          <section aria-label="Tiền công theo tuần">
            {!payIntent ? (
              <button type="button" disabled={busy} onClick={openWeeklyPay}>
                Nhận công theo tuần
              </button>
            ) : (
              <>
                <p>
                  Tuần {payIntent.quote.week} đã kết thúc. Các ca sau đã làm
                  nhưng chưa lĩnh tiền công.
                </p>
                <ul>
                  {payIntent.quote.days.map((day) => (
                    <li key={day}>Ca ngày {day}: 6 CNY</li>
                  ))}
                </ul>
                <p>Tổng tiền công: {payIntent.quote.amountFen / 100} CNY.</p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void confirmWeeklyPay()}
                >
                  Xác nhận nhận công
                </button>{" "}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPayIntent(undefined)}
                >
                  Hủy
                </button>
              </>
            )}
          </section>
        )}
      {careerTask()}
      {career === "appointed" && (
        <LifeLogisticsExceptionPanel
          at={at}
          scope={scope}
          storage={storage}
          disabled={busy}
        />
      )}
      {onDestination && (
        <button type="button" disabled={busy} onClick={onDestination}>
          Đối chiếu địa chỉ nhận hàng
        </button>
      )}
      {notice && <p role="status">{notice}</p>}
      {/* Keep the active shift above optional social actions in the compact dock. */}
      {memoryPreview && at === logisticsTargets.npc && (
        <LifeMarketAcquaintance scope={scope} storage={storage} />
      )}
      {memoryPreview && favorNear && at === logisticsTargets.npc && (
        <LifeMarketAppointment
          scope={scope}
          near={favorNear}
          storage={storage}
          presence={meetingPresence}
          onChanged={onMeetingChanged}
        />
      )}
      {memoryPreview && favorNear && (
        <LifeMarketFavor
          scope={scope}
          at={at}
          near={favorNear}
          storage={storage}
        />
      )}
    </section>
  );
}
