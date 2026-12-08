import { useState } from "react";
import type { Revision } from "../../../packages/language/model.ts";
import { gradeAnswer } from "../../../packages/language/grade.ts";

const feedback = {
  correct: "Đúng mục tiêu",
  variant: "Đúng: biến thể được chấp nhận",
  alternative: "Đúng: cách diễn đạt khác",
  unnatural: "Đúng nghĩa nhưng chưa tự nhiên",
  "out-of-context": "Không đúng ngữ cảnh",
  incorrect: "Chưa đúng",
  unknown: "Chưa chấm được",
} as const;

function resultTone(classification: keyof typeof feedback) {
  if (
    classification === "correct" ||
    classification === "variant" ||
    classification === "alternative"
  )
    return "ok";
  if (classification === "unnatural" || classification === "unknown")
    return "warn";
  return "bad";
}

export function ExerciseCard({
  exercise,
  onEvidence,
}: {
  exercise: Revision<"exercise">;
  onEvidence?: (grade: "correct" | "wrong" | "unverified") => void;
}) {
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<ReturnType<typeof gradeAnswer>>(null);
  return (
    <section
      className="word-card exercise-card"
      aria-label="Bài tập đã xuất bản"
    >
      <header>
        <span className="eyebrow">THỰC HÀNH NHẬP CÂU</span>
      </header>
      <p>{exercise.payload.prompt}</p>
      <form
        className="dialog-stack"
        onSubmit={(e) => {
          e.preventDefault();
          const graded = gradeAnswer(exercise, answer);
          setResult(graded);
          if (graded) {
            const tone = resultTone(graded.classification);
            onEvidence?.(
              tone === "ok"
                ? "correct"
                : tone === "bad"
                  ? "wrong"
                  : "unverified",
            );
          }
        }}
      >
        <label>
          Câu trả lời{" "}
          <input
            lang={exercise.locale}
            value={answer}
            maxLength={240}
            required
            onChange={(e) => {
              setAnswer(e.target.value);
              setResult(null);
            }}
          />
        </label>
        <button type="submit" className="primary">
          Kiểm tra câu trả lời
        </button>
      </form>
      {result && (
        <p
          className="exercise-result"
          data-tone={resultTone(result.classification)}
          role="status"
        >
          <strong>{feedback[result.classification]}.</strong>{" "}
          {result.rationaleVi}
        </p>
      )}
      {result && result.classification !== "unknown" && (
        <details className="sentence-listening">
          <summary>Xem giải thích</summary>
          <p>{exercise.payload.explanationVi}</p>
        </details>
      )}
    </section>
  );
}
