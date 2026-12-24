import type { Experience } from "../../../packages/core/experiences.ts";
import { useMemo, useRef, useState } from "react";
import { worldById } from "../../../packages/core/content.ts";
import { conversationStops } from "../../../packages/language/conversation-registry.ts";
import {
  assemblyFor,
  dueWords,
  memoryStage,
  practiceOptions,
  reviewWord,
} from "../../../packages/language/practice.ts";
import { ConversationCard } from "./ConversationCard.tsx";
import { RecordedListening } from "./RecordedListening.tsx";
import { loadReviews, saveReviews } from "./review-save.ts";
import type { LessonWord } from "./released-language.ts";
import type { Study } from "./study.ts";

const modes = [
  ["flash", "Thẻ ghi nhớ"],
  ["read", "Đọc và chọn nghĩa"],
  ["listen", "Nghe và chọn nghĩa"],
  ["translate", "Dịch sang tiếng Trung"],
  ["assemble", "Xếp câu tiếng Trung"],
  ["story", "Luyện theo tình huống"],
] as const;

type Mode = (typeof modes)[number][0];
type WordMode = Exclude<Mode, "story">;
type Answer = {
  pass: boolean;
  picked?: LessonWord;
  order?: readonly number[];
};
type Outcome = Answer & { when: string };
const scenarios = conversationStops.filter((stop) => !stop.dialogueId);
const dateLabel = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium",
  timeStyle: "short",
});

