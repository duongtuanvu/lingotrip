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
}: {
  target: Target;
  step: Step;
  canAct: boolean;
  pending: boolean;
  notice: string;
  onAct: () => void;
  onClose: () => void;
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
      aria-label="Nấu ăn trong căn hộ"
      aria-busy={pending}
    >
      <h2>{vietnamese}</h2>
      <p>
        <span lang="zh-CN">{name}</span> <span lang="zh-Latn">({pinyin})</span>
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
          <button type="button" disabled={pending || !canAct} onClick={onAct}>
            {labels[step.action]}
          </button>
        </>
      )}
      <button type="button" onClick={onClose}>
        Quay lại căn hộ
      </button>
    </section>
  );
}
