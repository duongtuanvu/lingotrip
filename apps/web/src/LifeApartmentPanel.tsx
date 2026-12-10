import { useEffect, useRef, useState } from "react";
import {
  apartmentLease,
  apartmentRest,
  quoteApartmentLease,
  readApartmentLease,
  type ApartmentLeaseScope,
} from "../../../packages/core/life-apartment-lease.ts";
import {
  quoteApartmentRenewal,
  readApartmentRenewal,
  type ApartmentRenewalQuote,
} from "../../../packages/core/life-apartment-renewal.ts";
import { lifeHome } from "../../../packages/core/life-worlds.ts";
import {
  createLifeClock,
  readLifeCalendar,
} from "../../../packages/core/life-clock.ts";
import {
  lifeClockStorageKey,
  loadLifeClock,
  saveLifeClock,
} from "./life-clock-storage.ts";
import {
  loadLifeWallet,
  writeLifeApartmentRenewal,
  writeLifeWallet,
  type LifeApartmentRenewalPresence,
} from "./life-wallet-storage.ts";

export type ApartmentPanelMode = "lease" | "rest";
type StorageIO = Pick<Storage, "getItem" | "setItem">;
type Props = {
  mode: ApartmentPanelMode;
  scope: ApartmentLeaseScope;
  storage: StorageIO;
  renewalPreview?: boolean;
  refreshToken?: number;
  getRenewalPresence?: () => LifeApartmentRenewalPresence | undefined;
  onClose: () => void;
  onWallet: () => void;
  onClock: () => void;
};

function inspect(scope: ApartmentLeaseScope, storage: StorageIO) {
  const clock = loadLifeClock(scope, storage);
  const wallet = loadLifeWallet(scope, storage);
  const time =
    clock.state === "saved"
      ? clock.clock
      : clock.state === "empty"
        ? createLifeClock(480)
        : undefined;
  return { clock, wallet, time };
}

