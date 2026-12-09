import assert from "node:assert/strict";
import { test } from "node:test";
import { worlds } from "../packages/core/content.ts";
import { sceneLayout } from "../apps/web/src/scene-layout.ts";
import { marketArtForEntity } from "../apps/web/src/world-art-registry.ts";
import { worldSurface } from "../apps/web/src/world-perspective.ts";

const cases = [
  ["hutong", "hutong", "?hutong=legacy"],
  ["beihai", "beihai", "?beihai=legacy"],
  ["courtyard", "courtyard", "?tutorial=legacy"],
  ["station", "starterStation", "?tutorialStation=legacy"],
  ["dongcheng", "dongcheng", "?dongcheng=legacy"],
  ["palace", "palace", "?palace=legacy"],
] as const;

test("default and legacy renderer decisions remain scoped to their own maps", () => {
  for (const [id, selector, query] of cases) {
    const active = sceneLayout(id, "");
    assert.equal(active.layered, true, id);
    assert.equal(active[selector], true, id);
    const legacy = sceneLayout(id, query);
    assert.equal(legacy.layered, false, id);
    assert.equal(legacy[selector], false, id);
    assert.match(worldSurface(id)!.url, /\.webp$/);
  }
  assert.equal(sceneLayout("hutong", "?beihai=legacy").hutong, true);
  assert.equal(sceneLayout("unknown", "").layered, false);
  assert.equal(sceneLayout("market", "").market, true);
});

test("only the market defines entities that use the market art registry", () => {
  for (const { id, entities } of worlds) {
    if (id === "market") continue;
    assert.equal(
      entities.some((e) => marketArtForEntity(e.id) !== undefined),
      false,
      id,
    );
  }
});
