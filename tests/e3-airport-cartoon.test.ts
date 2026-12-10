import assert from "node:assert/strict";
import { statSync } from "node:fs";
import test from "node:test";
import {
  airportArrivals,
  airportFurniture,
} from "../apps/web/src/airport-arrivals.ts";
import { airportCartoonAtlas } from "../apps/web/src/airport-cartoon-atlas.ts";
import {
  airportCartoonFixtures,
  usesAirportCartoon,
} from "../apps/web/src/airport-cartoon.ts";
import { worldById } from "../packages/core/content.ts";

test("Cartoon is on by default, PEK-only, and does not override its legacy fallback", () => {
  assert.equal(usesAirportCartoon("pek-arrivals", ""), true);
  assert.equal(
    usesAirportCartoon("pek-arrivals", "?visual-style=classic"),
    false,
  );
  assert.equal(usesAirportCartoon("market", "?visual-style=cartoon"), false);
  assert.equal(
    usesAirportCartoon("pek-arrivals", "?visual-style=cartoon"),
    true,
  );
  assert.equal(
    usesAirportCartoon("pek-arrivals", "?visual-style=cartoon&airport=legacy"),
    false,
  );
});

test("grounded fixtures reuse original IDs and footprints without replacing the existing doors", () => {
  const airport = airportArrivals(worldById.get("pek-arrivals")!);
  assert.equal(Object.keys(airportCartoonFixtures).length, 7);
  for (const id of Object.keys(airportCartoonFixtures)) {
    assert(
      airport.entities.some((entity) => entity.id === id),
      id,
    );
    assert(airportFurniture.size(id), id);
    assert(airport.navigation?.footprints[id], id);
  }
  assert.equal(
    airport.entities.find(({ id }) => id === "express-gate")?.target,
    "dongzhimen",
  );
  assert.equal(
    airport.entities.find(({ id }) => id === "taxi")?.target,
    "dongcheng",
  );
});

test("all four generated projected assets have measured ground pivots and a small payload", () => {
  let size = 0;
  for (const [key, [u, v, w, h]] of Object.entries(airportCartoonAtlas)) {
    assert(u > 0.35 && u < 0.7 && v > 0.52 && v < 0.98);
    assert(w > 25 && h > 33);
    size += statSync(
      new URL(
        `../apps/web/public/art/airport-cartoon/${key}.webp`,
        import.meta.url,
      ),
    ).size;
  }
  assert.equal(Object.keys(airportCartoonAtlas).length, 4);
  assert(size > 1000 && size < 120000);
});
