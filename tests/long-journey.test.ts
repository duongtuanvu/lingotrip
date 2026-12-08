import test from "node:test";
import assert from "node:assert/strict";
import { fresh, readProfile } from "../packages/core/profile.ts";

test("a large local journey keeps the traveler, settings, and all unique encounter IDs", () => {
  const interactions = Array.from(
    { length: 150 },
    (_, index) => "palace-point-" + index,
  );
  const row = fresh("palace");
  const saved = {
    ...row,
    name: "An Nhiên",
    avatar: "player-moss" as const,
    visited: ["pek-arrivals", "palace"],
    interactions: [...interactions, interactions[120]],
    settings: { ...row.settings, largeText: true },
  };
  assert.deepEqual(readProfile(saved), { ...saved, interactions });
  assert.equal(
    readProfile({ ...saved, interactions: [...interactions, "bad id"] }),
    null,
  );
});
