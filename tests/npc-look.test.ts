import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { worlds } from "../packages/core/content.ts";
import { lifeBistroWorld } from "../packages/core/life-bistro-world.ts";
import { lifeCafeWorld } from "../packages/core/life-cafe-world.ts";
import { lifeFactoryWorld } from "../packages/core/life-factory-world.ts";
import { lifeOfficeWorld } from "../packages/core/life-office-world.ts";
import { hotelInterior } from "../apps/web/src/hotel-interior.ts";
import { lifeBadmintonCourt } from "../apps/web/src/life-beihai-badminton-court.ts";
import { marketWalker } from "../apps/web/src/market-npc-routine.ts";
import { marketBagActors } from "../apps/web/src/market-pilot.ts";
import { marketCounterAttendants } from "../apps/web/src/market-staffed-stalls.ts";
import {
  hasNpcLook,
  isFemaleNpc,
  npcPortrait,
  npcSpot,
  staffedCounterDepth,
} from "../apps/web/src/world3d/npc-look.ts";

const authored = worlds.flatMap((world) =>
  world.entities.filter(({ kind }) => kind === "npc"),
);

test("every NPC has an explicit 3D look instead of one inferred from its ID", () => {
  const ids = [
    ...authored,
    ...[
      lifeBistroWorld,
      lifeCafeWorld,
      lifeFactoryWorld,
      lifeOfficeWorld,
    ].flatMap((world) => world.entities.filter(({ kind }) => kind === "npc")),
    ...marketCounterAttendants,
    marketBagActors.helper,
    marketWalker,
    { id: lifeBadmintonCourt.npc },
  ].map(({ id }) => id);
  assert.ok(ids.length > 20);
  assert.deepEqual(
    ids.filter((id) => !hasNpcLook(id)),
    [],
  );
});

test("3D characters match the portrait shown in their dialogue", () => {
  for (const { id, look } of authored)
    assert.equal(isFemaleNpc(id), look !== "player-moss", id);
  // Vietnamese dialogue names these three with a gendered pronoun or title.
  assert.equal(isFemaleNpc("sun"), true);
  assert.equal(isFemaleNpc("li"), false);
  assert.equal(isFemaleNpc("host"), false);
});

test("every NPC has a rendered portrait of the same 3D model", () => {
  for (const world of worlds)
    for (const { id, kind } of world.entities)
      if (kind === "npc")
        assert.ok(
          existsSync("apps/web/public" + npcPortrait(id, world.id)),
          `${world.id}/${id}`,
        );
});

test("the hotel receptionist has room between the wall and a counter inside its footprint", () => {
  const unit = 1.56,
    body = 0.3;
  const hotel = hotelInterior(worlds.find(({ id }) => id === "hotel")!);
  const receptionist = hotel.entities.find(({ id }) => id === "wang")!;
  const desk = hotel.navigation!.footprints["front-desk"]!;
  const depth = staffedCounterDepth("hotel", "front-desk")!;
  const back = desk.bottom * unit - depth;
  const z = npcSpot("hotel", receptionist).y * unit;
  assert.ok(z - body > 0, "clear of the wall");
  assert.ok(z + body < back, "clear of the counter");
  assert.ok(back > desk.top * unit, "counter stays inside its footprint");
  assert.deepEqual(npcSpot("market", receptionist), receptionist);
});
