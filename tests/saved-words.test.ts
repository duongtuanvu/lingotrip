import assert from "node:assert/strict";
import { test } from "node:test";
import { loadSavedWords, saveWords } from "../apps/web/src/saved-words.ts";
import type { LessonWord } from "../apps/web/src/released-language.ts";
import { usesClassicView, worldViewKey } from "../apps/web/src/world-view.ts";

function memory(rows: Record<string, string> = {}) {
  const data = new Map(Object.entries(rows));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}
const apple: LessonWord = {
  id: "apple",
  zh: "苹果",
  pinyin: "píngguǒ",
  vi: "quả táo",
  type: "Danh từ",
  topic: "Mua sắm",
  level: "Cơ bản",
  example: "我想买两个苹果。",
  translation: "Tôi muốn mua hai quả táo.",
  locale: "zh-Hans-CN",
  audio: [{ path: "/audio/zh-cn/apple.mp3", rate: "normal" }],
};

test("met words are available offline and stay separate for each destination", () => {
  const store = memory();
  assert.equal(
    saveWords("beijing", [apple], () => store),
    true,
  );
  assert.deepEqual(
    [...loadSavedWords("beijing", () => store).values()],
    [apple],
  );
  assert.equal(loadSavedWords("london", () => store).size, 0);
  // A later online check replaces the copy, including words since withdrawn.
  saveWords("beijing", [], () => store);
  assert.equal(loadSavedWords("beijing", () => store).size, 0);
});

test("damaged copies and unexpected audio paths are ignored", () => {
  const rows = [
    apple,
    { ...apple, id: "../x" },
    { ...apple, id: "other-locale", locale: "en-GB" },
    { ...apple, id: "no-meaning", vi: "" },
    {
      ...apple,
      id: "remote",
      audio: [{ path: "https://x.test/a.mp3", rate: "normal" }],
    },
    { ...apple, id: "no-audio-list", audio: null },
    null,
  ];
  const store = memory({
    "lingotrip:words:v1": JSON.stringify({ version: 1, words: rows }),
  });
  assert.deepEqual(
    [...loadSavedWords("beijing", () => store).keys()],
    ["apple"],
  );
  for (const text of ["{", "null", "[]", '{"version":2,"words":[]}'])
    assert.equal(
      loadSavedWords("beijing", () => memory({ "lingotrip:words:v1": text }))
        .size,
      0,
    );
});

test("blocked storage never interrupts a lesson", () => {
  const blocked = () => {
    throw new Error("blocked");
  };
  assert.equal(loadSavedWords("beijing", blocked).size, 0);
  assert.equal(saveWords("beijing", [apple], blocked), false);
});

test("3D is the default, a saved 2D preference is kept and a link can override it", () => {
  const plain = memory(),
    classic = memory({ [worldViewKey]: "classic" });
  assert.equal(
    usesClassicView("", () => plain),
    false,
  );
  assert.equal(
    usesClassicView("?view=classic", () => plain),
    true,
  );
  assert.equal(
    usesClassicView("?mode=life", () => classic),
    true,
  );
  assert.equal(
    usesClassicView("?view=3d", () => classic),
    false,
  );
  assert.equal(
    usesClassicView("", () => {
      throw new Error("blocked");
    }),
    false,
  );
});