export function LifeApartmentPanel({
  mode,
  scope,
  storage,
  renewalPreview = false,
  refreshToken,
  getRenewalPresence,
  onClose,
  onWallet,
  onClock,
}: Props) {
  const [snapshot, setSnapshot] = useState(() => inspect(scope, storage));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const panel = useRef<HTMLElement>(null);
  const renewalWriting = useRef(false);
  const [renewalIntent, setRenewalIntent] = useState<{
    quote: ApartmentRenewalQuote;
    sceneEpoch: number;
  }>();
  useEffect(() => {
    if (!renewalPreview) return;
    const current = { destination: scope.destination, world: scope.world };
    const refresh = () => setSnapshot(inspect(current, storage));
    const sync = (event: StorageEvent) => {
      if (
        event.key === null ||
        event.key === lifeClockStorageKey(current) ||
        event.key === "lingotrip:life:wallet:v1:china"
      )
        refresh();
    };
    refresh();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [scope.destination, scope.world, storage, renewalPreview, refreshToken]);
  const { wallet, time } = snapshot;
  const valid = wallet.state === "saved" && time;
  const stay = valid
    ? readApartmentLease(scope, wallet.inventory, time)
    : undefined;
  const offer =
    valid && mode === "lease"
      ? quoteApartmentLease(scope, wallet.inventory, time)
      : undefined;
  const renewal =
    renewalPreview &&
    mode === "lease" &&
    wallet.state === "saved" &&
    snapshot.clock.state === "saved"
      ? readApartmentRenewal(scope, wallet.inventory, snapshot.clock.clock)
      : undefined;
  function prepareRenewal() {
    if (
      renewalWriting.current ||
      busy ||
      wallet.state !== "saved" ||
      snapshot.clock.state !== "saved" ||
      renewal?.state !== "available"
    )
      return;
    const here = getRenewalPresence?.();
    const quote = quoteApartmentRenewal(
      scope,
      wallet.inventory,
      snapshot.clock.clock,
    );
    if (!here || !quote) {
      setNotice("Hãy đứng cạnh bàn hợp đồng rồi kiểm tra lại kỳ thuê.");
      return;
    }
    setNotice("");
    setRenewalIntent({ quote, sceneEpoch: here.sceneEpoch });
  }
  async function confirmRenewal() {
    const choice = renewalIntent;
    if (
      !choice ||
      busy ||
      renewalWriting.current ||
      !renewalPreview ||
      mode !== "lease" ||
      scope.destination !== "china" ||
      scope.world !== lifeHome.world
    )
      return;
    renewalWriting.current = true;
    setBusy(true);
    try {
      const result = await writeLifeApartmentRenewal(
        {
          mode: "life",
          destination: "china",
          world: lifeHome.world,
          preview: true,
        },
        {
          quote: choice.quote,
          sceneEpoch: choice.sceneEpoch,
          getPresence: () =>
            panel.current?.isConnected && !document.hidden
              ? getRenewalPresence?.()
              : undefined,
        },
        storage,
        navigator.locks,
      );
      if (!panel.current?.isConnected) return;
      setRenewalIntent(undefined);
      setSnapshot(inspect(scope, storage));
      if (result.state === "saved") {
        setNotice("Đã gia hạn căn hộ 14 đêm.");
        onWallet();
      } else
        setNotice(
          "Chưa gia hạn. Kiểm tra giờ, số dư và vị trí bàn hợp đồng rồi xác nhận lại.",
        );
    } finally {
      renewalWriting.current = false;
      if (panel.current?.isConnected) setBusy(false);
    }
  }
  const rest =
    valid && mode === "rest"
      ? apartmentRest(scope, wallet.inventory, time)
      : undefined;
  const funds = wallet.state === "saved" ? wallet.inventory.fen : 0;
  const price = apartmentLease.priceFen / 100;
  async function pay() {
    const key = lifeClockStorageKey(scope);
    const locks = navigator.locks;
    if (busy || !offer || funds < offer.priceFen) return;
    if (!key || !locks) {
      setNotice("Thiết bị chưa lưu được lượt thuê.");
      return;
    }
    setBusy(true);
    try {
      const result = await locks.request(key, async () => {
        const { time } = inspect(scope, storage);
        return time
          ? writeLifeWallet(
              scope,
              { kind: "rent-apartment", quote: offer, clock: time },
              storage,
              locks,
            )
          : undefined;
      });
      setSnapshot(inspect(scope, storage));
      if (result?.state === "saved") {
        setNotice("Bạn đã thuê căn hộ. Bạn có thể nghỉ qua đêm tại giường.");
        onWallet();
      } else setNotice("Chưa đặt thuê. Hãy kiểm tra lại ngày thuê và số dư.");
    } catch {
      setNotice("Thiết bị chưa lưu được lượt thuê.");
    } finally {
      setBusy(false);
    }
  }
  async function sleep() {
    if (busy || !rest) return;
    const { wallet, time, clock } = inspect(scope, storage);
    const fresh =
      time && wallet.state === "saved"
        ? apartmentRest(scope, wallet.inventory, time)
        : undefined;
    if (!fresh || fresh.elapsedMinutes !== rest.elapsedMinutes) {
      setSnapshot(inspect(scope, storage));
      setNotice("Giờ hoặc lượt thuê đã thay đổi. Bạn hãy kiểm tra lại.");
      return;
    }
    setBusy(true);
    try {
      const result = await saveLifeClock(
        scope,
        rest,
        clock.state === "saved" ? clock.clock.elapsedMinutes : null,
        storage,
        navigator.locks,
      );
      setSnapshot(inspect(scope, storage));
      if (result.state === "saved") {
        onClock();
        setNotice(
          `Bạn đã nghỉ qua đêm. Bây giờ là 08:00 ngày ${readLifeCalendar(result.clock).day}.`,
        );
      } else setNotice("Chưa lưu được giờ nghỉ. Bạn có thể thử lại.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="life-walk-clock life-hotel-note"
      ref={panel}
      aria-label={
        mode === "lease" ? "Thuê căn hộ Đông Thành" : "Nghỉ tại căn hộ"
      }
    >
      <strong>
        {mode === "lease" ? "Thuê căn hộ Đông Thành" : "Nghỉ tại căn hộ"}
      </strong>
      <button type="button" disabled={busy} onClick={onClose}>
        Đóng
      </button>
      {mode === "lease" && (
        <p>
          {apartmentLease.nights} đêm giá {price} CNY trong game. Xem nhà miễn
          phí. Hệ thống không tự gia hạn.
        </p>
      )}
      {stay &&
        (renewalPreview && mode === "lease" ? (
          <p>Hợp đồng hiện tại: đến 12:00 ngày {stay.checkoutDay}.</p>
        ) : (
          <p>Lượt thuê có hiệu lực đến 12:00 ngày {stay.checkoutDay}.</p>
        ))}
      {renewal?.state === "too-early" && (
        <p>Có thể gia hạn trong 72 giờ cuối của kỳ thuê.</p>
      )}
      {renewal?.state === "insufficient-funds" && (
        <p>Ví Life chưa đủ 35 CNY để gia hạn.</p>
      )}
      {renewal?.state === "already-renewed" && (
        <p>
          Kỳ đã gia hạn: từ 12:00 ngày {renewal.checkoutDay} đến 12:00 ngày{" "}
          {renewal.renewalCheckoutDay}.
        </p>
      )}
      {renewal?.state === "available" && !renewalIntent && (
        <button type="button" disabled={busy} onClick={prepareRenewal}>
          Gia hạn căn hộ
        </button>
      )}
      {renewalIntent && (
        <div role="group" aria-label="Xác nhận gia hạn căn hộ">
          <p>
            Gia hạn thêm 14 đêm, giá 35 CNY mô phỏng. Kỳ tiếp theo bắt đầu lúc
            12:00 ngày {renewalIntent.quote.startDay}.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void confirmRenewal()}
          >
            Xác nhận gia hạn
          </button>{" "}
          <button
            type="button"
            disabled={busy}
            onClick={() => setRenewalIntent(undefined)}
          >
            Hủy
          </button>
        </div>
      )}
      {offer && (
        <>
          <p>
            Ngày thuê: {offer.day}. Hết hạn lúc 12:00 ngày {offer.checkoutDay}.
          </p>
          {funds < offer.priceFen ? (
            <p>Ví Life không đủ {price} CNY để thuê căn hộ.</p>
          ) : (
            <button type="button" disabled={busy} onClick={() => void pay()}>
              Xác nhận thuê {apartmentLease.nights} đêm
            </button>
          )}
        </>
      )}
      {rest && (
        <button type="button" disabled={busy} onClick={() => void sleep()}>
          Nghỉ qua đêm ở căn hộ
        </button>
      )}
      {mode === "rest" && !stay && (
        <p>Bạn cần có lượt thuê căn hộ còn hiệu lực để nghỉ qua đêm tại đây.</p>
      )}
      {mode === "lease" && wallet.state === "empty" && (
        <p>Hãy mở ví Life trước khi thuê căn hộ.</p>
      )}
      {mode === "lease" && wallet.state !== "empty" && !stay && !offer && (
        <p>Chưa thể xác nhận giá thuê. Hãy kiểm tra lại dữ liệu Life.</p>
      )}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
