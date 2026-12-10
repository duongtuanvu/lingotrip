import { useId, useState } from "react";
import {
  lifeFoodCatalog,
  type LifeFoodBasketQuote,
} from "../../../packages/core/life-food-basket.ts";
import {
  lifeFoodStartingStock,
  type LifeFoodReceipt,
} from "../../../packages/core/life-food-purchase.ts";

export type LifeMarketFoodPoint =
  | "fruit-crate"
  | "market-scale"
  | "packing-station"
  | "sun";
export type LifeMarketFoodStage = "empty" | "selected" | "weighed" | "packed";

const banana = lifeFoodCatalog.banana;
const currency = (fen: number) => `¥${(fen / 100).toFixed(2)}`;
const points = {
  "fruit-crate": "Sạp trái cây",
  "market-scale": "Cân ở quầy tính tiền",
  "packing-station": "Bàn đóng gói",
  sun: "Quầy của Tôn Mỹ",
} as const;

export function LifeMarketFoodPanel({
  at,
  stage,
  quantity,
  weightGrams,
  quote,
  receipt,
  pending,
  error,
  onAdd,
  onWeigh,
  onPack,
  onPay,
  onAbandon,
  onClose,
  onLogistics,
}: {
  at: LifeMarketFoodPoint;
  stage: LifeMarketFoodStage;
  quantity?: number;
  weightGrams?: number;
  quote?: LifeFoodBasketQuote;
  receipt?: LifeFoodReceipt;
  pending: boolean;
  error?: string;
  onAdd: (quantity: number) => void;
  onWeigh: () => void;
  onPack: () => void;
  onPay: () => void;
  onAbandon: () => void;
  onClose: () => void;
  onLogistics?: () => void;
}) {
  const quantityId = useId();
  const [draftInput, setDraftInput] = useState<string>();
  const input = draftInput ?? String(quantity ?? 1);
  const draft = Number(input);
  const valid =
    Number.isSafeInteger(draft) && draft >= 1 && draft <= lifeFoodStartingStock;
  const count = quote?.lines[0]?.quantity ?? quantity;
  const totalFen = quote?.totalFen ?? (count ? count * banana.unitFen : 0);
  const paid = receipt?.lines[0];
  const button = (label: string, action: () => void) => (
    <button type="button" disabled={pending} onClick={action}>
      {label}
    </button>
  );

  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label="Mua thực phẩm ở chợ"
      aria-busy={pending}
    >
      <h2>Mua thực phẩm ở chợ</h2>
      <p>{points[at]}</p>
      {receipt && paid ? (
        <section aria-label="Biên nhận mua thực phẩm">
          <h3>Biên nhận mua thực phẩm</h3>
          <p role="status">
            Bạn đã mua {paid.quantity} quả chuối và cất vào túi Life.
          </p>
          <p>
            Đã thanh toán <strong>{currency(receipt.totalFen)}</strong>. Số dư
            sau giao dịch là <strong>{currency(receipt.afterFen)}</strong>.
          </p>
        </section>
      ) : (
        <>
          {at === "fruit-crate" ? (
            <>
              <p>
                Chuối: <span lang="zh-CN">香蕉</span> (
                <span lang="zh-Latn">xiāngjiāo</span>). Mỗi quả chuối có giá{" "}
                {currency(banana.unitFen)} trong trò chơi.
              </p>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!pending && valid && draft !== quantity) {
                    onAdd(draft);
                    setDraftInput(undefined);
                  }
                }}
              >
                <label htmlFor={quantityId}>Số quả chuối</label>{" "}
                <input
                  id={quantityId}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={lifeFoodStartingStock}
                  step={1}
                  required
                  value={input}
                  disabled={pending}
                  style={{ maxWidth: "6rem" }}
                  onChange={(event) => setDraftInput(event.currentTarget.value)}
                />
                {valid && (
                  <p>
                    Tạm tính cho {draft} quả chuối:{" "}
                    <strong>{currency(draft * banana.unitFen)}</strong>.
                  </p>
                )}
                <button
                  type="submit"
                  disabled={pending || !valid || draft === quantity}
                >
                  {quantity ? "Cập nhật số lượng" : "Thêm vào giỏ"}
                </button>
              </form>
            </>
          ) : stage === "empty" ? (
            <p>Bạn hãy đến sạp trái cây để chọn chuối trước.</p>
          ) : null}
          {stage !== "empty" && count !== undefined && (
            <p>
              Giỏ có {count} quả chuối, {currency(banana.unitFen)} mỗi quả. Tổng
              tiền: <strong>{currency(totalFen)}</strong>.
            </p>
          )}
          {stage === "selected" &&
            (at === "market-scale" ? (
              <>
                <p>Bạn hãy đặt giỏ chuối lên cân để kiểm tra khối lượng.</p>
                {button("Cân giỏ hàng", onWeigh)}
              </>
            ) : (
              <p>Bạn hãy mang giỏ chuối đến cân ở quầy tính tiền.</p>
            ))}
          {stage === "weighed" && (
            <>
              {weightGrams !== undefined && (
                <p>
                  Cân mô phỏng hiển thị {weightGrams} g. Giá vẫn được tính theo
                  số quả chuối.
                </p>
              )}
              {at === "packing-station" ? (
                button("Đóng gói giỏ hàng", onPack)
              ) : (
                <p>Bạn hãy mang giỏ chuối đã cân đến bàn đóng gói.</p>
              )}
            </>
          )}
          {stage === "packed" &&
            (at === "sun" ? (
              quote ? (
                <>
                  <p>Ví Life chỉ bị trừ tiền khi bạn xác nhận mua.</p>
                  {button("Xác nhận mua", onPay)}
                </>
              ) : (
                <p role="status">
                  Bạn hãy kiểm tra Ví Life rồi gặp lại Tôn Mỹ.
                </p>
              )
            ) : (
              <p>Bạn hãy mang giỏ đã đóng gói đến gặp Tôn Mỹ để thanh toán.</p>
            ))}
          {stage !== "empty" && button("Hủy giỏ hàng", onAbandon)}
        </>
      )}
      {error && <p role="status">{error}</p>}
      {onLogistics && button("Trao đổi công việc", onLogistics)}
      {button("Quay lại chợ", onClose)}
    </section>
  );
}
