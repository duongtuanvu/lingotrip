import assert from "node:assert/strict";
import test from "node:test";
import { worlds } from "../packages/core/content.ts";
import { lifeWorldById } from "../packages/core/life-worlds.ts";
import { canStand } from "../packages/core/world.ts";
import { releaseInput } from "../packages/language/release.ts";
import { lifeObjectCue } from "../apps/web/src/life-object-words.ts";
import { resolveLifeFeatures } from "../apps/web/src/life-features.ts";
import { lifeApartmentLayout } from "../apps/web/src/life-apartment.ts";
import { lifeCafeInterior } from "../apps/web/src/life-cafe-interior.ts";
import { lifeBistroInterior } from "../apps/web/src/life-bistro-interior.ts";
import { officeLayout } from "../apps/web/src/life-office-layout.ts";
import { airportArrivals } from "../apps/web/src/airport-arrivals.ts";
import { hotelInterior } from "../apps/web/src/hotel-interior.ts";
import { londonCafeInterior } from "../apps/web/src/london-cafe-interior.ts";
import {
  physicalSeatApproach,
  physicalSeatTarget,
} from "../apps/web/src/physical-seat.ts";

test("Life object actions are on for standard Beijing, preserving explicit switches and other modes", () => {
  const regular = resolveLifeFeatures("china", "office", true, "");
  assert.ok(
    regular.diningPreview &&
      regular.homeCleaningPreview &&
      regular.homeWardrobePreview,
  );
  for (const options of [
    resolveLifeFeatures("uk", "student", true, ""),
    resolveLifeFeatures("china", "logistics", false, ""),
    resolveLifeFeatures(
      "china",
      "office",
      true,
      "?life-restaurant-dining=off&life-home-wardrobe=off&life-home-cleaning=off",
    ),
  ])
    assert.ok(
      !options.diningPreview &&
        !options.homeCleaningPreview &&
        !options.homeWardrobePreview,
    );
});

test("Life-only seats have bilingual content and a safe reachable point without adding Travel actions", () => {
  for (const [world, layout, ids] of [
    ["beijing-life-apartment", lifeApartmentLayout, ["life-home-sofa"]],
    [
      "beijing-life-office",
      officeLayout,
      ["life-office-task-chair", "life-office-meeting-chair"],
    ],
    ["beijing-life-bistro", lifeBistroInterior, ["life-bistro-player-chair"]],
    ["beijing-life-cafe", lifeCafeInterior, ["life-cafe-chair"]],
    ["pek-arrivals", airportArrivals, ["waiting-bench-2"]],
    ["hotel", hotelInterior, ["hotel-chair-west"]],
    [
      "london-cafe",
      londonCafeInterior,
      ["cafe-stool-west", "cafe-stool-south"],
    ],
  ] as const) {
    const map = layout(
      lifeWorldById(world === "london-cafe" ? "uk" : "china", world)!,
    );
    for (const id of ids) {
      const seat = map.entities.find((e) => e.id === id);
      assert.ok(seat, id);
      assert.equal(physicalSeatTarget(world, id, ""), undefined);
      assert.ok(physicalSeatTarget(world, id, "", true), id);
      assert.equal(
        physicalSeatTarget(world, id, "?map-actions=off", true),
        undefined,
      );
      const approach = physicalSeatApproach(map, seat, map.spawn);
      assert.ok(approach && canStand(map, approach.point), id);
      const cue = lifeObjectCue(id);
      assert.ok(cue?.zh && cue.vi && cue.example && cue.translation, id);
    }
  }
});

test("every named static Life object has a published example or a local cue", () => {
  const records = new Map(releaseInput.records.map((r) => [r.id, r]));
  const examples = new Set<string>();
  for (const lesson of records.values()) {
    if (lesson.kind !== "lesson") continue;
    for (const point of lesson.payload.interactions) {
      if (
        point.units.some((unit) => {
          const r = records.get(unit.id);
          return (
            r?.kind === "vocabulary" &&
            r.payload.examples.some((ref) => {
              const ex = records.get(ref.id);
              return (
                ex?.kind === "example" &&
                ex.payload.text &&
                ex.payload.translationVi
              );
            })
          );
        })
      )
        examples.add(point.sceneId + "/" + point.entityId);
    }
  }
  const maps = [
    ...worlds.filter(
      (w) => lifeWorldById("china", w.id) || lifeWorldById("uk", w.id),
    ),
    ...[
      "beijing-life-apartment",
      "beijing-life-bistro",
      "beijing-life-cafe",
      "beijing-life-office",
      "factory-quality-lab",
    ].map((id) => lifeWorldById("china", id)!),
  ];
  const missing = maps.flatMap((w) =>
    w.entities
      .filter(
        (e) =>
          e.label &&
          e.kind === "object" &&
          !examples.has(w.id + "/" + e.id) &&
          !lifeObjectCue(e.id),
      )
      .map((e) => w.id + "/" + e.id),
  );
  assert.deepEqual(missing, []);
});
