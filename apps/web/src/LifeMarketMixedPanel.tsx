import { LocalListening } from "./LocalListening.tsx";
import { useId, useState } from "react";
import type { LifeFoodBasketQuote } from "../../../packages/core/life-food-basket.ts";
import type { LifeFoodBasketV2Quote } from "../../../packages/core/life-food-basket-v2.ts";
import type { LifeFoodBasketV3Quote } from "../../../packages/core/life-food-basket-v3.ts";
import type { LifeFoodBasketV4Quote } from "../../../packages/core/life-food-basket-v4.ts";
import type { LifeFoodReceiptV4 } from "../../../packages/core/life-food-purchase-v4.ts";
import { lifeMarketFreshLanguage } from "../../../packages/core/life-market-fresh-language.ts";
import { lifeFoodMarketAdditionCopy } from "../../../packages/core/life-food-market-additions.ts";
import { lifeFoodGarlicCopy } from "../../../packages/core/life-food-garlic.ts";
import type { LifeFoodReceipt } from "../../../packages/core/life-food-purchase.ts";
import type { LifeFoodReceiptV2 } from "../../../packages/core/life-food-purchase-v2.ts";
import type { LifeFoodReceiptV3 } from "../../../packages/core/life-food-purchase-v3.ts";
import { lifeMarketMixedOffers as offers } from "./life-market-mixed-cart.ts";

const freshCopy = (shelf: keyof typeof lifeMarketFreshLanguage) => {
  const language = lifeMarketFreshLanguage[shelf];
  return {
    zh: language.hanzi,
    pinyin: language.pinyin,
    quantityLabel: language.quantityLabel,
    choose: language.instruction,
  };
};
const copy = {
  banana: {
    zh: "香蕉",
    pinyin: "xiāngjiāo",
    quantityLabel: "Số quả chuối",
    choose: "Bạn hãy chọn số quả chuối muốn mua.",
  },
  ...lifeFoodMarketAdditionCopy,
  garlic: lifeFoodGarlicCopy,
  egg: freshCopy("market-egg-tray"),
  "chicken-pack": freshCopy("market-meat-case"),
};

type FoodItem = keyof typeof offers;
export type LifeMarketMixedPoint =
  | (typeof offers)[FoodItem]["shelf"]
  | "market-scale"
  | "packing-station"
  | "sun";
export type LifeMarketMixedStage = "empty" | "selected" | "weighed" | "packed";
export type LifeMarketMixedLine = Readonly<{
  item: FoodItem;
  quantity: number;
}>;
type TotalsLine = LifeMarketMixedLine & Readonly<{ lineFen: number }>;

const displayedPoints = {
  "fruit-crate": "Sạp trái cây",
  "vegetable-crate": "Sạp rau củ",
  "dry-goods": "Sạp gạo, muối và đường",
  aromatics: "Rổ hành, gừng và tỏi",
  "market-egg-tray": "Khay trứng",
  "market-meat-case": "Tủ thịt tươi",
  "market-scale": "Cân ở quầy tính tiền",
  "packing-station": "Bàn đóng gói",
  sun: "Quầy của Tôn Mỹ",
} as const;
const shelfItems = {
  "fruit-crate": "banana",
  "vegetable-crate": "tomato",
  "dry-goods": "rice",
  aromatics: "garlic",
  "market-egg-tray": "egg",
  "market-meat-case": "chicken-pack",
} as const;
const money = (fen: number) => `¥${(fen / 100).toFixed(2)}`;
const riceStep = offers.rice.gramsPerUnit;
const shownAmount = ({ item, quantity }: LifeMarketMixedLine) =>
  item === "rice"
    ? `${quantity * riceStep} g gạo`
    : item === "chicken-pack"
      ? `${quantity} khay thịt gà (${offers[item].gramsPerUnit} g mỗi khay)`
      : `${quantity} ${offers[item].unit} ${offers[item].noun}`;

function FoodLines({ lines }: { lines: readonly TotalsLine[] }) {
  return (
    <ul aria-label="Các món trong giỏ">
      {lines.map((line) => (
        <li key={line.item}>
          {shownAmount(line)}: {money(line.lineFen)}
        </li>
      ))}
    </ul>
  );
}