function scrambleIndices(count: number, seedKey: string) {
  const order = Array.from({ length: count }, (_, i) => i);
  if (count <= 1) return order;
  let hash = 2166136261;
  for (let i = 0; i < seedKey.length; i++) {
    hash ^= seedKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = count - 1; i > 0; i--) {
    hash = (Math.imul(hash, 1664525) + 1013904223) >>> 0;
    const j = hash % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (order.every((v, i) => v === i)) order.reverse();
  return order;
}

function WordRound({
  word,
  mode,
  words,
  language,
  result,
  onGrade,
  onNext,
}: {
  word: LessonWord;
  mode: WordMode;
  words: ReadonlyMap<string, LessonWord>;
  language: string;
  result: Outcome | undefined;
  onGrade: (answer: Answer) => void;
  onNext: () => void;
}) {
  const [revealed, setRevealed] = useState(false);
  const [heard, setHeard] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const pieces = mode === "assemble" ? assemblyFor(word) : undefined;
  const pieceOrder = useMemo(
    () => (pieces ? scrambleIndices(pieces.length, word.id) : []),
    [pieces, word.id],
  );
  const kind = mode === "listen" || mode === "translate" ? mode : "read";
  const options =
    mode !== "assemble" && mode !== "flash"
      ? practiceOptions(word, words.values(), kind)
      : [];
  const flash = mode === "flash" || (mode !== "assemble" && options.length < 2);
  // The panel keeps the result. A round that remounts still offers the next word.
  function grade(pass: boolean, picked?: LessonWord) {
    if (!result) onGrade({ pass, picked, order: selected });
  }
  return (
    <section className="word-card practice-round" aria-label="Bài ôn đang làm">
      <h3>Luyện từ trong chuyến đi</h3>
      {flash ? (
        <>
          <p>Bạn hãy nhớ nghĩa tiếng Việt của từ {language} dưới đây.</p>
          <div className="flash-card">
            <strong
              className={
                word.locale.startsWith("en-") ? "hanzi english-lemma" : "hanzi"
              }
              lang={word.locale}
            >
              {word.zh}
            </strong>
          </div>
          {!revealed && !result && (
            <button
              type="button"
              className="primary"
              onClick={() => setRevealed(true)}
            >
              Lật thẻ xem nghĩa
            </button>
          )}
          {revealed && !result && (
            <>
              <div className="flash-card">
                <p className="word-meaning">{word.vi}</p>
                {word.pinyin && <p className="pinyin">{word.pinyin}</p>}
              </div>
              <p>Bạn có nhớ đúng nghĩa trước khi lật thẻ không?</p>
              <div className="practice-actions">
                <button type="button" onClick={() => grade(false)}>
                  Tôi cần ôn lại
                </button>
                <button
                  className="primary"
                  type="button"
                  onClick={() => grade(true)}
                >
                  Tôi nhớ được
                </button>
              </div>
            </>
          )}
        </>
      ) : mode === "assemble" && pieces ? (
        <>
          <p>
            Chọn các phần câu theo đúng thứ tự để diễn đạt:{" "}
            <strong>{word.translation}</strong>
          </p>
          {!result && (
            <>
              <div
                className="practice-selection"
                lang={word.locale}
                aria-live="polite"
              >
                {selected.length
                  ? selected.map((idx, pos) => (
                      <button
                        key={idx}
                        type="button"
                        className="piece-chip"
                        aria-label={`Bỏ ${pieces[idx]}`}
                        onClick={() =>
                          setSelected(selected.filter((_, p) => p !== pos))
                        }
                      >
                        {pieces[idx]} ×
                      </button>
                    ))
                  : "Bạn chưa chọn phần câu nào."}
              </div>
              <div className="practice-actions">
                {pieceOrder.map((i) => (
                  <button
                    type="button"
                    key={i}
                    lang={word.locale}
                    disabled={selected.includes(i)}
                    onClick={() => setSelected([...selected, i])}
                  >
                    {pieces[i]}
                  </button>
                ))}
              </div>
              <div className="practice-actions">
                <button
                  type="button"
                  disabled={!selected.length}
                  onClick={() => setSelected(selected.slice(0, -1))}
                >
                  Bỏ phần vừa chọn
                </button>
                <button
                  type="button"
                  className="primary"
                  disabled={selected.length !== pieces.length}
                  onClick={() =>
                    grade(
                      selected.map((i) => pieces[i]).join("") ===
                        pieces.join(""),
                    )
                  }
                >
                  Kiểm tra thứ tự
                </button>
              </div>
            </>
          )}
        </>
      ) : (
        <>
          <p>
            {mode === "listen"
              ? `Bạn hãy nghe từ ${language} rồi chọn nghĩa tiếng Việt.`
              : mode === "translate"
                ? `Bạn hãy chọn từ ${language} có nghĩa tiếng Việt dưới đây.`
                : `Bạn hãy đọc từ ${language} rồi chọn nghĩa tiếng Việt.`}
          </p>
          {mode === "listen" && !result ? (
            <RecordedListening
              audio={word.audio}
              text={word.zh}
              locale={word.locale}
              label={"Bản đọc từ " + language}
              onStarted={() => setHeard(true)}
            />
          ) : mode === "translate" ? (
            <div className="flash-card">
              <strong className="word-meaning">{word.vi}</strong>
            </div>
          ) : (
            <div className="flash-card">
              <strong
                className={
                  word.locale.startsWith("en-")
                    ? "hanzi english-lemma"
                    : "hanzi"
                }
                lang={word.locale}
              >
                {word.zh}
              </strong>
            </div>
          )}
          {!result && (
            <div className="practice-choices">
              {options.map((option) => (
                <button
                  type="button"
                  key={option.id}
                  lang={mode === "translate" ? option.locale : "vi"}
                  disabled={mode === "listen" && !heard}
                  onClick={() => grade(option.id === word.id, option)}
                >
                  {mode === "translate" ? option.zh : option.vi}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {result && (
        <>
          <div
            className="conversation-feedback"
            data-pass={result.pass ? "true" : "false"}
            role="status"
          >
            <p>
              <strong>
                {result.pass ? "Bạn đã nhớ đúng." : "Bạn cần xem lại mục này."}
              </strong>
            </p>
            {!result.pass && result.picked && (
              <p>
                Bạn đã chọn{" "}
                <span lang={result.picked.locale}>{result.picked.zh}</span>,
                nghĩa là “{result.picked.vi}”.
              </p>
            )}
            {!result.pass && pieces && (
              <p>
                Thứ tự bạn đã chọn:{" "}
                <span lang={word.locale}>
                  {result.order?.map((i) => pieces[i]).join(" · ")}
                </span>
                .
              </p>
            )}
            <p>
              <span lang={word.locale}>{word.zh}</span>
              {word.pinyin ? " (" + word.pinyin + ")" : ""} nghĩa là “{word.vi}
              ”.
            </p>
            {word.example && (
              <p>
                <b>Ví dụ:</b> <span lang={word.locale}>{word.example}</span>{" "}
                {word.translation}
              </p>
            )}
            {pieces && (
              <p>
                Trong câu này, bạn ghép theo thứ tự:{" "}
                <span lang={word.locale}>{pieces.join(" · ")}</span>.
              </p>
            )}
            <p>Lần ôn tiếp theo: {result.when}.</p>
          </div>
          <button type="button" className="primary" onClick={onNext}>
            Tiếp tục ôn
          </button>
        </>
      )}
    </section>
  );
}

export function PracticePanel({
  experience,
  study,
  words,
  state,
  offline,
  onBack,
}: {
  experience: Experience;
  study: Study;
  words: ReadonlyMap<string, LessonWord>;
  state: "empty" | "loading" | "loaded" | "unavailable";
  offline: boolean;
  onBack: () => void;
}) {
  const [book, setBook] = useState(() => loadReviews(experience.id));
  const bookRef = useRef(book);
  const [mode, setMode] = useState<Mode>("flash");
  const [clock, setClock] = useState(Date.now);
  const [story, setStory] = useState("");
  const [active, setActive] = useState<string>();
  const [outcome, setOutcome] = useState<Outcome>();
  const [storageOk, setStorageOk] = useState(true);
  const [reviewed, setReviewed] = useState(0);
  const available = new Set(words.keys());
  const seen = Object.keys(study).filter((id) => available.has(id));
  const eligible = new Set(seen);
  const queue = dueWords(seen, available, book, clock);
  const nextDue = seen.reduce((earliest, id) => {
    const due = book[id]?.due;
    return due && due > clock && due <= 8.64e15
      ? Math.min(earliest, due)
      : earliest;
  }, Infinity);
  const remembered = seen.filter(
    (id) => (book[id]?.stage ?? 0) >= memoryStage,
  ).length;
  const deck =
    mode === "assemble"
      ? queue.filter((id) => assemblyFor(words.get(id)!))
      : queue;
  const stop = scenarios.find((s) => s.scenario.id === story);
  const activeWord = active ? words.get(active) : undefined;
  const visibleModes = modes.filter(
    ([id]) =>
      experience.id === "beijing" || (id !== "assemble" && id !== "story"),
  );
  function open(id?: string) {
    setActive(id);
    setOutcome(undefined);
  }
  function chooseMode(next: Mode) {
    setMode(next);
    open();
    setClock(Date.now());
  }
  const totalSession = reviewed + deck.length;
  return (
    <>
      <div className="word-actions">
        <button type="button" onClick={onBack}>
          Về sổ từ
        </button>
      </div>
      <div
        className="practice-mode-chips"
        role="group"
        aria-label="Chọn nhanh chế độ ôn"
      >
        {visibleModes.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={mode === id}
            onClick={() => chooseMode(id)}
          >
            {id === "translate" ? "Dịch sang " + experience.language : label}
          </button>
        ))}
      </div>
      <label className="filter-word">
        Cách ôn
        <select
          value={mode}
          onChange={(e) => chooseMode(e.target.value as Mode)}
        >
          {visibleModes.map(([id, label]) => (
            <option key={id} value={id}>
              {id === "translate" ? "Dịch sang " + experience.language : label}
            </option>
          ))}
        </select>
      </label>
      {mode === "story" ? (
        <>
          <p>
            Bạn hãy chọn một tình huống và luyện trả lời. Bài ôn không thay đổi
            tiến độ nhiệm vụ.
          </p>
          <label className="filter-word">
            Tình huống
            <select value={story} onChange={(e) => setStory(e.target.value)}>
              <option value="">Chọn tình huống</option>
              {scenarios.map((s) => (
                <option key={s.scenario.id} value={s.scenario.id}>
                  {s.scenario.title}
                </option>
              ))}
            </select>
          </label>
          {stop && (
            <ConversationCard
              key={story}
              scenario={stop.scenario}
              locale={experience.locale}
              npcLabel={
                worldById
                  .get(stop.world)
                  ?.entities.find((e) => e.id === stop.npc)?.role || "Nhân vật"
              }
            />
          )}
        </>
      ) : state !== "loaded" ? (
        <p role="status">
          {state === "loading"
            ? "Đang tải sổ từ để soạn bài ôn…"
            : offline
              ? "Bạn đang ngoại tuyến và thiết bị chưa lưu từ nào để ôn. Hãy kết nối mạng rồi mở Sổ từ một lần. Lịch ôn vẫn được giữ."
              : "Chưa tải được sổ từ. Lịch ôn trên thiết bị vẫn được giữ."}
        </p>
      ) : (
        <>
          {offline && (
            <p role="status">
              Bạn đang ngoại tuyến. Buổi ôn dùng những từ đã lưu trên thiết bị.
            </p>
          )}
          <p className="practice-stats">
            <span>
              <strong>{queue.length}</strong> từ tới hạn
            </span>
            <span>
              <strong>{remembered}</strong> từ đã nhớ theo lịch
            </span>
            <span>
              <strong>{reviewed}</strong> lượt ôn trong phiên
            </span>
          </p>
          {totalSession > 0 && (
            <div className="practice-progress">
              <span>
                Tiến độ phiên ôn: {reviewed}/{totalSession}
              </span>
              <progress value={reviewed} max={totalSession} />
            </div>
          )}
          {!storageOk && (
            <p role="status">
              Không lưu được lịch ôn trên thiết bị. Kết quả chỉ có trong phiên
              này.
            </p>
          )}
          {activeWord && eligible.has(activeWord.id) ? (
            <WordRound
              key={mode + ":" + activeWord.id}
              word={activeWord}
              mode={mode}
              words={words}
              language={experience.language}
              result={outcome}
              onGrade={(answer) => {
                const now = Date.now();
                const next = reviewWord(
                  bookRef.current,
                  activeWord.id,
                  answer.pass,
                  now,
                  eligible,
                );
                if (next === bookRef.current) return;
                bookRef.current = next;
                setBook(next);
                setClock(now);
                setReviewed((n) => n + 1);
                setStorageOk(saveReviews(next, experience.id));
                setOutcome({
                  ...answer,
                  when: dateLabel.format(next[activeWord.id].due),
                });
              }}
              onNext={() => {
                const now = Date.now();
                setClock(now);
                open(
                  dueWords(seen, available, bookRef.current, now).find(
                    (id) => mode !== "assemble" || assemblyFor(words.get(id)!),
                  ),
                );
              }}
            />
          ) : (
            <>
              {!seen.length ? (
                <p>Bạn hãy gặp một từ trên bản đồ trước khi bắt đầu ôn.</p>
              ) : !queue.length ? (
                <p>
                  Bạn đã ôn hết các từ tới hạn.{" "}
                  {Number.isFinite(nextDue)
                    ? "Lần ôn tiếp theo: " + dateLabel.format(nextDue) + "."
                    : "Hãy quay lại khi tới lịch ôn tiếp theo."}
                </p>
              ) : !deck.length ? (
                <p>
                  Chưa có câu phù hợp ở những từ tới hạn. Bạn có thể đổi cách
                  ôn.
                </p>
              ) : (
                <button
                  type="button"
                  className="primary dialog-footer-cta"
                  onClick={() => open(deck[0])}
                >
                  Ôn từ tới hạn
                </button>
              )}
              {!!seen.length && !deck.length && (
                <button type="button" onClick={() => setClock(Date.now())}>
                  Cập nhật lịch ôn
                </button>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}
