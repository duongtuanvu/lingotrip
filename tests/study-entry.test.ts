import assert from "node:assert/strict";
import test from "node:test";
import {
  studyRoute,
  studyRoutes,
  studyLocale,
  studyLanguages,
} from "../apps/web/src/study-entry.ts";
test("home is the root and marketing links open home; explicit game URLs are preserved", () => {
  for (const q of [
    "",
    "?utm_source=x&fbclid=y",
    "?lang=zh",
    "?auth=google-error",
    "?lang=ko&utm_medium=test",
  ])
    assert.equal(studyRoute("/", q), "home");
  for (const q of [
    "?mode=life&destination=uk",
    "?life=walk",
    "?mode=travel",
    "?destination=china",
    "?hotel=preview",
    "?pilot=x",
  ])
    assert.equal(studyRoute("/", q), "game");
  assert.equal(studyRoute("/", "?mode=flashcard&lang=en"), "flashcard");
  assert.equal(studyRoute("/anything", ""), "game");
});
test("the home maps only released language destinations; Korean never falls through to China", () => {
  assert.equal(studyLocale("ko"), "ko");
  assert.equal(studyLocale("bogus"), undefined);
  assert.deepEqual(studyRoutes("ko"), {
    flashcard: "/?mode=flashcard&lang=ko",
    world: undefined,
  });
  assert.deepEqual(
    studyLanguages.map((l) => l.locale),
    ["en-GB", "zh-Hans-CN", "ko-KR"],
  );
  assert.deepEqual(studyRoutes("en"), {
    flashcard: "/?mode=flashcard&lang=en",
    world: "/?mode=life&destination=uk",
  });
  assert.deepEqual(studyRoutes("zh"), {
    flashcard: "/?mode=flashcard&lang=zh",
    world: "/?mode=life&destination=china",
  });
});
