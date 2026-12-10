import assert from "node:assert/strict";
import test from "node:test";
import { lifeApartmentLayout } from "../apps/web/src/life-apartment.ts";
import { itemCatalog } from "../packages/core/inventory.ts";
import {
  lifeHomeRecipeStep,
  tomatoEggSupper,
} from "../packages/core/life-home-recipe.ts";
import { lifeHome, lifeWorldById } from "../packages/core/life-worlds.ts";
import { canStand, distance, route } from "../packages/core/world.ts";

const china = { mode: "life", destination: "china", world: lifeHome.world };

test("the supper uses two raw pieces of each real J01 ingredient without making them directly consumable", () => {
  assert.deepEqual(
    tomatoEggSupper.ingredients.map((x) => [x.item, x.quantity, x.unit]),
    [
      ["tomato", 2, "quả"],
      ["egg", 2, "quả"],
    ],
  );
  for (const line of tomatoEggSupper.ingredients) {
    assert.equal(itemCatalog[line.item].kind, "stack");
    assert.equal(itemCatalog[line.item].usable, false);
  }
  assert.match(
    tomatoEggSupper.quantities[2],
    /hai quả cà chua và hai quả trứng gà/u,
  );
});

test("each recipe step follows the previous state and names an actual walkable apartment station", () => {
  const world = lifeApartmentLayout(lifeWorldById("china", lifeHome.world)!);
  let point = world.spawn;
  let stage: string = "ready";
  for (const step of tomatoEggSupper.steps) {
    assert.equal(step.from, stage);
    assert.equal(
      lifeHomeRecipeStep(china, stage, step.action, step.station),
      step,
    );
    assert.ok(
      world.entities.some((e) => e.id === step.station && e.kind === "object"),
    );
    const at = world.navigation!.approaches[step.station];
    assert.ok(at && canStand(world, at));
    point = route(world, point, at, 0.11).at(-1) ?? point;
    assert.ok(distance(point, at) < 0.12);
    assert.match(step.sentence[2], /\.$/u);
    stage = step.to;
  }
  assert.equal(stage, "cleaned");
  assert.equal(
    lifeHomeRecipeStep(china, stage, "clean", lifeHome.kitchen),
    undefined,
  );
});

test("Travel, non-home locations, wrong stations and skipped stages cannot resolve a step", () => {
  for (const scope of [
    { ...china, mode: "travel" },
    { ...china, destination: "uk" },
    { ...china, world: "market" },
  ])
    assert.equal(
      lifeHomeRecipeStep(scope, "ready", "prep", lifeHome.kitchen),
      undefined,
    );
  assert.equal(
    lifeHomeRecipeStep(china, "ready", "prep", lifeHome.table),
    undefined,
  );
  assert.equal(
    lifeHomeRecipeStep(china, "cooked", "eat", lifeHome.table),
    undefined,
  );
  assert.equal(
    lifeHomeRecipeStep(china, "ready", "cook", lifeHome.kitchen),
    undefined,
  );
});
