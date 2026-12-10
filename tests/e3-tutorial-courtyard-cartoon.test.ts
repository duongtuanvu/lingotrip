import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import {
  courtyardArrival,
  courtyardCartoonFootprint,
  courtyardFurniture,
  tutorialCourtyard,
  usesCourtyardCartoon,
} from "../apps/web/src/tutorial-courtyard.ts";

test("courtyard art defaults to Cartoon for a single map with original and legacy priority", () => {
  assert(usesCourtyardCartoon("courtyard", "?visual-style=cartoon"));
  assert(usesCourtyardCartoon("courtyard", "?courtyardArt=cartoon"));
  assert(usesCourtyardCartoon("courtyard", ""));
  assert(!usesCourtyardCartoon("courtyard", "?visual-style=classic"));
  assert(!usesCourtyardCartoon("station", "?visual-style=cartoon"));
  assert(
    !usesCourtyardCartoon(
      "courtyard",
      "?visual-style=cartoon&courtyardArt=original",
    ),
  );
  assert(
    !usesCourtyardCartoon("courtyard", "?visual-style=cartoon&tutorial=legacy"),
  );
});

test("pavilion, door and lesson props keep measured original footprints and arrivals", () => {
  const court = tutorialCourtyard(worldById.get("courtyard")!);
  for (const id of [
    "pavilion",
    "station-door",
    "primary-colors",
    "greeting-bench",
    "paint-cards",
  ]) {
    assert(court.entities.some((entity) => entity.id === id));
    assert(courtyardCartoonFootprint(id));
    assert.deepEqual(
      courtyardCartoonFootprint(id),
      courtyardFurniture.size(id),
    );
  }
  assert.deepEqual(
    courtyardArrival("station", "courtyard", "?visual-style=cartoon"),
    { x: 6.45, y: 4.74 },
  );
  assert.equal(
    court.entities.find((entity) => entity.id === "station-door")?.target,
    "station",
  );
});
