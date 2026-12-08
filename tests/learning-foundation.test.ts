import assert from "node:assert/strict";
import test from "node:test";
import { chinaWorlds } from "../packages/core/content.ts";
import { wordsByPoint } from "../packages/core/vocabulary.ts";
import {
  buildRelease,
  locateRelease,
  releaseInput,
} from "../packages/language/release.ts";

test("each P2 learning point retains every vocabulary ID from the world index", async () => {
  const release = await buildRelease(releaseInput, "2026-12-08T00:00:00Z");
  let points = 0;
  for (const world of chinaWorlds) {
    const records = new Map(
      locateRelease(release, "zh-Hans-CN", world.id).map(([key, row]) => [
        key,
        row.record,
      ]),
    );
    const interactions = [...records.values()].flatMap((record) =>
      record.kind === "lesson" ? record.payload.interactions : [],
    );
    for (const [point, ids] of wordsByPoint) {
      if (!point.startsWith(world.id + "/")) continue;
      const entityId = point.slice(world.id.length + 1);
      assert.ok(
        world.entities.some((entity) => entity.id === entityId),
        point,
      );
      const units = interactions
        .filter((i) => i.sceneId === world.id && i.entityId === entityId)
        .flatMap((i) => i.units);
      for (const id of ids)
        assert.ok(
          units.some(
            (u) =>
              u.id === id &&
              records.get(u.id + "@" + u.version)?.kind === "vocabulary",
          ),
          point + ": " + id,
        );
      points++;
    }
  }
  assert.equal(points, wordsByPoint.size);
  assert.ok(points >= 22);
});
