import { test } from "node:test";
import { equal, ok } from "node:assert/strict";
import { findActorSupports } from "../apps/web/src/market-actor-contact.ts";

test("two opaque standing soles are located at the artwork's bottom", () => {
  const feet = findActorSupports(60, 100, (x, y) =>
    y >= 91 && y <= 97 && ((x >= 12 && x <= 24) || (x >= 35 && x <= 47))
      ? 255
      : 0,
  );
  equal(feet?.floor, 0.98);
  equal(feet?.soles.length, 2);
  ok(feet!.soles[0].x < 0.5 && feet!.soles[1].x > 0.5);
});

test("a raised shoe and transparent guide pixels do not get a ground contact", () => {
  const feet = findActorSupports(60, 100, (x, y) => {
    if (x >= 30 && x <= 42 && y >= 87 && y <= 90) return 255;
    if (x >= 13 && x <= 23 && y >= 92 && y <= 97) return 255;
    return 25;
  });
  equal(feet?.floor, 0.98);
  equal(feet?.soles.length, 1);
  equal(
    findActorSupports(60, 100, () => 0),
    undefined,
  );
});
