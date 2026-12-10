import assert from "node:assert/strict";
import test from "node:test";
import {
  lifeHomeDecorSlots,
  lifeHomePlant,
  previewHomePlant,
} from "../packages/core/life-home-decor.ts";
import { lifeHome, lifeWorldById } from "../packages/core/life-worlds.ts";
import { lifeApartmentLayout } from "../apps/web/src/life-apartment.ts";
import { canStand, distance, route } from "../packages/core/world.ts";

const scope = { mode: "life", destination: "china", world: lifeHome.world };
const home = lifeWorldById("china", lifeHome.world)!;

test("each curated plant slot preserves the bed, door and all enabled apartment approaches", () => {
  for (const flags of [
    [false, false],
    [true, false],
    [false, true],
    [true, true],
  ] as const) {
    const layout = lifeApartmentLayout(home, ...flags);
    const before = JSON.stringify(layout);
    for (const slot of Object.keys(lifeHomeDecorSlots)) {
      const preview = previewHomePlant(scope, layout, slot);
      assert.ok(preview, slot);
      assert.equal(canStand(preview.world, preview.point), false);
      assert.deepEqual(
        preview.world.navigation!.approaches,
        layout.navigation!.approaches,
      );
      for (const [id, at] of Object.entries(
        preview.world.navigation!.approaches,
      ))
        assert.ok(
          distance(
            route(preview.world, preview.world.spawn, at, 0.11).at(-1) ??
              preview.world.spawn,
            at,
          ) < 0.15,
          id,
        );
      assert.equal(JSON.stringify(layout), before);
      assert.equal(previewHomePlant(scope, preview.world, slot), undefined);
    }
  }
});

test("plant preview is Life-only, bounded, and refuses blocked or incompatible placement", () => {
  const layout = lifeApartmentLayout(home);
  for (const id of [null, "__proto__", "unknown", {}])
    assert.equal(previewHomePlant(scope, layout, id), undefined);
  assert.equal(
    previewHomePlant({ ...scope, mode: "travel" }, layout, "kitchen-edge"),
    undefined,
  );
  assert.equal(
    previewHomePlant({ ...scope, destination: "uk" }, layout, "kitchen-edge"),
    undefined,
  );
  const obj = {
    ...lifeHomeDecorSlots["kitchen-edge"],
    id: "existing-object",
    kind: "object",
    label: "Đồ đang có",
  } as const;
  assert.equal(
    previewHomePlant(
      scope,
      { ...layout, entities: [...layout.entities, obj] },
      "kitchen-edge",
    ),
    undefined,
  );
  assert.equal(
    previewHomePlant(
      scope,
      { ...layout, spawn: { x: 8, y: 2.55 } },
      "kitchen-edge",
    ),
    undefined,
  );
  assert.equal(
    layout.entities.some((e) => e.id === lifeHomePlant.id),
    false,
  );
});
