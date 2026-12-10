import { LifeRestaurantInvitation } from "./LifeRestaurantInvitation.tsx";
import { useEffect, useState } from "react";
import type { LogisticsContext } from "../../../packages/core/life-logistics-shift.ts";
import type { MarketAppointmentAction } from "../../../packages/core/life-market-appointment.ts";
import { lifeHoursLabel } from "./LifeConvenienceHoursSign.tsx";
import {
  commitMarketAppointment,
  inspectMarketAppointment,
  marketAppointmentKey,
  type MarketMeetingPresence,
} from "./life-market-appointment-storage.ts";

export function LifeMarketAppointment({
  scope,
  near,
  storage,
  presence,
  onChanged,
}: {
  scope: LogisticsContext;
  near: () => boolean;
  presence?: () => MarketMeetingPresence | undefined;
  onChanged?: () => void;
  storage: Pick<Storage, "getItem" | "setItem">;
}) {
  const [, refresh] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === marketAppointmentKey) refresh((v) => v + 1);
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const current = inspectMarketAppointment(scope, storage, presence?.());
  if (!current || current.state === "unavailable") return null;
  async function change(action: MarketAppointmentAction) {
    if (pending) return;
    setPending(true);
    setError("");
    const ok = await commitMarketAppointment(
      scope,
      action,
      near,
      storage,
      navigator.locks,
      presence,
    );
    setPending(false);
    if (ok) {
      refresh((v) => v + 1);
      onChanged?.();
    } else setError("Chưa lưu được lựa chọn. Hãy kiểm tra lại giờ và vị trí.");
  }
  const renderTerminal = () => {
    if (current.state === "expired")
      return "Cuộc hẹn đã qua. Bạn vẫn có thể tiếp tục chơi.";
    if (current.state === "cancelled") return "Bạn đã hủy cuộc hẹn.";
    if (current.state === "declined")
      return "Không sao, chúc bạn có một buổi chiều vui vẻ.";
    return "Bạn đã gặp Tôn Mỹ.";
  };
  return (
    <section className="life-walk-clock" aria-label="Hẹn gặp Tôn Mỹ">
      {current.state === "offered" ? (
        <>
          <p lang="zh-CN">下班后，你愿意来水果摊旁边聊一会儿吗？</p>
          <p lang="zh-Latn">
            Xiàbān hòu, nǐ yuànyì lái shuǐguǒ tān pángbiān liáo yíhuìr ma?
          </p>
          <p>
            Tan ca rồi, bạn có muốn gặp tôi cạnh sạp trái cây để trò chuyện một
            lát không? Bạn có thể chọn giờ vào ngày {current.day} trong game.
          </p>
          {current.slots.map((slot) => (
            <button
              type="button"
              key={slot}
              disabled={pending}
              onClick={() =>
                void change({ type: "accept", day: current.day, slot })
              }
            >
              Nhận hẹn lúc {lifeHoursLabel(slot)}
            </button>
          ))}
          <button
            type="button"
            disabled={pending}
            onClick={() => void change({ type: "decline", day: current.day })}
          >
            Từ chối cuộc hẹn
          </button>
        </>
      ) : current.state === "scheduled" || current.state === "window" ? (
        <>
          <p>
            Hẹn lúc {lifeHoursLabel(current.record.slot)}, ngày{" "}
            {current.record.day}, cạnh sạp trái cây.
          </p>
          {current.state === "window" &&
            (current.ready ? (
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  void change({
                    type: "meet",
                    day: current.record.day,
                    expectedSlot: current.record.slot,
                  })
                }
              >
                Bắt đầu trò chuyện
              </button>
            ) : (
              <p role="status">
                Bạn và Tôn Mỹ cần có mặt đúng điểm hẹn cạnh sạp trái cây.
              </p>
            ))}
          {current.slots.map((slot) => (
            <button
              type="button"
              key={slot}
              disabled={pending}
              onClick={() =>
                void change({
                  type: "reschedule",
                  day: current.record.day,
                  expectedSlot: current.record.slot,
                  slot,
                })
              }
            >
              Đổi sang {lifeHoursLabel(slot)}
            </button>
          ))}
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              void change({
                type: "cancel",
                day: current.record.day,
                expectedSlot: current.record.slot,
              })
            }
          >
            Hủy cuộc hẹn
          </button>
        </>
      ) : (
        <>
          <p>{renderTerminal()}</p>
          {current.state === "met" && (
            <div aria-label="Trò chuyện sau ca">
              <p lang="zh-CN">今天辛苦了。我们在这儿休息一会儿吧。</p>
              <p lang="zh-Latn">
                Jīntiān xīnkǔ le. Wǒmen zài zhèr xiūxi yíhuìr ba.
              </p>
              <p>
                Tôn Mỹ: Hôm nay bạn đã vất vả rồi. Chúng ta nghỉ ở đây một lát
                nhé.
              </p>
              <p lang="zh-CN">好啊，谢谢你叫我一起休息。</p>
              <p lang="zh-Latn">Hǎo a, xièxie nǐ jiào wǒ yìqǐ xiūxi.</p>
              <p>Bạn: Được chứ. Cảm ơn bạn đã rủ tôi nghỉ cùng.</p>
            </div>
          )}
        </>
      )}
      {error && <p role="status">{error}</p>}
      {current.state === "met" && (
        <LifeRestaurantInvitation
          scope={scope}
          storage={storage}
          presence={presence}
        />
      )}
    </section>
  );
}
