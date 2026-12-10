import assert from "node:assert/strict";
import test from "node:test";
import { worlds, worldById } from "../packages/core/content.ts";
import { mapActions, previewActionAt } from "../apps/web/src/map-actions.ts";

const preview = "?visual-style=cartoon&map-actions=preview";

test("one two-step action per real object in every map", () => {
  assert.deepEqual(
    mapActions.map(({ world }) => world).sort(),
    worlds.map(({ id }) => id).sort(),
  );
  for (const action of mapActions) {
    const target = worldById
      .get(action.world)
      ?.entities.find(({ id }) => id === action.entity);
    assert.ok(target?.label, action.world + "/" + action.entity);
    assert.equal(target.kind, "object");
    assert.ok(action.object.trim());
    assert.ok(action.label.trim());
    assert.equal(action.steps.length, 2);
    assert.equal(new Set(action.steps.map(({ label }) => label)).size, 2);
    for (const step of action.steps)
      assert.ok(step.label.trim() && step.result.trim());
    assert.equal(previewActionAt(action.world, action.entity, preview), action);
    assert.equal(previewActionAt(action.world, action.entity, ""), action);
    assert.equal(
      previewActionAt(action.world, action.entity, "?map-actions=off"),
      undefined,
    );
    assert.equal(
      previewActionAt(
        action.world,
        action.entity,
        "?visual-style=original&map-actions=preview",
      ),
      undefined,
    );
  }
});
