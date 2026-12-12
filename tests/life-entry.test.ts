import assert from "node:assert/strict";
import test from "node:test";
import {
  lifeEntryCapability,
  lifeEntryHref,
  rememberLifeDestination,
  resolveLifeEntry,
  travelEntryHref,
} from "../apps/web/src/life-entry.ts";
import { saveLifeCharacter } from "../apps/web/src/life-character-save.ts";
import type { LifeDestination } from "../packages/core/life-character.ts";

function fixture() {
  const rows = new Map<string, string>();
  const storage = {
    getItem: (key: string) => rows.get(key) ?? null,
    setItem: (key: string, value: string) => void rows.set(key, value),
  };
  const add = (destination: LifeDestination) =>
    saveLifeCharacter(
      {
        destination,
        name: "Lữ khách An",
        role: "logistics",
        look: "traveler-female",
        beginning: "settling",
        goal: "career",
      },
      0,
      storage,
    );
  return { rows, storage, add };
}

test("public root starts a new Life profile; inspection writes nothing", () => {
  const { storage, rows } = fixture();
  assert.deepEqual(resolveLifeEntry("/", "", storage), {
    view: "create",
    destination: "china",
    standard: true,
  });
  assert.equal(rows.size, 0);
});

test("the root resumes an existing profile and remembers only a valid selection", () => {
  const { storage, rows, add } = fixture();
  add("uk");
  const ukRecord = rows.get("lingotrip:life:character:v1:uk");
  assert.deepEqual(resolveLifeEntry("/", "", storage), {
    view: "walk",
    destination: "uk",
    standard: true,
  });
  rememberLifeDestination("china", storage);
  assert.equal(rows.size, 1);
  rememberLifeDestination("uk", storage);
  add("china");
  assert.deepEqual(resolveLifeEntry("/", "", storage), {
    view: "walk",
    destination: "uk",
    standard: true,
  });
  assert.equal(rows.get("lingotrip:life:character:v1:uk"), ukRecord);
  assert.equal(
    resolveLifeEntry("/", "?destination=china", storage).view,
    "walk",
  );
});

test("explicit Travel, old gameplay links and legacy Life previews remain valid", () => {
  const { storage } = fixture();
  for (const query of ["?mode=travel", "?visual-style=classic", "?hud=legacy"])
    assert.deepEqual(resolveLifeEntry("/", query, storage), { view: "travel" });
  assert.deepEqual(
    resolveLifeEntry("/", "?life=walk&destination=china", storage),
    {
      view: "walk",
      destination: "china",
      standard: false,
    },
  );
  assert.deepEqual(
    resolveLifeEntry(
      "/",
      lifeEntryHref("uk", "create", true).slice(1),
      storage,
    ),
    {
      view: "create",
      destination: "uk",
      standard: true,
    },
  );
  assert.equal(travelEntryHref, "/?mode=travel");
});

test("only the newly standard route enables the approved options by default", () => {
  assert.equal(
    lifeEntryCapability(new URLSearchParams(), "life-clock", true),
    true,
  );
  assert.equal(
    lifeEntryCapability(new URLSearchParams(), "life-story", true),
    true,
  );
  assert.equal(
    lifeEntryCapability(new URLSearchParams(), "life-story", false),
    false,
  );
  assert.equal(
    lifeEntryCapability(
      new URLSearchParams("life-story=off"),
      "life-story",
      true,
    ),
    false,
  );
  assert.equal(
    lifeEntryCapability(
      new URLSearchParams("life-story=preview"),
      "life-story",
      false,
    ),
    true,
  );
});

test("tracking parameters preserve Life and never override legacy gameplay", () => {
  const { storage, add } = fixture();
  for (const search of [
    "?utm_source=facebook",
    "?fbclid=abc&gclid=123",
    "?utm_medium=cpc&ttclid=X&msclkid=Y",
  ])
    assert.deepEqual(
      resolveLifeEntry("/", search, storage),
      resolveLifeEntry("/", "", storage),
    );
  add("china");
  assert.equal(
    resolveLifeEntry(
      "/",
      "?destination=china&utm_campaign=test&fbclid=t",
      storage,
    ).view,
    "walk",
  );
  for (const search of [
    "?mode=travel&utm_source=fb",
    "?visual-style=classic&gclid=x",
    "?hud=legacy&fbclid=t",
  ])
    assert.equal(resolveLifeEntry("/", search, storage).view, "travel");
});
