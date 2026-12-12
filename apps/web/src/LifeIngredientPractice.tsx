import { useState } from "react";
import { lifeMarketFreshLanguage } from "../../../packages/core/life-market-fresh-language.ts";
import { lifeFoodMarketAdditionCopy } from "../../../packages/core/life-food-market-additions.ts";
import { LocalListening } from "./LocalListening.tsx";

const ingredients = [
  { zh: lifeMarketFreshLanguage["market-egg-tray"].hanzi, vi: "Trứng gà" },
  { zh: lifeFoodMarketAdditionCopy.tomato.zh, vi: "Cà chua" },
] as const;
export function LifeIngredientPractice() {
  const [index, setIndex] = useState(() =>
    Math.floor(Math.random() * ingredients.length),
  );
  const [answer, setAnswer] = useState<number>();
  const [remaining, setRemaining] = useState(2);
  const current = ingredients[index];
  const correct = answer === index;
  return (
    <details>
      <summary>Ôn hai từ đã gặp ở chợ</summary>
      {remaining === 0 ? (
        <p role="status">Bạn đã nhận ra cả hai nguyên liệu.</p>
      ) : (
        <>
          <LocalListening
            text={current.zh}
            locale="zh-CN"
            label="tên nguyên liệu"
          />
          <p>
            <span lang="zh-CN">{current.zh}</span> là nguyên liệu nào?
          </p>
          {ingredients.map((item, i) => (
            <button
              type="button"
              key={item.zh}
              disabled={correct}
              onClick={() => setAnswer(i)}
            >
              {item.vi}
            </button>
          ))}
          {answer !== undefined && (
            <p role="status">
              {correct ? "Đúng rồi!" : "Bạn hãy nghe lại và thử lần nữa."}
            </p>
          )}
          {correct && (
            <button
              type="button"
              onClick={() => {
                setIndex(1 - index);
                setAnswer(undefined);
                setRemaining(remaining - 1);
              }}
            >
              {remaining === 1 ? "Hoàn tất ôn tập" : "Từ tiếp theo"}
            </button>
          )}
        </>
      )}
    </details>
  );
}
