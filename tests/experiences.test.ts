import assert from "node:assert/strict";
import { test } from "node:test";
import {
  experienceId,
  experienceList,
  experienceOwnsWorld,
  experienceStorageKey,
} from "../packages/core/experiences.ts";
import { fresh, readProfile, starterKit } from "../packages/core/profile.ts";
import { worldById } from "../packages/core/content.ts";
import { route } from "../packages/core/world.ts";
import {
  buildRelease,
  locatePointRelease,
  sceneReleasePages,
  notebookPages,
  releaseInput,
} from "../packages/language/release.ts";

test("published destinations use separate worlds, profile keys and connected routes", () => {
  assert.deepEqual(
    experienceList.map((p) => p.locale),
    ["zh-Hans-CN", "en-GB"],
  );
  assert.equal(experienceId("ko"), "beijing");
  assert.equal(experienceOwnsWorld("beijing", "courtyard"), true);
  assert.equal(experienceOwnsWorld("beijing", "london-tube"), false);
  assert.equal(experienceOwnsWorld("london", "pek-arrivals"), false);
  assert.equal(
    experienceStorageKey("lingotrip:profile:v1", "beijing"),
    "lingotrip:profile:v1",
  );
  assert.equal(
    experienceStorageKey("lingotrip:profile:v1", "london"),
    "lingotrip:profile:v1:london",
  );
  assert.equal(fresh("london-tube").journey, undefined);
  assert.equal(
    readProfile({ ...fresh("london-cafe"), journey: starterKit() })?.journey,
    undefined,
  );
  for (const pkg of experienceList) {
    for (const world of pkg.worlds) {
      for (const portal of world.entities.filter((e) => e.kind === "portal")) {
        assert.ok(experienceOwnsWorld(pkg.id, portal.target!), portal.id);
        assert.ok(route(world, world.spawn, portal, 1.02).length, portal.id);
        assert.ok(
          worldById
            .get(portal.target!)
            ?.entities.some((e) => e.target === world.id),
          portal.id,
        );
      }
    }
  }
});

test("London publishes fourteen terms and two dialogue/exercise points, isolated by locale", async () => {
  const manifest = await buildRelease(releaseInput, "2026-12-08T00:00:00.000Z");
  for (const [scene, npc] of [
    ["london-tube", "ellie"],
    ["london-cafe", "sam"],
  ]) {
    const owned = locatePointRelease(manifest, "en-GB", scene, npc);
    assert.ok(owned.some((r) => r.kind === "dialogue"));
    assert.ok(owned.some((r) => r.kind === "exercise"));
    assert.ok(owned.every((r) => r.locale === "en-GB"));
    assert.deepEqual(
      locatePointRelease(manifest, "zh-Hans-CN", scene, npc),
      [],
    );
  }
  assert.deepEqual(
    locatePointRelease(manifest, "en-GB", "pek-arrivals", "bags-info"),
    [],
  );
  const worldTermIds = new Set(
    ["london-tube", "london-cafe"]
      .flatMap((scene) => sceneReleasePages(manifest, "en-GB", scene).flat())
      .filter((r) => r.kind === "vocabulary")
      .map((r) => r.id),
  );
  assert.equal(worldTermIds.size, 14);
  // Vocabulary Studio also publishes non-world starter words. All original
  // London words must remain in the English notebook, not count as its entirety.
  const notebookIds = new Set(
    notebookPages(manifest, "en-GB")
      .flat()
      .filter((r) => r.kind === "vocabulary")
      .map((r) => r.id),
  );
  for (const id of worldTermIds) assert.ok(notebookIds.has(id), id);
});
