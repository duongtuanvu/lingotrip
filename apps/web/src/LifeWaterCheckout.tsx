const formatCny = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "CNY",
  currencyDisplay: "code",
});
const amount = (fen: number) => formatCny.format(fen / 100);

export type LifeWaterCheckoutStatus =
  | {
      state:
        | "idle"
        | "busy"
        | "insufficient"
        | "stale"
        | "unavailable"
        | "invalid"
        | "wallet-missing"
        | "out-of-stock";
    }
  | {
      state: "paid";
      amountFen: number;
      balanceFen: number;
      waterCount: number;
    };

const notices = {
  busy: "Đang ghi giao dịch vào ví Life. Vui lòng chờ.",
  insufficient:
    "Ví Life không đủ tiền để mua 1 chai nước. Ví chưa bị trừ tiền.",
  stale:
    "Đơn hàng hoặc ví Life vừa thay đổi. Hãy chọn lại chai nước trước khi thanh toán.",
  unavailable: "Không thể lưu giao dịch vào ví Life. Ví chưa bị trừ tiền.",
  invalid:
    "Không xác nhận được đơn hàng này. Hãy chọn lại chai nước trước khi thanh toán.",
  "out-of-stock": "Cửa hàng đã hết chai nước này. Ví chưa bị trừ tiền.",
  "wallet-missing": "Bạn chưa mở ví Life. Hãy mở ví trước khi mua nước.",
} as const;

export function LifeWaterCheckout({
  quote,
  status,
  onConfirm,
}: {
  quote?: Readonly<{ amountFen: number }>;
  status: LifeWaterCheckoutStatus;
  onConfirm: () => void;
}) {
  const hasQuote =
    !!quote && Number.isSafeInteger(quote.amountFen) && quote.amountFen > 0;
  const canConfirm =
    hasQuote && (status.state === "idle" || status.state === "unavailable");

  return (
    <section aria-label="Thanh toán nước trong Life">
      <h3>Thanh toán 1 chai nước</h3>
      <p>
        <span lang="zh-Hans">请问，这瓶水多少钱？</span>
        {" · "}
        Xin hỏi, chai nước này giá bao nhiêu tiền?
      </p>
      {status.state === "paid" ? (
        <>
          <p role="status">Đã mua 1 chai nước bằng ví Life.</p>
          <dl>
            <dt>Đã thanh toán</dt>
            <dd>{amount(status.amountFen)}</dd>
            <dt>Số dư ví Life</dt>
            <dd>{amount(status.balanceFen)}</dd>
            <dt>Nước đang có</dt>
            <dd>{status.waterCount} chai</dd>
          </dl>
        </>
      ) : (
        <>
          {hasQuote ? (
            <dl>
              <dt>Mặt hàng</dt>
              <dd>1 chai nước</dd>
              <dt>Tổng thanh toán</dt>
              <dd>{amount(quote.amountFen)}</dd>
            </dl>
          ) : (
            status.state === "idle" && (
              <p>Hãy chọn 1 chai nước ở quầy trước khi thanh toán.</p>
            )
          )}
          {status.state !== "idle" && (
            <p role="status">{notices[status.state]}</p>
          )}
          {hasQuote && (
            <button type="button" disabled={!canConfirm} onClick={onConfirm}>
              Xác nhận mua 1 chai nước
            </button>
          )}
          {canConfirm && <p>Khoản thanh toán này chỉ dùng tiền trong game.</p>}
        </>
      )}
    </section>
  );
}
