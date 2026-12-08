import { useState } from "react";
import type { Entry, Word } from "../../../packages/core/vocabulary.ts";
export function VocabularyCard({
  word,
  entry,
  onSave,
  onReview,
}: {
  word: Word;
  entry: Entry | undefined;
  onSave: () => void;
  onReview: (known: boolean) => void;
}) {
  const [tip, setTip] = useState(""),
    [practice, setPractice] = useState(false),
    [pinyin, setPinyin] = useState(true),
    [translation, setTranslation] = useState(true);
  function listen() {
    const speech = window.speechSynthesis;
    const voice = speech
      ?.getVoices()
      .find((v) => v.localService && /^zh(?:-CN)?$/i.test(v.lang));
    if (!voice) {
      setTip(
        "Thiết bị chưa có giọng Quan thoại cục bộ. Bạn vẫn có thể xem phiên âm hoặc luyện tự đọc.",
      );
      return;
    }
    const u = new SpeechSynthesisUtterance(word.zh);
    u.lang = "zh-CN";
    u.voice = voice;
    u.rate = 0.82;
    u.onerror = () => setTip("Không phát được âm trên thiết bị.");
    u.onstart = () => setTip("Đang phát giọng Quan thoại của thiết bị.");
    speech.cancel();
    speech.speak(u);
  }
  return (
    <section className="word-card" aria-label="Thẻ từ tiếng Trung">
      <header>
        <span className="eyebrow">
          {word.topic} · {word.level}
        </span>
        <span>{word.type}</span>
      </header>
      <strong className="hanzi" lang="zh-CN">
        {word.zh}
      </strong>
      {pinyin && <p className="pinyin">{word.pinyin}</p>}
      {translation && !practice && <p>{word.vi}</p>}
      <p className="example" lang="zh-CN">
        {word.example}
      </p>
      {translation && !practice && <small>{word.translation}</small>}
      <div className="word-options">
        <label>
          <input
            type="checkbox"
            checked={pinyin}
            onChange={(e) => setPinyin(e.target.checked)}
          />{" "}
          Phiên âm
        </label>
        <label>
          <input
            type="checkbox"
            checked={translation}
            onChange={(e) => setTranslation(e.target.checked)}
          />{" "}
          Hiện nghĩa
        </label>
      </div>
      <div className="word-actions">
        <button type="button" onClick={listen}>
          Nghe từ
        </button>
        <button type="button" onClick={onSave}>
          {entry?.saved ? "Bỏ lưu" : "Lưu từ"}
        </button>
        <button type="button" onClick={() => setPractice(!practice)}>
          {practice ? "Xem lại nghĩa" : "Luyện tự đọc"}
        </button>
      </div>
      {practice && (
        <>
          <p className="small">
            Đọc thành tiếng rồi tự đối chiếu. Không thu âm hoặc chấm điểm phát
            âm.
          </p>
          <div className="word-actions">
            <button
              type="button"
              onClick={() => {
                onReview(false);
                setPractice(false);
              }}
            >
              Cần ôn
            </button>
            <button
              type="button"
              onClick={() => {
                onReview(true);
                setPractice(false);
              }}
            >
              Đã nhớ
            </button>
          </div>
        </>
      )}
      {tip && (
        <p className="small" role="status">
          {tip}
        </p>
      )}
    </section>
  );
}
