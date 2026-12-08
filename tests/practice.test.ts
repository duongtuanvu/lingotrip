import assert from "node:assert/strict";
import { test } from "node:test";
import { bundledContent } from "../packages/language/bundled-content.ts";
import {
  assemblyFor,
  dueWords,
  practiceOptions,
  readReviewBook,
  retryInterval,
  reviewIntervals,
  reviewWord,
  sentencePieces,
} from "../packages/language/practice.ts";

test("reviews only due and available words and follows the expected spaced intervals", () => {
  const now = Date.UTC(2026, 11, 8);
  const eligible = new Set(["luggage", "apple"]);
  const first = reviewWord({}, "luggage", true, now, eligible);
  assert.deepEqual(
    dueWords(
      ["luggage", "apple", "not-published", "apple"],
      eligible,
      first,
      now,
    ),
    ["apple"],
  );
  assert.strictEqual(reviewWord(first, "luggage", true, now, eligible), first);
  assert.strictEqual(reviewWord(first, "unseen", true, now, eligible), first);
  const second = reviewWord(
    first,
    "luggage",
    true,
    first.luggage.due,
    eligible,
  );
  assert.equal(
    second.luggage.due,
    now + reviewIntervals[0] + reviewIntervals[1],
  );
  assert.equal(second.luggage.stage, 2);
  const missed = reviewWord(
    second,
    "luggage",
    false,
    second.luggage.due,
    eligible,
  );
  assert.deepEqual(missed.luggage, {
    stage: 0,
    due: second.luggage.due + retryInterval,
  });
  const retried = reviewWord(
    missed,
    "luggage",
    true,
    missed.luggage.due,
    eligible,
  );
  assert.equal(retried.luggage.stage, 1);
  let result = retried;
  for (let i = 0; i < 10; i++)
    result = reviewWord(result, "luggage", true, result.luggage.due, eligible);
  assert.equal(result.luggage.stage, 5);
});

test("review save round-trips and rejects corrupt schedules without touching the old notebook", () => {
  assert.deepEqual(readReviewBook({ version: 9, entries: {} }), {});
  assert.deepEqual(
    readReviewBook({
      version: 1,
      entries: {
        luggage: { stage: 2, due: 4000 },
        apple: { stage: -1, due: 8000 },
        invalid: { stage: 2, due: -3 },
      },
    }),
    { luggage: { stage: 2, due: 4000 } },
  );
});

test("multiple choice excludes duplicate meanings and similar-sounding choices for listening", () => {
  const word = { id: "shi", zh: "十", vi: "mười", pinyin: "shí" };
  const other = [
    { id: "same", zh: "拾", vi: "MƯỜI", pinyin: "shí" },
    { id: "sound", zh: "石", vi: "đá", pinyin: "shí" },
    { id: "variant", zh: "十", vi: "mười cái", pinyin: "shí" },
    { id: "rice", zh: "米饭", vi: "cơm", pinyin: "mǐfàn" },
    { id: "milk", zh: "牛奶", vi: "sữa bò", pinyin: "niúnǎi" },
  ];
  const ids = practiceOptions(word, other, "listen").map((x) => x.id);
  assert.deepEqual(new Set(ids), new Set(["shi", "rice", "milk"]));
});

test("all authored assembly items match complete published examples and reject changed text", () => {
  const byId = new Map(bundledContent().map((r) => [r.id, r]));
  assert.equal(Object.keys(sentencePieces).length, 12);
  for (const [id, chunks] of Object.entries(sentencePieces)) {
    const word = byId.get(id);
    assert.ok(word?.kind === "vocabulary" && word.status === "PUBLISHED", id);
    const e = byId.get(word.payload.examples[0].id);
    assert.ok(e?.kind === "example" && e.status === "PUBLISHED", id);
    const input = {
      id,
      example: e.payload.text,
      translation: e.payload.translationVi,
    };
    assert.deepEqual(assemblyFor(input), chunks, id);
    assert.equal(assemblyFor({ ...input, example: "新的句子。" }), undefined);
  }
});
