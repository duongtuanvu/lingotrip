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

export function ExerciseCard({ exercise }: { exercise: Revision<"exercise"> }) {
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<ReturnType<typeof gradeAnswer>>(null);
  return (
    <section className="word-card" aria-label="Bài tập đã xuất bản">
      <p>{exercise.payload.prompt}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setResult(gradeAnswer(exercise, answer));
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
        <button type="submit">Kiểm tra câu trả lời</button>
      </form>
      {result && (
        <p role="status">
          <strong>{feedback[result.classification]}.</strong>{" "}
          {result.rationaleVi}
        </p>
      )}
      {result && result.classification !== "unknown" && (
        <details>
          <summary>Xem giải thích</summary>
          <p>{exercise.payload.explanationVi}</p>
        </details>
      )}
    </section>
  );
}
