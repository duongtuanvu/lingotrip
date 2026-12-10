import { useEffect, useState } from "react";
import type { LogisticsContext } from "../../../packages/core/life-logistics-shift.ts";
import {
  acknowledgeMarketAcquaintance,
  findMarketAcquaintance,
  marketAcquaintanceKey,
} from "./life-market-acquaintance.ts";

export function LifeMarketAcquaintance({
  scope,
  storage,
}: {
  scope: LogisticsContext;
  storage: Pick<Storage, "getItem" | "setItem">;
}) {
  const [, setCheck] = useState(0);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const current = findMarketAcquaintance(scope, storage);
  useEffect(() => {
    function changed(event: StorageEvent) {
      if (event.key === marketAcquaintanceKey) setCheck((value) => value + 1);
    }
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);
  if (!current) return null;
  if (current.read)
    return (
      <p>
        <small>Người quen ở chợ</small>
      </p>
    );
  return (
    <section className="life-walk-clock" aria-label="Lời nhắn của Tôn Mỹ">
      <strong>Người quen ở chợ</strong>
      <p lang="zh-CN">上次你帮我把货打包好了。谢谢你！</p>
      <p lang="zh-Latn">Shàng cì nǐ bāng wǒ bǎ huò dǎbāo hǎo le. Xièxie nǐ!</p>
      <p>Lần trước bạn đã giúp tôi đóng gói hàng. Cảm ơn bạn!</p>
      <button
        type="button"
        disabled={pending}
        onClick={async () => {
          if (pending) return;
          setPending(true);
          setFailed(false);
          const saved = await acknowledgeMarketAcquaintance(
            scope,
            storage,
            navigator.locks,
          );
          setPending(false);
          if (saved) setCheck((value) => value + 1);
          else setFailed(true);
        }}
      >
        Đã đọc lời nhắn
      </button>
      {failed && <p role="status">Thiết bị chưa lưu được trạng thái đọc.</p>}
    </section>
  );
}
