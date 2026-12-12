import { LocalListening } from "./LocalListening.tsx";
import { LifeIngredientPractice } from "./LifeIngredientPractice.tsx";
import { LIFE_HOME_CLEANING_MINUTES } from "../../../packages/core/life-home-cleaning.ts";
import { tomatoEggSupper } from "../../../packages/core/life-home-recipe.ts";
type Step = (typeof tomatoEggSupper.steps)[number];
type Target = Step["station"];
const labels: Record<Step["action"], string> = {
  prep: "Sơ chế cà chua và trứng",
  cook: "Nấu trứng xào cà chua",
  serve: "Bày món ra bàn",
  eat: "Dùng bữa",
  clean: "Dọn đĩa ở bồn rửa",
};
export function LifeHomeMealPanel({
  target,
  step,
  canAct,
  pending,
  notice,
  onAct,
  onClose,
  showMeal,
  cleaning,
  onWipe,
}: {
  target: Target;
  step: Step;
  canAct: boolean;
  pending: boolean;
  notice: string;
  onAct: () => void;
  onClose: () => void;
  showMeal: boolean;
  cleaning?: { enabled: boolean; notice: string };
  onWipe: () => void;
}) {
  const [name, pinyin, vietnamese] = tomatoEggSupper.title;
  const [zh, romanized, meaning] = step.sentence;
  const station =
    step.station === "life-home-kitchen"
      ? "bếp căn hộ"
      : "bàn trong phòng khách";
  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label={showMeal ? "Nấu ăn trong căn hộ" : "Dọn bàn trong căn hộ"}
      aria-busy={pending}
    >
      {showMeal && (
        <>
          <h2>{vietnamese}</h2>
          <p>
            <span lang="zh-CN">{name}</span>{" "}
            <span lang="zh-Latn">({pinyin})</span>
          </p>
          {step.action === "prep" && <p>{tomatoEggSupper.quantities[2]}</p>}
          {notice && <p role="status">{notice}</p>}
          {target !== step.station ? (
            <p>Bạn hãy đến {station} để tiếp tục.</p>
          ) : (
            <>
              <p lang="zh-CN">{zh}</p>
              <p lang="zh-Latn">{romanized}</p>
              <p>{meaning}</p>
              <LocalListening
                key={step.action}
                text={zh}
                locale="zh-CN"
                label="hướng dẫn"
              />
              {step.action === "prep" && <LifeIngredientPractice />}
              <button
                type="button"
                disabled={pending || !canAct}
                onClick={onAct}
              >
                {labels[step.action]}
              </button>
            </>
          )}
        </>
      )}
      {cleaning && (
        <div className="life-home-cleaning">
          {showMeal ? <h3>Chăm sóc căn hộ</h3> : <h2>Chăm sóc căn hộ</h2>}
          <p>
            Lau mặt bàn mất {LIFE_HOME_CLEANING_MINUTES} phút trong game và
            không tốn tiền.
          </p>
          {cleaning.notice && <p role="status">{cleaning.notice}</p>}
          <button
            type="button"
            disabled={pending || !cleaning.enabled}
            onClick={onWipe}
          >
            Lau bàn
          </button>
        </div>
      )}
      <button type="button" onClick={onClose}>
        Quay lại căn hộ
      </button>
    </section>
  );
}
