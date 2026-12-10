import { useEffect, useState } from "react";
import type { LogisticsContext } from "../../../packages/core/life-logistics-shift.ts";
import {
  type RestaurantInvitationAction,
  restaurantInvitation,
} from "../../../packages/core/life-restaurant-invitation.ts";
import {
  readRestaurantCompanionMemory,
  restaurantCompanionMemoryKey,
} from "./life-restaurant-companion-memory-storage.ts";
import { lifeClockStorageKey } from "./life-clock-storage.ts";
import { lifeHoursLabel } from "./LifeConvenienceHoursSign.tsx";
import {
  marketAppointmentKey,
  type MarketMeetingPresence,
} from "./life-market-appointment-storage.ts";
import {
  restaurantInvitationKey,
  readRestaurantInvitation,
  writeRestaurantInvitation,
} from "./life-restaurant-invitation-storage.ts";

export function LifeRestaurantInvitation({
  scope,
  storage,
  presence,
}: {
  scope: LogisticsContext;
  storage: Pick<Storage, "getItem" | "setItem">;
  presence?: () => MarketMeetingPresence | undefined;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [, refresh] = useState(0);
  const preview =
    new URLSearchParams(window.location.search).get(
      "life-restaurant-companion",
    ) === "preview";
  const context = { ...scope, mode: "life", preview } as const;
  useEffect(() => {
    if (!preview) return;
    const clockKey = lifeClockStorageKey({
      destination: "china",
      world: restaurantInvitation.market,
    });
    function refreshFromTab(event: StorageEvent) {
      if (
        event.key === null ||
        event.key === restaurantInvitationKey ||
        event.key === restaurantCompanionMemoryKey ||
        event.key === "lingotrip:life:wallet:v1:china" ||
        event.key === clockKey ||
        event.key === marketAppointmentKey
      )
        refresh((n) => n + 1);
    }
    window.addEventListener("storage", refreshFromTab);
    return () => window.removeEventListener("storage", refreshFromTab);
  }, [preview]);
  if (!preview) return null;
  const memory = readRestaurantCompanionMemory(context, storage);
  if (memory)
    return (
      <section aria-label="Hẹn ăn tối với Tôn Mỹ">
        <h3>Sau bữa tối với Tôn Mỹ</h3>
        <p lang="zh-Hans">谢谢你和我一起吃晚饭。</p>
        <p lang="zh-Latn">Xièxie nǐ hé wǒ yìqǐ chī wǎnfàn.</p>
        <p>Cảm ơn bạn đã cùng tôi ăn tối.</p>
      </section>
    );
  const view = readRestaurantInvitation(context, storage);
  if (view.state === "unavailable") return null;
  async function change(action: RestaurantInvitationAction) {
    if (pending) return;
    setPending(true);
    setError("");
    const result = await writeRestaurantInvitation(
      context,
      action,
      storage,
      navigator.locks,
      () => presence?.(),
    );
    if (result.state !== "saved")
      setError(
        "Chưa lưu được lựa chọn. Bạn hãy đứng gần Tôn Mỹ và kiểm tra giờ hẹn.",
      );
    setPending(false);
    refresh((v) => v + 1);
  }
  const offer =
    view.state === "offered"
      ? view.offer
      : {
          source: view.record.source,
          day: view.record.day,
          minuteOfDay: view.record.minuteOfDay,
        };
  return (
    <section aria-label="Hẹn ăn tối với Tôn Mỹ" aria-busy={pending}>
      <h3>Hẹn ăn tối với Tôn Mỹ</h3>
      {view.state === "offered" ? (
        <>
          <p lang="zh-Hans">你愿意和我一起去餐馆吃晚饭吗？</p>
          <p lang="zh-Latn">Nǐ yuànyì hé wǒ yìqǐ qù cānguǎn chī wǎnfàn ma?</p>
          <p>Tôn Mỹ: Bạn có muốn cùng tôi đến nhà hàng ăn tối không?</p>
          <p>
            Giờ hẹn: {lifeHoursLabel(offer.minuteOfDay)}, ngày {offer.day} trong
            game.
          </p>
          <button
            type="button"
            disabled={pending}
            onClick={() => void change({ type: "accept", offer })}
          >
            Nhận lời mời ăn tối
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => void change({ type: "decline", offer })}
          >
            Từ chối lời mời ăn tối
          </button>
        </>
      ) : view.state === "planned" ? (
        <>
          <p role="status">
            Bạn đã hẹn ăn tối lúc {lifeHoursLabel(offer.minuteOfDay)}, ngày{" "}
            {offer.day} trong game.
          </p>
          <button
            type="button"
            disabled={pending}
            onClick={() => void change({ type: "cancel", offer })}
          >
            Hủy hẹn ăn tối
          </button>
        </>
      ) : view.state === "expired" ? (
        <p>Giờ hẹn đã qua. Bạn vẫn có thể tiếp tục chơi.</p>
      ) : view.state === "declined" ? (
        <p>Bạn đã từ chối lời mời ăn tối.</p>
      ) : view.state === "cancelled" ? (
        <p>Bạn đã hủy hẹn ăn tối.</p>
      ) : null}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
