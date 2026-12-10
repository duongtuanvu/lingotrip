import assert from "node:assert/strict";
import test from "node:test";
import {
  lifeCharacterStart,
  readLifeCharacter,
  type LifeCharacter,
} from "../packages/core/life-character.ts";
import {
  loadLifeCharacter,
  saveLifeCharacter,
} from "../apps/web/src/life-character-save.ts";

const character: LifeCharacter = {
  name: "Minh An",
  look: "traveler-male",
  destination: "china",
  role: "logistics",
  beginning: "settling",
  goal: "career",
};
function memory() {
  const data = new Map([["lingotrip:profile:v1", "existing-profile"]]);
  return {
    data,
    port: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        data.set(key, value);
      },
    },
  };
}
test("normalises names and only accepts scenario IDs with playable destinations", () => {
  assert.deepEqual(
    readLifeCharacter({ ...character, name: "  Minh   An  " }),
    character,
  );
  assert.equal(
    readLifeCharacter({ ...character, role: "__proto__" }),
    undefined,
  );
  assert.equal(
    readLifeCharacter({ ...character, destination: "invalid" }),
    undefined,
  );
  assert.equal(
    readLifeCharacter({ ...character, name: "<script>" }),
    undefined,
  );
  assert.equal(lifeCharacterStart("china"), "pek-arrivals");
  assert.equal(lifeCharacterStart("uk"), "london-tube");
});
test("two countries preserve independent choices without writing the current trip", () => {
  const { data, port } = memory();
  assert.equal(saveLifeCharacter(character, 0, port).state, "saved");
  assert.equal(loadLifeCharacter("uk", port).state, "empty");
  const uk = { ...character, destination: "uk", name: "Mai Anh" } as const;
  assert.equal(saveLifeCharacter(uk, 0, port).state, "saved");
  assert.deepEqual(loadLifeCharacter("china", port), {
    state: "saved",
    value: { version: 1, revision: 1, character },
  });
  assert.deepEqual(loadLifeCharacter("uk", port), {
    state: "saved",
    value: { version: 1, revision: 1, character: uk },
  });
  assert.equal(data.get("lingotrip:profile:v1"), "existing-profile");
});
test("a stale revision does not overwrite an existing name", () => {
  const { port } = memory();
  assert.equal(saveLifeCharacter(character, 0, port).state, "saved");
  assert.equal(
    saveLifeCharacter({ ...character, name: "Người khác" }, 0, port).state,
    "changed",
  );
  assert.deepEqual(loadLifeCharacter("china", port), {
    state: "saved",
    value: { version: 1, revision: 1, character },
  });
});
test("invalid future data and storage denial are not overwritten", () => {
  const { data, port } = memory();
  data.set("lingotrip:life:character:v1:china", '{"version":2}');
  assert.equal(saveLifeCharacter(character, 0, port).state, "invalid");
  assert.equal(data.get("lingotrip:life:character:v1:china"), '{"version":2}');
  assert.equal(
    saveLifeCharacter(character, 0, {
      getItem: () => null,
      setItem: () => {
        throw Error("denied");
      },
    }).state,
    "unavailable",
  );
});
