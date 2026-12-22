import test from "node:test";
import assert from "node:assert/strict";
import { flashcardDeck } from "../packages/language/flashcard-session.ts";
import {
  reviewWord,
  reviewIntervals,
  retryInterval,
} from "../packages/language/practice.ts";
import {
  buildRelease,
  notebookPages,
  releaseInput,
} from "../packages/language/release.ts";
const en = { locale: "en-GB" },
  zh = { locale: "zh-Hans-CN" };
const now = Date.UTC(2026, 11, 22);
const w = (id: string, topic = "Sân bay", loc = zh.locale) => ({
  id,
  topic,
  locale: loc,
  zh: id,
  vi: "Nghĩa của từ",
});
test("fresh standalone session uses real cards without needing a prior walk or notebook", () => {
  const cards = Array.from({ length: 14 }, (_, i) => w("word-" + i));
  const deck = flashcardDeck(cards, zh, {}, now);
  assert.deepEqual(
    deck.ids,
    cards.slice(0, 10).map((w) => w.id),
  );
  assert.equal(deck.total, 14);
  assert.equal(deck.fresh, 14);
  assert.equal(deck.due, 0);
  assert.deepEqual(
    flashcardDeck(cards, { ...zh, onlyDue: true }, {}, now).ids,
    [],
  );
});
test("due before fresh, exact-boundary reviews first, per-language and per-topic and no repeats", () => {
  const book = {
    old: { stage: 3, due: now - 1 },
    today: { stage: 0, due: now },
    future: { stage: 1, due: now + 1 },
  };
  const cards = [
    w("first"),
    w("today"),
    w("old"),
    w("old"),
    w("future"),
    w("food", "Ăn uống"),
    w("teacup", "Ăn uống", en.locale),
    { ...w("bad"), vi: " " },
  ];
  const deck = flashcardDeck(cards, { ...zh, topic: "Sân bay" }, book, now);
  assert.deepEqual(deck.ids, ["old", "today", "first"]);
  assert.deepEqual(deck.topics, [
    { label: "Ăn uống", count: 1 },
    { label: "Sân bay", count: 4 },
  ]);
  assert.equal(deck.fresh, 1);
  assert.equal(deck.due, 2);
  assert.equal(deck.remembered, 1);
  assert.equal(deck.nextDue, now + 1);
  assert.deepEqual(
    flashcardDeck(cards, { ...zh, onlyDue: true }, book, now).ids,
    ["old", "today"],
  );
  assert.deepEqual(flashcardDeck(cards, en, book, now).ids, ["teacup"]);
});
test("shares the existing SRS engine and cannot award later cards or grade a card twice", () => {
  const cards = Array.from({ length: 12 }, (_, i) => w("word-" + i));
  const { eligible, ids } = flashcardDeck(cards, zh, {}, now);
  const pass = reviewWord({}, ids[0]!, true, now, eligible);
  assert.equal(pass[ids[0]!]!.due, now + reviewIntervals[0]!);
  const miss = reviewWord(pass, ids[1]!, false, now, eligible);
  assert.equal(miss[ids[1]!]!.due, now + retryInterval);
  assert.equal(reviewWord(miss, ids[1]!, false, now + 1, eligible), miss);
  assert.equal(reviewWord(miss, "word-11", true, now, eligible), miss);
  assert.deepEqual(
    flashcardDeck(cards, { ...zh, onlyDue: true }, miss, now + retryInterval)
      .ids,
    [ids[1]!],
  );
});
test("both current official catalogs produce usable first sessions, without leaking another language", async () => {
  const release = await buildRelease(releaseInput, "2026-01-01T00:00:00Z");
  for (const selection of [zh, en]) {
    const words = notebookPages(release, selection.locale)
      .flat()
      .flatMap((r) =>
        r.kind === "vocabulary"
          ? [
              {
                id: r.id,
                zh: r.payload.lemma,
                vi: r.payload.senses[0]!.meaningVi,
                locale: r.locale,
                topic: r.topicIds[0] ?? "",
              },
            ]
          : [],
      );
    const deck = flashcardDeck(words, selection, {}, now);
    assert.equal(deck.ids.length, 10);
    assert.equal(deck.total, new Set(words.map((w) => w.id)).size);
    assert.ok(deck.topics.length >= 2);
    assert.equal(
      deck.topics.reduce((n, topic) => n + topic.count, 0),
      deck.total,
    );
  }
});
