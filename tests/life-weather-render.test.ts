import assert from "node:assert/strict";
import test from "node:test";
import {
  rainPattern,
  rainStrokeCount,
  weatherLayerAlpha,
} from "../apps/web/src/life-weather-render.ts";

test("rain uses a bounded deterministic pool instead of spawning scene objects", () => {
  const episode = "life-weather:v1:beijing:9:2";
  const pattern = rainPattern(episode);
  assert.equal(pattern.length, 24);
  assert.equal(pattern.length, rainStrokeCount);
  assert.deepEqual(pattern, rainPattern(episode));
  assert.notDeepEqual(pattern, rainPattern("life-weather:v1:beijing:10:2"));
  assert.ok(
    pattern.every(
      ({ x, y, speed, length }) =>
        x >= 0 &&
        x < 1 &&
        y >= 0 &&
        y < 1 &&
        speed >= 0.42 &&
        speed <= 0.7 &&
        length >= 12 &&
        length <= 21,
    ),
  );
});

test("weather modifies one ambient tint and limits its combined darkness", () => {
  assert.equal(weatherLayerAlpha(undefined, 0.14), 0.14);
  assert.equal(weatherLayerAlpha("clear", 0), 0);
  assert.equal(weatherLayerAlpha("rain", 0), 0.055);
  assert.ok(weatherLayerAlpha("cloudy", 0) < weatherLayerAlpha("rain", 0));
  assert.equal(weatherLayerAlpha("rain", 0.14), 0.17);
});
