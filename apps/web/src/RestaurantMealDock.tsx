import { useLayoutEffect, useRef, type ReactNode } from "react";
import {
  restaurantMealBill,
  restaurantMealMenu,
  type RestaurantMeal,
  type RestaurantMealAction,
  type RestaurantMealBill,
  type RestaurantMealPaymentResult,
} from "./restaurant-meal.ts";

const fen = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
const cny = (amount: number) => `${fen.format(amount / 100)} CNY`;

type Props = {
  state: RestaurantMeal;
  balanceFen?: number;
  balanceLabel?: string;
  pending?: boolean;
  personalShare?: boolean;
  holdForAgreement?: boolean;
  children?: ReactNode;
  paymentError?: Exclude<RestaurantMealPaymentResult, "paid">;
  onAction: (action: RestaurantMealAction) => void;
  onPay: (bill: RestaurantMealBill) => void;
  onStand?: () => void;
  onRestart?: () => void;
};

export function RestaurantMealDock({
  state,
  balanceFen,
  balanceLabel = "Ví",
  pending = false,
  personalShare = false,
  holdForAgreement = false,
  children,
  paymentError,
  onAction,
  onPay,
  onStand,
  onRestart,
}: Props) {
  const card = useRef<HTMLElement>(null);
  const refocus = useRef(false);
  useLayoutEffect(() => {
    const node = card.current;
    if (!node) return;
    node.scrollTop = 0;
    if (refocus.current) {
      refocus.current = false;
      node
        .querySelector<HTMLButtonElement>(
          "button:not(:disabled):not(.pilot-meal-stand)",
        )
        ?.focus({
          preventScroll: true,
        });
    }
  }, [state.phase]);
  const dish = "dishId" in state ? restaurantMealMenu[state.dishId] : undefined;
  const bill = restaurantMealBill(state);
  const canPay =
    !!bill && balanceFen !== undefined && balanceFen >= bill.amountFen;
  const commands = {
    seated: {
      type: "call-server",
      label: "Gọi nhân viên",
      status: "Bạn đã ngồi vào bàn.",
    },
    ordered: {
      type: "serve",
      label: "Nhận món",
      status: `Nhân viên đã ghi món bạn gọi: ${dish?.vi.toLowerCase()}.`,
    },
    served: {
      type: "eat",
      label: "Ăn món đã gọi",
      status: `Nhân viên vừa mang đến ${dish?.vi.toLowerCase()}.`,
    },
    eaten: {
      type: "request-bill",
      label: "Xin tính tiền",
      status: "Bạn đã dùng xong món.",
    },
  } as const;
  const command =
    state.phase === "seated" ||
    state.phase === "ordered" ||
    state.phase === "served" ||
    state.phase === "eaten"
      ? commands[state.phase]
      : undefined;

  return (
    <section
      ref={card}
      className="restaurant-meal-dock"
      aria-label="Bữa ăn tại nhà hàng"
      aria-busy={pending}
      onClickCapture={(event) => {
        refocus.current = event.detail === 0;
      }}
    >
      <header className="pilot-meal-heading">
        <h2>
          {state.phase === "menu" ? "Thực đơn" : bill ? "Hóa đơn" : "Bàn ăn"}
        </h2>
        {onStand && (
          <button className="pilot-meal-stand" type="button" onClick={onStand}>
            Đứng dậy
          </button>
        )}
      </header>
      {command && (
        <>
          <p role="status">{command.status}</p>
          {state.phase === "eaten" && (
            <p>
              <span lang="zh-Hans">请买单。</span> · Vui lòng tính tiền giúp
              tôi.
            </p>
          )}
          <button
            type="button"
            disabled={pending}
            onClick={() => onAction({ type: command.type })}
          >
            {command.label}
          </button>
        </>
      )}
      {state.phase === "menu" && (
        <div className="pilot-meal-menu">
          {(
            Object.keys(
              restaurantMealMenu,
            ) as (keyof typeof restaurantMealMenu)[]
          ).map((dishId) => {
            const option = restaurantMealMenu[dishId];
            return (
              <button
                key={dishId}
                type="button"
                disabled={pending}
                onClick={() => onAction({ type: "order", dishId })}
              >
                <strong>
                  {option.vi} · {cny(option.amountFen)}
                </strong>
                <span lang="zh-Hans">{option.orderZh}</span>
              </button>
            );
          })}
        </div>
      )}
      {bill && (
        <>
          <p role="status">
            {state.phase === "paid"
              ? "Đã thanh toán"
              : personalShare
                ? "Phần bạn cần trả"
                : "Tổng hóa đơn"}
            : {cny(bill.amountFen)}
            {balanceFen !== undefined && (
              <>
                {" "}
                · {balanceLabel}: {cny(balanceFen)}
              </>
            )}
          </p>
          {state.phase === "bill" && (
            <>
              {(paymentError === "unavailable" || balanceFen === undefined) && (
                <p role="alert">
                  Chưa thể cập nhật ví trong game. Hóa đơn chưa được xác nhận
                  thanh toán.
                </p>
              )}
              {(paymentError === "insufficient" ||
                (balanceFen !== undefined && !canPay)) && (
                <p role="alert">
                  Ví trong game không đủ tiền để thanh toán hóa đơn này.
                </p>
              )}
              <button
                type="button"
                disabled={!canPay || pending || holdForAgreement}
                onClick={() => onPay(bill)}
              >
                {personalShare ? "Trả phần của bạn:" : "Thanh toán"}{" "}
                {cny(bill.amountFen)}
              </button>
            </>
          )}
        </>
      )}
      {children}
      {onRestart && (
        <div className="pilot-meal-secondary">
          <button type="button" disabled={pending} onClick={onRestart}>
            Bắt đầu bữa mới
          </button>
        </div>
      )}
    </section>
  );
}
