import {
  airportOverheard,
  type airportOverheardView,
} from "../../../packages/core/life-overheard-scene.ts";
import { LocalListening } from "./LocalListening.tsx";

export type AirportConversationView =
  | NonNullable<ReturnType<typeof airportOverheardView>>
  | { joined: true };

export function LifeAirportOverheard({
  view,
  join,
  dismiss,
}: {
  view: AirportConversationView;
  join: () => void;
  dismiss: () => void;
}) {
  if ("joined" in view)
    return (
      <section
        className="life-overheard-dock"
        aria-label="Trò chuyện ở sảnh đến"
      >
        <div className="life-overheard-heading">
          <strong>Trò chuyện ở sảnh đến</strong>
          <button type="button" onClick={dismiss}>
            Đóng
          </button>
        </div>
        {[airportOverheard.question, airportOverheard.reply].map((line) => (
          <div key={line.speaker} className="life-overheard-exchange">
            <b>{line.speaker === "player" ? "Bạn" : "Trương Ninh"}</b>
            <p lang="zh-CN">{line.zh}</p>
            <p>{line.pinyin}</p>
            <p>{line.vi}</p>
            <LocalListening locale="zh-CN" text={line.zh} label="câu" />
          </div>
        ))}
      </section>
    );
  if ("turn" in view && view.turn) {
    const line = view.turn;
    return (
      <section
        className="life-overheard-dock"
        aria-label="Trò chuyện ở sảnh đến"
      >
        <div className="life-overheard-heading">
          <strong>
            {line.speaker === "liu" ? "Lưu Dương" : "Trương Ninh"}
          </strong>
          <button type="button" onClick={dismiss}>
            Bỏ qua
          </button>
        </div>
        <p lang="zh-CN">{line.zh}</p>
        <p>{line.pinyin}</p>
        <p>{line.vi}</p>
      </section>
    );
  }
  return (
    <section className="life-overheard-dock" aria-label="Trò chuyện ở sảnh đến">
      <div className="life-overheard-heading">
        <strong>Bạn có muốn hỏi lối ra không?</strong>
        <button type="button" onClick={dismiss}>
          Bỏ qua
        </button>
      </div>
      <button type="button" onClick={join}>
        Tham gia cuộc trò chuyện
      </button>
    </section>
  );
}
