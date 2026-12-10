import { useState } from "react";
import {
  logisticsTargets,
  type LogisticsContext,
  type LogisticsSpot,
} from "../../../packages/core/life-logistics-shift.ts";
import type { MarketFavorAction } from "../../../packages/core/life-market-favor.ts";
import {
  commitMarketFavor,
  inspectMarketFavor,
} from "./life-market-favor-storage.ts";

export function LifeMarketFavor({
  scope,
  at,
  near,
  storage,
}: {
  scope: LogisticsContext;
  at: LogisticsSpot;
  near: () => boolean;
  storage: Pick<Storage, "getItem" | "setItem">;
}) {
  const [, refresh] = useState(0);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState("");
  const value = inspectMarketFavor(scope, storage);
  if (!value || at === logisticsTargets.scale) return null;
  const npc = at === logisticsTargets.npc;
  if (!npc && value !== "accepted" && value !== "carrying") return null;
  async function change(action: MarketFavorAction) {
    if (waiting) return;
    setWaiting(true);
    setError("");
    const saved = await commitMarketFavor(
      scope,
      at,
      action,
      near,
      storage,
      navigator.locks,
    );
    setWaiting(false);
    if (saved) refresh((value) => value + 1);
    else
      setError(
        "Chưa lưu được lựa chọn. Bạn hãy đứng gần đúng nơi tương tác và thử lại.",
      );
  }
  return (
    <section aria-label="Giúp Tôn Mỹ ở chợ" className="life-walk-clock">
      {npc && value === "offered" && (
        <>
          <p lang="zh-CN">你能从打包台帮我拿一卷胶带吗？</p>
          <p lang="zh-Latn">
            Nǐ néng cóng dǎbāotái bāng wǒ ná yì juǎn jiāodài ma?
          </p>
          <p>
            Bạn có thể lấy giúp tôi một cuộn băng dính ở bàn đóng gói không?
          </p>
          <button
            type="button"
            disabled={waiting}
            onClick={() => void change("accept")}
          >
            Giúp lấy một cuộn băng dính
          </button>
          <button
            type="button"
            disabled={waiting}
            onClick={() => void change("decline")}
          >
            Hôm nay tôi chưa giúp được
          </button>
        </>
      )}
      {value === "accepted" &&
        (npc ? (
          <p>Bạn hãy đến bàn đóng gói và lấy một cuộn băng dính.</p>
        ) : (
          <button
            type="button"
            disabled={waiting}
            onClick={() => void change("pick-tape")}
          >
            Lấy một cuộn băng dính
          </button>
        ))}
      {value === "carrying" && (
        <>
          <p>Bạn đang mang một cuộn băng dính.</p>
          {npc && (
            <button
              type="button"
              disabled={waiting}
              onClick={() => void change("give-tape")}
            >
              Đưa cuộn băng dính cho Tôn Mỹ
            </button>
          )}
        </>
      )}
      {value === "helped" && <p>Cảm ơn bạn đã mang cuộn băng dính cho tôi.</p>}
      {value === "declined" && <p>Không sao, tôi sẽ tự đi lấy.</p>}
      {error && <p role="status">{error}</p>}
    </section>
  );
}
