import assert from "node:assert/strict";
import test from "node:test";
import api from "../apps/worker/src/index.ts";
import { loadReviews, saveReviews } from "../apps/web/src/review-save.ts";
import { experiences } from "../packages/core/experiences.ts";
import { flashcardStarterRecords } from "../packages/language/flashcard-starters.ts";
import { flashcardDeck } from "../packages/language/flashcard-session.ts";
import type { Revision } from "../packages/language/model.ts";
import { packsById } from "../packages/language/packs.ts";
import { validateRevision } from "../packages/language/schema.ts";

async function catalog(locale: string) {
  const words: Revision<"vocabulary">[] = [];
  const pages: number[] = [];
  let page: number | null = 0;
  do {
    const response = await api.request(
      "http://localhost/api/v1/language/" + locale + "/catalog?page=" + page,
    );
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    const payload = (await response.json()) as {
      data: { records: Revision[]; next: number | null };
    };
    const records = payload.data.records;
    assert.ok(records.length <= 48);
    const all = new Set(records.map((r) => r.id));
    for (const r of records) {
      assert.equal(r.locale, locale);
      if (r.kind !== "vocabulary") continue;
      assert.ok(r.payload.examples.every((ex) => all.has(ex.id)));
      words.push(r);
    }
    assert.ok(payload.data.next === null || payload.data.next === page + 1);
    pages.push(page);
    page = payload.data.next;
  } while (page !== null);
  assert.equal(new Set(words.map((w) => w.id)).size, words.length);
  assert.equal(
    new Set(words.map((w) => w.payload.lemma.normalize("NFC").toLowerCase()))
      .size,
    words.length,
  );
  return { words, pages };
}
test("original starter set passes revision schema; each topic has 17 unique learnable words per locale", () => {
  const authored = flashcardStarterRecords();
  assert.equal(new Set(authored.map((r) => r.id)).size, 190);
  for (const r of authored) {
    assert.deepEqual(validateRevision(r, packsById), []);
    assert.equal(r.levelId, null);
    assert.deepEqual(r.sourceRefs, []);
    if (r.kind !== "vocabulary") continue;
    assert.deepEqual(r.payload.pronunciations, []);
    assert.ok(r.payload.senses[0]?.meaningVi);
    const details = r.payload.details;
    if (details?.language === "en")
      assert.match(details.ipa ?? "", /^\/[^/]+\/$/u);
    else {
      assert.equal(details?.language, "ko");
      assert.equal(details.hangul, r.payload.lemma);
      assert.match(details.hangul, /^[가-힣 ]+$/u);
      assert.match(details.romanization ?? "", /^[a-z]+(?: [a-z]+)*$/u);
    }
  }
  for (const locale of ["en-GB", "ko-KR"]) {
    const words = authored.filter(
      (r) => r.kind === "vocabulary" && r.locale === locale,
    );
    assert.equal(words.length, 85);
    assert.equal(
      authored.filter((r) => r.kind === "example" && r.locale === locale)
        .length,
      10,
    );
    for (const t of ["airport", "transport", "hotel", "food", "shopping"])
      assert.equal(words.filter((r) => r.topicIds[0] === t).length, 17);
  }
});
test("real Worker pages serve independently launchable en and ko decks and leave the Chinese catalog intact", async () => {
  for (const [locale, count] of [
    ["ko-KR", 85],
    ["en-GB", 99],
    ["zh-Hans-CN", 504],
  ] as const) {
    const { words } = await catalog(locale);
    assert.equal(words.length, count);
    const deck = flashcardDeck(
      words.map((r) => ({
        id: r.id,
        locale: r.locale,
        topic: r.topicIds[0] ?? "",
        zh: r.payload.lemma,
        vi: r.payload.senses[0]!.meaningVi,
      })),
      { locale },
      {},
      Date.now(),
    );
    assert.equal(deck.ids.length, 10);
    if (locale !== "zh-Hans-CN") assert.equal(deck.topics.length, 5);
  }
});
test("Korean flashcards do not invent a playable city or scene; authored flashcards are not attached to the existing London scenes", async () => {
  assert.deepEqual(Object.keys(experiences).sort(), ["beijing", "london"]);
  for (const scene of ["seoul", "london-tube", "pek-arrivals"]) {
    const response = await api.request(
      "http://localhost/api/v1/language/ko-KR/" + scene,
    );
    assert.deepEqual(
      ((await response.json()) as { data: { records: unknown[] } }).data
        .records,
      [],
    );
  }
  const london = await api.request(
    "http://localhost/api/v1/language/en-GB/london-tube",
  );
  const actual = ((await london.json()) as { data: { records: Revision[] } })
    .data.records;
  assert.ok(actual.length > 0);
  assert.ok(!actual.some((r) => r.id.startsWith("flash-")));
});
test("review keys preserve existing Mandarin/English progress and isolate Korean through a reload", () => {
  const old = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const data = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => data.set(k, v),
    },
  });
  try {
    const zh = { existing: { stage: 2, due: 40000 } },
      en = { existing: { stage: 1, due: 20000 } },
      ko = { existing: { stage: 0, due: 10000 } };
    assert.ok(saveReviews(zh, "beijing"));
    assert.ok(saveReviews(en, "london"));
    assert.deepEqual(loadReviews("zh-Hans-CN"), zh);
    assert.deepEqual(loadReviews("en-GB"), en);
    assert.deepEqual(loadReviews("ko-KR"), {});
    assert.ok(saveReviews(ko, "ko-KR"));
    assert.deepEqual(loadReviews("ko-KR"), ko);
    assert.deepEqual(loadReviews("beijing"), zh);
    assert.deepEqual(loadReviews("london"), en);
    assert.deepEqual([...data.keys()].sort(), [
      "lingotrip:review:v1",
      "lingotrip:review:v1:ko-KR",
      "lingotrip:review:v1:london",
    ]);
  } finally {
    if (old) Object.defineProperty(globalThis, "localStorage", old);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
