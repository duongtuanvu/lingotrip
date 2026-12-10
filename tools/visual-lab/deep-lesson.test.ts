import assert from "node:assert/strict";
import test from "node:test";
import source from "../../content/learning/final-travel-phrases.json" with { type: "json" };
import { cafeDeep } from "./deep-lesson.ts";

test("café example and transfer answer resolve to published IDs with distinct quantities and objects", () => {
  for (const item of [cafeDeep.example, cafeDeep.response]) {
    const published = source.find((row) => row.id === item.id);
    assert.equal(published?.example, item.example);
    assert.equal(published?.translation, item.translation);
  }
  assert.equal(cafeDeep.example.id, "final-travel-black-tea");
  assert.match(cafeDeep.example.example, /我想点一杯热红茶/);
  assert.match(
    cafeDeep.example.translation,
    /Tôi muốn gọi một tách hồng trà nóng/,
  );
  assert.match(cafeDeep.examplePinyin, /Wǒ xiǎng diǎn yì bēi rè hóngchá/);
  assert.equal(cafeDeep.response.id, "final-travel-green-tea");
  assert.match(cafeDeep.response.example, /我们想点两杯绿茶/);
  assert.match(
    cafeDeep.response.translation,
    /Chúng tôi muốn gọi hai tách trà xanh/,
  );
  assert.match(cafeDeep.responsePinyin, /Wǒmen xiǎng diǎn liǎng bēi lǜchá/);
  assert.notEqual(cafeDeep.example.example, cafeDeep.response.example);
  assert.match(cafeDeep.explanation, /hai tách trà xanh/);
  assert.equal(new URL(cafeDeep.reading).hostname, "dict.concised.moe.edu.tw");
});
