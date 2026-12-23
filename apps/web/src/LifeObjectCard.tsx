import { useEffect, useState } from "react";
import { objectHint } from "../../../packages/core/object-hints.ts";
import type { Entity } from "../../../packages/core/world.ts";
import type { createGame } from "./scene.ts";
import { useReleasedLanguage } from "./released-language.ts";
import { LocalListening } from "./LocalListening.tsx";
import { lifeObjectCue, type ObjectWord } from "./life-object-words.ts";
import { MapActionPreview } from "./MapActionPreview.tsx";
import { previewActionAt } from "./map-actions.ts";
import { physicalSeatPreview } from "./physical-seat.ts";
import "./life-object-card.css";

type SceneActions = Pick<
  ReturnType<typeof createGame>,
  "standFromSeat" | "togglePracticeLamp" | "showPracticeScale"
>;

export function LifeObjectCard({
  world,
  object,
  locale,
  game,
  seated,
  lampOn,
  onClose,
}: {
  world: string;
  object: Entity;
  locale: string;
  game?: SceneActions;
  seated: boolean;
  lampOn: boolean;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [error, setError] = useState("");
  const cue = lifeObjectCue(object.id);
  const language = useReleasedLanguage(
    locale,
    world,
    world.startsWith("beijing-life-") || world === "factory-quality-lab"
      ? ""
      : "life-object",
    object.id,
  );
  const words: ObjectWord[] = cue ? [cue] : [];
  for (const id of language.byPoint.get(object.id) ?? []) {
    const word = language.words.get(id);
    if (
      word?.example &&
      word.translation &&
      !words.some((other) => other.zh === word.zh)
    )
      words.push(word);
  }
  const currentIndex = index < words.length ? index : 0;
  const current = words[currentIndex];
  const action = seated
    ? undefined
    : previewActionAt(world, object.id, location.search);
  useEffect(() => {
    if (action?.entity === "market-scale")
      return () => game?.showPracticeScale(0);
  }, [action, game]);
  const lamp =
    world === "hotel-guest-room" &&
    object.id === "guest-room-lamp" &&
    physicalSeatPreview(location.search);
  return (
    <aside
      className="life-object-card"
      aria-label="Học qua đồ vật"
      data-object={object.id}
    >
      <header>
        <strong>{object.label}</strong>
        {seated && (
          <button
            type="button"
            className="primary"
            onClick={() => game?.standFromSeat()}
          >
            Đứng dậy
          </button>
        )}
        <button
          type="button"
          aria-label={
            seated
              ? collapsed
                ? "Mở thẻ học"
                : "Thu gọn thẻ học"
              : "Đóng thẻ học"
          }
          onClick={() => (seated ? setCollapsed(!collapsed) : onClose())}
        >
          {collapsed ? "Học" : "×"}
        </button>
      </header>
      {!collapsed && (
        <>
          {current ? (
            <div key={current.zh}>
              <div className="life-object-term">
                <b lang={locale}>{current.zh}</b>
                {current.pinyin && <i>{current.pinyin}</i>}
                <span>{current.vi}</span>
                {words.length > 1 && (
                  <button
                    type="button"
                    aria-label="Từ tiếp theo"
                    onClick={() => setIndex((currentIndex + 1) % words.length)}
                  >
                    {currentIndex + 1}/{words.length} ›
                  </button>
                )}
              </div>
              <p lang={locale}>{current.example}</p>
              <p>{current.translation}</p>
              <div className="life-object-audio">
                <LocalListening locale={locale} text={current.zh} />
                <LocalListening
                  locale={locale}
                  text={current.example}
                  label="câu"
                />
              </div>
            </div>
          ) : (
            <p role="status">
              {language.state === "unavailable"
                ? "Chưa tải được bài học. Hãy kiểm tra kết nối mạng."
                : language.state === "loading"
                  ? "Đang tải bài học…"
                  : objectHint(world, object.id) ||
                    "Đồ vật này chưa có bài học."}
            </p>
          )}
          {lamp && (
            <button
              type="button"
              className="primary"
              onClick={() =>
                setError(
                  game?.togglePracticeLamp() ? "" : "Hãy đến gần đèn hơn.",
                )
              }
            >
              {lampOn ? "Tắt đèn" : "Bật đèn"}
            </button>
          )}
          {error && <p role="status">{error}</p>}
          {action && (
            <MapActionPreview
              action={action}
              onStepChange={
                action.entity === "market-scale"
                  ? (step) => game?.showPracticeScale(step)
                  : undefined
              }
            />
          )}
        </>
      )}
    </aside>
  );
}