function ShelfForm({
  item,
  quantity,
  pending,
  onAdd,
}: {
  item: FoodItem;
  quantity: number;
  pending: boolean;
  onAdd: (quantity: number) => void;
}) {
  const quantityId = useId();
  const [input, setInput] = useState<string>();
  const isRice = item === "rice";
  const step = isRice ? riceStep : 1;
  const maxQuantity = offers[item].maxQuantity;
  const current = quantity * step;
  const value = input ?? String(current || step);
  const units = Number(value) / step;
  const modifying = quantity > 0;
  const min = modifying ? 0 : step;
  const valid =
    value.trim() !== "" &&
    Number.isSafeInteger(units) &&
    units >= (modifying ? 0 : 1) &&
    units <= maxQuantity;
  const lesson = copy[item];
  const terms = offers[item];
  const fresh =
    item === "egg" || item === "chicken-pack"
      ? lifeMarketFreshLanguage[offers[item].shelf]
      : undefined;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (pending || !valid || units === quantity) return;
        onAdd(units);
        setInput(undefined);
      }}
    >
      <p>
        {lesson.choose} <span lang="zh-CN">{lesson.zh}</span> (
        <span lang="zh-Latn">{lesson.pinyin}</span>).
      </p>
      <LocalListening text={lesson.zh} locale="zh-CN" label="tên hàng" />
      {fresh && (
        <details>
          <summary>Câu mẫu khi mua</summary>
          <p lang="zh-CN">{fresh.example.hanzi}</p>
          <p lang="zh-Latn">{fresh.example.pinyin}</p>
          <p>{fresh.example.vietnamese}</p>
          <LocalListening
            text={fresh.example.hanzi}
            locale="zh-CN"
            label="câu mẫu"
          />
        </details>
      )}
      {item === "chicken-pack" && (
        <p>
          Mỗi khay thịt gà đóng sẵn nặng {terms.gramsPerUnit} g. Bạn hãy chọn số
          khay.
        </p>
      )}
      <label htmlFor={quantityId}>
        {isRice ? "Khối lượng gạo (g)" : lesson.quantityLabel}
      </label>{" "}
      <input
        id={quantityId}
        type="number"
        inputMode="numeric"
        min={min}
        max={maxQuantity * step}
        step={step}
        value={value}
        onChange={(event) => setInput(event.currentTarget.value)}
        disabled={pending}
        required
      />
      <p>
        Giá trong trò chơi: {money(terms.unitFen)}{" "}
        {isRice ? "mỗi 100 g" : `mỗi ${terms.unit}`}.
        {valid && units > 0 && (
          <>
            {" "}
            Tạm tính cho {shownAmount({ item, quantity: units })}:{" "}
            <strong>{money(terms.unitFen * units)}</strong>.
          </>
        )}
      </p>
      {(isRice || modifying) && (
        <p>
          {isRice && "Bạn hãy nhập khối lượng theo từng bước 100 g."}
          {isRice && modifying && " "}
          {modifying && "Bạn có thể nhập 0 để bỏ món này khỏi giỏ."}
        </p>
      )}
      <button type="submit" disabled={pending || !valid || units === quantity}>
        {modifying ? "Cập nhật số lượng" : "Thêm vào giỏ"}
      </button>
    </form>
  );
}

export function LifeMarketMixedPanel({
  at,
  stage,
  lines,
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
  at: LifeMarketMixedPoint;
  stage: LifeMarketMixedStage;
  lines: readonly LifeMarketMixedLine[];
  weightGrams?: number;
  quote?:
    | LifeFoodBasketV2Quote
    | LifeFoodBasketQuote
    | LifeFoodBasketV3Quote
    | LifeFoodBasketV4Quote;
  receipt?:
    | LifeFoodReceiptV2
    | LifeFoodReceipt
    | LifeFoodReceiptV3
    | LifeFoodReceiptV4;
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
  const item =
    at in shelfItems ? shelfItems[at as keyof typeof shelfItems] : undefined;
  const rows =
    quote?.lines ??
    lines.map((line) => ({
      ...line,
      lineFen: offers[line.item].unitFen * line.quantity,
    }));
  const total =
    quote?.totalFen ?? rows.reduce((sum, row) => sum + row.lineFen, 0);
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
      <p>{displayedPoints[at]}</p>
      {receipt ? (
        <section aria-label="Biên nhận mua thực phẩm">
          <h3>Biên nhận mua thực phẩm</h3>
          <p role="status">Bạn đã mua các món sau và cất vào túi Life.</p>
          <FoodLines lines={receipt.lines} />
          <p>
            Đã thanh toán <strong>{money(receipt.totalFen)}</strong>. Số dư sau
            giao dịch là <strong>{money(receipt.afterFen)}</strong>.
          </p>
        </section>
      ) : (
        <>
          {item && (
            <ShelfForm
              key={item}
              item={item}
              quantity={lines.find((line) => line.item === item)?.quantity ?? 0}
              pending={pending}
              onAdd={onAdd}
            />
          )}
          {rows.length > 0 && (
            <section aria-label="Giỏ thực phẩm">
              <FoodLines lines={rows} />
              <p>
                Tổng tiền: <strong>{money(total)}</strong>.
              </p>
            </section>
          )}
          {stage === "empty" && !item && (
            <p>
              Bạn hãy đến sạp trái cây, rau củ, gạo hoặc rổ gia vị để chọn thực
              phẩm.
            </p>
          )}
          {stage === "selected" &&
            (at === "market-scale" ? (
              button("Cân giỏ hàng", onWeigh)
            ) : (
              <p>Bạn hãy mang giỏ thực phẩm đến cân ở quầy tính tiền.</p>
            ))}
          {(stage === "weighed" || stage === "packed") &&
            weightGrams !== undefined && (
              <p>
                Cân mô phỏng hiển thị {weightGrams} g. Chuối và cà chua vẫn tính
                giá theo số quả; tỏi tính theo củ và gạo theo mỗi 100 g.
                {lines.some(
                  ({ item }) => item === "egg" || item === "chicken-pack",
                ) && " Trứng tính theo quả và thịt gà tính theo khay đóng sẵn."}
              </p>
            )}
          {stage === "weighed" &&
            (at === "packing-station" ? (
              button("Đóng gói giỏ hàng", onPack)
            ) : (
              <p>Bạn hãy mang giỏ đã cân đến bàn đóng gói.</p>
            ))}
          {stage === "packed" &&
            (at !== "sun" ? (
              <p>Bạn hãy mang giỏ đã đóng gói đến gặp Tôn Mỹ để thanh toán.</p>
            ) : quote ? (
              <>
                <p>Ví Life chỉ bị trừ tiền khi bạn xác nhận mua.</p>
                {button("Xác nhận mua", onPay)}
              </>
            ) : (
              <p role="status">Chưa thể xác nhận tổng tiền của giỏ.</p>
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
