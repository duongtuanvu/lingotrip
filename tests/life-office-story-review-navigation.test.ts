import assert from "node:assert/strict";
import test from "node:test";
import {
  officeLayout,
  officeStoryDeskApproach,
} from "../apps/web/src/life-office-layout.ts";
import {
  lifeOffice,
  lifeOfficeWorld,
} from "../packages/core/life-office-world.ts";
import { canStand, distance, route } from "../packages/core/world.ts";

test("the story review approaches the real workstation outside the collision footprint", () => {
  const office = officeLayout(lifeOfficeWorld);
  const from = office.navigation!.approaches[lifeOffice.coworker];
  const path = route(office, from, officeStoryDeskApproach, 0.11);
  assert.equal(canStand(office, officeStoryDeskApproach), true);
  assert.ok(path.length > 1);
  assert.ok(distance(path.at(-1)!, officeStoryDeskApproach) <= 0.18);
});
