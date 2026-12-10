import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { hospitalityMapActions } from "../apps/web/src/map-actions-hospitality.ts";

test("hospitality practice uses four clickable objects with two explicit actions", () => {
  const regions: Record<string, string> = {
    hotel: "beijing",
    "hotel-guest-room": "beijing",
    restaurant: "beijing",
    "london-cafe": "london",
  };
  assert.equal(hospitalityMapActions.length, Object.keys(regions).length);
  const entities = new Set<string>();
  for (const action of hospitalityMapActions) {
    const region = regions[action.world];
    assert.ok(region);
    const map: {
      layers: Array<{
        objects?: Array<{ name: string; visible: boolean; type: string }>;
      }>;
    } = JSON.parse(
      readFileSync(
        new URL(
          "../content/worlds/" + region + "/" + action.world + ".json",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    const target = map.layers
      .flatMap((layer) => layer.objects ?? [])
      .find(({ name }) => name === action.entity);
    assert.ok(target?.visible);
    assert.equal(target.type, "object");
    assert.equal(action.steps.length, 2);
    for (const step of action.steps) {
      assert.match(step.result, /^Bạn .+[.]$/);
      assert.ok(step.label.trim());
    }
    entities.add(action.world + "/" + action.entity);
  }
  assert.equal(entities.size, 4);
});
