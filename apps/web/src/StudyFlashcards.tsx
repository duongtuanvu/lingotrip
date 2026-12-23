import { useMemo, useRef, useState } from "react";
import type { studyLanguages } from "./study-entry.ts";
type Language = (typeof studyLanguages)[number];
import { flashcardDeck } from "../../../packages/language/flashcard-session.ts";
import {
  reviewWord,
  type ReviewBook,
} from "../../../packages/language/practice.ts";
import { useReleasedLanguage, type LessonWord } from "./released-language.ts";
import { loadReviews, saveReviews } from "./review-save.ts";
import { RecordedListening } from "./RecordedListening.tsx";
import "./study-flashcards.css";

function Listen({ word }: { word: LessonWord }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="hub-listen">
      <button
        type="button"
        className="listen-toggle"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="m3 9 4 0 5-4v14l-5-4H3zM15 9q3 3 0 6m3-9q6 6 0 12" />
        </svg>
        Phát âm
      </button>
      {open && (
        <div className="hub-speaker">
          <RecordedListening
            audio={word.audio}
            text={word.zh}
            locale={word.locale}
            label="từ"
          />
        </div>
      )}
    </div>
  );
}

function Round({
  words,
  locale,
  topic,
  onlyDue,
  rerun,
}: {
  words: ReadonlyMap<string, LessonWord>;
  locale: Language["locale"];
  topic: string;
  onlyDue: boolean;
  rerun: () => void;
}) {
  const [session] = useState(() =>
    flashcardDeck(
      words.values(),
      { locale, topic, onlyDue },
      loadReviews(locale),
      Date.now(),
    ),
  );
  const [idx, setIdx] = useState(0),
    [back, setBack] = useState(false),
    [remembered, setRemembered] = useState(0),
    [storageProblem, setStorageProblem] = useState(false);
  const guarded = useRef<string | undefined>(undefined),
    unsaved = useRef<ReviewBook>({});
  const word = words.get(session.ids[idx]);
  function grade(pass: boolean) {
    if (!back || !word || guarded.current === word.id) return;
    guarded.current = word.id;
    // Read again at the point of grading. A different tab may have scheduled this word.
    const persisted = loadReviews(locale),
      book = { ...unsaved.current, ...persisted };
    const next = reviewWord(book, word.id, pass, Date.now(), session.eligible);
    if (next !== book) {
      const saved = saveReviews(next, locale);
      unsaved.current = saved
        ? {}
        : { ...unsaved.current, [word.id]: next[word.id] };
      setStorageProblem(!saved);
    }
    setRemembered((n) => n + (pass ? 1 : 0));
    setBack(false);
    setIdx((n) => n + 1);
  }
  if (!session.ids.length)
    return (
      <div className="flashnotice">
        <h2>{onlyDue ? "Chưa có thẻ đến hạn" : "Bạn đã ôn hết thẻ hiện có"}</h2>
        <p>
          {session.nextDue
            ? "Lần ôn tiếp theo: " +
              new Date(session.nextDue).toLocaleString("vi-VN", {
                dateStyle: "short",
                timeStyle: "short",
              }) +
              "."
            : "Chọn chủ đề khác hoặc quay lại sau."}
        </p>
        <button onClick={rerun}>Kiểm tra lại</button>
      </div>
    );
  const warning = storageProblem && (
    <p className="flashwarning" role="status">
      Không lưu được lịch ôn vào thiết bị. Kết quả này chỉ còn trong lượt học
      hiện tại.
    </p>
  );
  if (!word)
    return (
      <section className="flashnotice" aria-live="polite">
        <h2>Hoàn thành lượt học</h2>
        <p>
          Đã nhớ {remembered} / {session.ids.length} từ.
        </p>
        {warning}
        <button onClick={rerun}>Tiếp tục ôn</button>
      </section>
    );
  return (
    <>
      <div className="flash-progress" aria-live="polite">
        <strong>
          Thẻ {idx + 1} / {session.ids.length}
        </strong>
        <progress
          value={idx + 1}
          max={session.ids.length}
          aria-label="Tiến độ lượt học"
        />
      </div>
      <section
        className={"hub-flash " + (back ? "reverse" : "")}
        key={word.id}
        aria-label="Thẻ đang học"
      >
        <div className="facebar">
          <span>{back ? "Mặt sau" : "Mặt trước"}</span>
          <Listen word={word} />
        </div>
        <div className="hub-answer" aria-live="polite">
          <strong lang={back ? "vi" : word.locale}>
            {back ? word.vi : word.zh}
          </strong>
          {back && <b lang={word.locale}>{word.zh}</b>}
          {word.pinyin && <span>{word.pinyin}</span>}
          {back && word.example && (
            <div className="hub-example">
              <b lang={word.locale}>{word.example}</b>
              {word.translation && <span>{word.translation}</span>}
            </div>
          )}
        </div>
      </section>
      <div className="hub-flash-actions">
        {back ? (
          <>
            <button className="again" onClick={() => grade(false)}>
              Ôn lại
            </button>
            <button onClick={() => grade(true)}>Đã nhớ</button>
          </>
        ) : (
          <button onClick={() => setBack(true)}>Lật thẻ</button>
        )}
      </div>
      {warning}
    </>
  );
}
export function StudyFlashcards({ language }: { language: Language }) {
  const { locale } = language;
  const shelf = useReleasedLanguage(locale, "", "study-hub", undefined, true);
  const [topic, setTopic] = useState(""),
    [onlyDue, setDue] = useState(false),
    [nonce, setNonce] = useState(0);
  const topics = useMemo(
    () => flashcardDeck(shelf.words.values(), { locale }, {}, 0).topics,
    [shelf.words, locale],
  );
  return (
    <section className="flashroom">
      <div className="flashheading">
        <h1>Từ vựng</h1>
        <span>{language.label}</span>
      </div>
      {shelf.state === "unavailable" ? (
        <div className="flashnotice" role="status">
          <h2>Chưa tải được bộ từ</h2>
          <p>Kiểm tra kết nối rồi thử lại. Lịch ôn đã lưu vẫn được giữ.</p>
          <button onClick={() => location.reload()}>Thử lại</button>
        </div>
      ) : shelf.state !== "loaded" ? (
        <p role="status">Đang tải bộ từ…</p>
      ) : !shelf.words.size ? (
        <p role="status">Chưa có học liệu cho ngôn ngữ này.</p>
      ) : (
        <>
          <div className="flash-pickers">
            <label>
              Chủ đề
              <select
                aria-label="Chủ đề"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              >
                <option value="">Tất cả chủ đề</option>
                {topics.map((t) => (
                  <option key={t.label} value={t.label}>
                    {t.label} ({t.count})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Thẻ ôn
              <select
                aria-label="Thẻ ôn"
                value={onlyDue ? "due" : "all"}
                onChange={(e) => setDue(e.target.value === "due")}
              >
                <option value="all">Đến hạn và từ mới</option>
                <option value="due">Chỉ thẻ đến hạn</option>
              </select>
            </label>
          </div>
          <Round
            key={JSON.stringify([locale, topic, onlyDue, nonce])}
            locale={locale}
            topic={topic}
            onlyDue={onlyDue}
            words={shelf.words}
            rerun={() => setNonce((n) => n + 1)}
          />
          {Array.from(shelf.words.values()).some((w) => w.audio.length > 0) && (
            <a
              className="audio-credit"
              href="/audio/credits.html"
              target="_blank"
              rel="noreferrer"
            >
              Nguồn bản thu âm
            </a>
          )}
        </>
      )}
    </section>
  );
}
