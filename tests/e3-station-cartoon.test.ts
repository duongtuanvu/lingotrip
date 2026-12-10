import { strict as assert } from "node:assert";
import { test } from "node:test";
import { stationCartoonAssets } from "../apps/web/src/station-cartoon-assets.ts";
import {
  stationFurniture,
  usesLayeredStation,
  usesStationCartoon,
} from "../apps/web/src/station-platform.ts";

test("Dongzhimen cartoon art is on by default and legacy takes precedence", () => {
  assert.equal(usesLayeredStation("dongzhimen", ""), true);
  assert.equal(usesStationCartoon("dongzhimen", ""), true);
  assert.equal(
    usesStationCartoon("dongzhimen", "?visual-style=classic"),
    false,
  );
  assert.equal(usesStationCartoon("dongzhimen", "?stationArt=original"), false);
  assert.equal(usesStationCartoon("dongzhimen", "?stationArt=cartoon"), true);
  assert.equal(
    usesStationCartoon("dongzhimen", "?stationArt=cartoon&station=legacy"),
    false,
  );
  assert.equal(usesStationCartoon("dongzhimen", "?visual-style=cartoon"), true);
  assert.equal(
    usesStationCartoon(
      "dongzhimen",
      "?visual-style=cartoon&stationArt=original",
    ),
    false,
  );
  assert.equal(
    usesStationCartoon("dongzhimen", "?visual-style=cartoon&station=legacy"),
    false,
  );
  for (const id of ["restaurant", "dongcheng", "dongzhimen-train-vestibule"]) {
    assert.equal(usesStationCartoon(id, "?stationArt=cartoon"), false);
  }
});

test("re-skinned station fixtures keep the ground footprint and distinct silhouettes", () => {
  for (const [id, asset] of Object.entries(stationCartoonAssets)) {
    assert.deepEqual(stationFurniture.size(id), {
      halfX: asset.w / 2,
      halfY: asset.d / 2,
    });
    assert(asset.parts.some((part) => part.z === 0));
  }
  assert.notDeepEqual(
    stationCartoonAssets["ticket-machine"].parts,
    stationCartoonAssets["ticket-control"].parts,
  );
  assert.notDeepEqual(
    stationCartoonAssets["ticket-control"].parts,
    stationCartoonAssets["card-gate"].parts,
  );
});
