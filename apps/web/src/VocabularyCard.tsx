import { ListeningDisclosure } from "./ListeningDisclosure.tsx";
import { RecordedListening } from "./RecordedListening.tsx";
import { LocalListening } from "./LocalListening.tsx";
import type { LessonWord } from "./released-language.ts";
import { useState } from "react";
import type { Entry } from "../../../packages/core/vocabulary.ts";

export function VocabularyCard({
  word,
  entry,
  onSave,
  onReview,
  compact = false,
}: {
  word: LessonWord;
  entry: Entry | undefined;
  onSave: () => void;
  onReview: (known: boolean) => void;
  compact?: boolean;
}) {
  const [practice, setPractice] = useState(false),
    [pinyin, setPinyin] = useState(true),
    [translation, setTranslation] = useState(true);
  const options = (
    <div className="word-options">
      {word.pinyin && (
        <label className="pill-check">
          <input
            type="checkbox"
            checked={pinyin}
            onChange={(e) => setPinyin(e.target.checked)}
          />
          <span>Phiên âm</span>
        </label>
      )}
      <label className="pill-check">
        <input
          type="checkbox"
          checked={translation}
          onChange={(e) => setTranslation(e.target.checked)}
        />
        <span>Hiện nghĩa</span>
      </label>
    </div>
  );
  const listen = (
    <RecordedListening
      key={word.id}
      audio={word.audio}
      text={word.zh}
      locale={word.locale}
      label="Bản đọc chuẩn"
    />
  );
  const exampleAudio = word.example && (
    <ListeningDisclosure title="Luyện nghe câu ví dụ">
      <LocalListening
        key={word.example}
        text={word.example}
        locale={word.locale}
        label="câu ví dụ"
      />
    </ListeningDisclosure>
  );
  const save = (
    <button type="button" aria-pressed={!!entry?.saved} onClick={onSave}>
      {entry?.saved ? "Bỏ lưu" : "Lưu từ"}
    </button>
  );
  const selfRead = (
    <button
      type="button"
      aria-pressed={practice}
      onClick={() => setPractice(!practice)}
    >
      {practice ? "Xem lại nghĩa" : "Luyện tự đọc"}
    </button>
  );
  const feedback = practice && (
    <>
      <p className="small">
        Đọc thành tiếng rồi tự đối chiếu. Không thu âm hoặc chấm điểm phát âm.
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
          className="primary"
          onClick={() => {
            onReview(true);
            setPractice(false);
          }}
        >
          Đã nhớ
        </button>
      </div>
    </>
  );
  return (
    <section
      className={compact ? "word-card compact-word" : "word-card"}
      aria-label="Thẻ từ đã xuất bản"
    >
      <header>
        <span className="eyebrow">
          {word.topic} · {word.level}
        </span>
        <span className="word-pos">{word.type}</span>
      </header>
      <strong
        className={
          word.locale.startsWith("en-") ? "hanzi english-lemma" : "hanzi"
        }
        lang={word.locale}
      >
        {word.zh}
      </strong>
      {pinyin && word.pinyin && <p className="pinyin">{word.pinyin}</p>}
      {translation && !practice && <p className="word-meaning">{word.vi}</p>}
      {compact && (
        <div className="compact-word-primary">
          {listen}
          <div className="word-actions">{save}</div>
        </div>
      )}
      {word.example && (
        <div className="vocab-example">
          <p className="example" lang={word.locale}>
            {word.example}
          </p>
          {translation && !practice && <small>{word.translation}</small>}
        </div>
      )}
      {compact ? (
        <details className="compact-word-more">
          <summary>Tùy chọn học từ</summary>
          {options}
          {exampleAudio}
          <div className="word-actions">{selfRead}</div>
          {feedback}
        </details>
      ) : (
        <>
          {options}
          {listen}
          {exampleAudio}
          <div className="word-actions">
            {save}
            {selfRead}
          </div>
          {feedback}
        </>
      )}
    </section>
  );
}
